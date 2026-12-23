/* GE3 live game: teacher runs a Kahoot-style quiz on the board, students answer on their phones.
   Uses PeerJS (WebRTC, no server of our own). Host = teacher's device, players connect with a 5-digit PIN. */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  var AP = function () { return G._ap; };
  var PFX = 'ieltslive-';

  function peerOpts() {
    var o = w.GE3_PEER || {};
    return Object.assign({
      debug: 0,
      config: { iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' },
        { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }
      ] }
    }, o);
  }
  // Fallback when a direct (WebRTC) link is blocked: messages travel through the signalling server over the same secure websocket.
  function RelayConn(peer, id) { this.peer = id; this.open = true; this.relay = true; this.last = Date.now(); this._p = peer; this._h = {}; }
  RelayConn.prototype.send = function (m) { try { this._p.socket.send({ type: 'CANDIDATE', dst: this.peer, payload: { ge3: 1, m: m } }); } catch (e) { /* ignore */ } };
  RelayConn.prototype.on = function (ev, fn) { this._h[ev] = fn; return this; };
  RelayConn.prototype.close = function () { this.open = false; };
  // Second route: public MQTT brokers over secure websockets (works on networks where the first route fails).
  var MQB = 'ieltsdr/v1/', BROKERS = w.GE3_BROKERS || ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  function MQ(url, h) {
    var ws, buf = new Uint8Array(0), self = { ok: false }, ping = null, closed = false, te = new TextEncoder(), td = new TextDecoder();
    function str(x) { var b = te.encode(x); return [b.length >> 8, b.length & 255].concat(Array.prototype.slice.call(b)); }
    function rl(n) { var o = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) { d |= 128; } o.push(d); } while (n > 0); return o; }
    function pkt(first, body) { return new Uint8Array([first].concat(rl(body.length), body)); }
    function tx(u8) { try { if (ws && ws.readyState === 1) { ws.send(u8); } } catch (e) { /* ignore */ } }
    self.pub = function (topic, text) { tx(pkt(0x30, str(topic).concat(Array.prototype.slice.call(te.encode(text))))); };
    self.sub = function (topic) { tx(pkt(0x82, [0, 1].concat(str(topic), [0]))); };
    self.close = function () { closed = true; self.ok = false; clearInterval(ping); try { ws.close(); } catch (e) { /* ignore */ } };
    function gone() { if (self.dead) { return; } self.dead = true; self.ok = false; clearInterval(ping); if (!closed && h.close) { h.close(); } }
    function parse() {
      while (buf.length >= 2) {
        var i = 1, mult = 1, len = 0, b;
        do { if (i >= buf.length) { return; } b = buf[i++]; len += (b & 127) * mult; mult *= 128; } while (b & 128);
        if (buf.length < i + len) { return; }
        var type = buf[0] >> 4, body = buf.subarray(i, i + len); buf = buf.slice(i + len);
        if (type === 2) { self.ok = true; ping = setInterval(function () { tx(new Uint8Array([0xC0, 0])); }, 20000); if (h.open) { h.open(); } }
        else if (type === 3) { var tl = (body[0] << 8) | body[1]; if (h.msg) { h.msg(td.decode(body.subarray(2, 2 + tl)), td.decode(body.subarray(2 + tl))); } }
      }
    }
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(gone, 0); return self; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = function () { tx(pkt(0x10, [0, 4, 77, 81, 84, 84, 4, 2, 0, 30].concat(str('ge3-' + Math.random().toString(36).slice(2, 12))))); };
    ws.onmessage = function (e) { var d = new Uint8Array(e.data), n = new Uint8Array(buf.length + d.length); n.set(buf); n.set(d, buf.length); buf = n; parse(); };
    ws.onclose = gone; ws.onerror = gone;
    return self;
  }
  function MqConn(base, id) { this.id = id; this.base = base; this.mq = null; this.open = true; this.relay = true; this.last = Date.now(); }
  MqConn.prototype.send = function (m) { try { if (this.mq && this.mq.ok) { this.mq.pub(this.base + '/d/' + this.id, JSON.stringify(m)); } } catch (e) { /* ignore */ } };
  MqConn.prototype.on = function () { return this; };
  MqConn.prototype.close = function () { this.open = false; };
  function mkPeer(id) { return id ? new w.Peer(id, peerOpts()) : new w.Peer(peerOpts()); }
  function overlay(id) { var old = document.getElementById(id); if (old) { old.remove(); } var d = document.createElement('div'); d.className = 'actplay lv'; d.id = id; document.body.appendChild(d); document.body.style.overflow = 'hidden'; return d; }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* =====================================================  HOST  ===================================================== */
  var H = null;
  G.live = {}; G.live._state = function () { return H; };
  G.live.host = function (actN, opt) {
    if (!w.Peer) { U.toast('Live mode could not load. Check your internet connection.'); return; }
    var act = G.act(actN); if (!act) { return; }
    if (H && H.phase !== 'lobby' && H.phase !== 'end' && !(opt && opt.force)) {
      U.confirm('Start a new live game?', 'Another live game is still running. Its players will be disconnected and the scores will be lost.', 'Start the new game', function () { G.live.host(actN, Object.assign({}, opt, { force: true })); }, true); return;
    }
    if (H) { shut(); }
    opt = opt || {};
    H = { act: act, qs: AP().prep(act), players: {}, i: -1, phase: 'lobby', T: opt.T || 0, show: opt.show !== false, tries: 0, last: null, order: [] };
    H.d = overlay('livehost');
    H.d.innerHTML = '<div class="ap-top"><span>' + act.icon + ' ' + E(act.title.slice(0, 44)) + '</span><span id="lhq">Lobby</span><span class="pill" id="lhn">0 players</span><span class="ap-btns"><button class="btn small gold" id="lhpause" hidden>⏸ Pause</button><button class="btn small" id="lhteach"><img class="t-face" src="teacher-face.jpg" alt=""> Teacher</button><button class="btn small" id="lhx">✕ Close</button></span></div><div class="ap-body lv-body" id="lhb"><p style="text-align:center;font-size:20px">Connecting…</p></div>';
    $('#lhx', H.d).onclick = closeHost; $('#lhteach', H.d).onclick = G.live.toTeacher;
    $('#lhpause', H.d).onclick = function () { setPause(!H.paused); };
    H.key = function (e) { if (!H || H.phase === 'lobby' || H.docked) { return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { if (/^(BUTTON|INPUT|SELECT)$/.test((e.target || {}).tagName || '')) { return; } e.preventDefault(); primary(); } };
    document.addEventListener('keydown', H.key);
    boot();
  };
  // open the teacher's page and keep the game (paused) in the background
  G.live.toTeacher = function () {
    if (!H) { return false; }
    setPause(true); H.docked = true; var me = H;
    G.dock(H.d, '📡 Back to the live game', function () { if (H === me) { H.docked = false; } });
    return true;
  };
  function canPause() { return !!H && (H.phase === 'q' || H.phase === 'listen' || H.phase === 'rev'); }
  function nowT() { return H.paused ? H.pausedAt : Date.now(); }
  function pauseUi() { var b = $('#lhpause', H.d); b.hidden = !canPause(); b.textContent = H.paused ? '▶ Resume' : '⏸ Pause'; H.d.classList.toggle('is-paused', !!H.paused); }
  function setPause(on) {
    if (!H || !!H.paused === on || (on && !canPause())) { return; }
    if (on) { H.pausedAt = Date.now(); H.paused = true; AP().pause(); sendAll({ t: 'pause' }); pauseUi(); return; }
    var d = Date.now() - H.pausedAt; H.paused = false; H.qStart += d;
    Object.keys(H.players).forEach(function (k) { if (H.players[k].ansT) { H.players[k].ansT += d; } });
    AP().resume(); sendAll({ t: 'resume', left: H.phase === 'q' ? leftT() : 0 }); pauseUi(); checkAll();
  }
  function leftT() { return Math.max(1, Math.round((curT() - (nowT() - H.qStart) / 1000) * 10) / 10); }
  function setPhase(p) { if (H.paused) { setPause(false); } H.phase = p; pauseUi(); }
  function closeHost() {
    if (!H) { return; }
    var go = function () { shut(); };
    if (H.phase === 'lobby' || H.phase === 'end') { go(); } else { U.confirm('Close the live game?', 'Students will be disconnected and the scores will be lost.', 'Close', go, true); }
  }
  function shut() {
    if (!H) { return; }
    if (H.docked) { G.undock(); } clearInterval(H.tm); clearInterval(H.rt); H.mqGen = -1; (H.mqs || []).forEach(function (r) { try { if (r.mq) { r.mq.close(); } } catch (e) { /* ignore */ } }); AP().stop(); document.removeEventListener('keydown', H.key);
    try { Object.keys(H.players).forEach(function (k) { var p = H.players[k]; if (p.conn && p.conn.open) { p.conn.send({ t: 'closed' }); } }); H.peer.destroy(); } catch (e) { /* ignore */ }
    H.d.remove(); document.body.style.overflow = ''; H = null;
  }
  function boot() {
    var pin = String(10000 + Math.floor(Math.random() * 90000)); H.pin = pin;
    var peer; try { peer = mkPeer(PFX + pin); } catch (e) { fail('Live mode is not available on this browser.'); return; }
    H.peer = peer;
    peer.on('open', function () { lobby(); });
    peer.on('error', function (err) {
      if (err && err.type === 'unavailable-id' && H.tries++ < 6) { try { peer.destroy(); } catch (e) { /* ignore */ } boot(); return; }
      if (H && H.phase === 'lobby' && !H.opened) { fail('Could not reach the live server (' + (err && err.type || 'error') + '). Check the internet and try again.'); }
    });
    H.relays = {};
    if (H.mqPin !== pin) {
      (H.mqs || []).forEach(function (r) { try { if (r.mq) { r.mq.close(); } } catch (e) { /* ignore */ } });
      H.mqs = []; H.mqPin = pin; var mqBase = MQB + pin, gen = H.mqGen = (H.mqGen || 0) + 1;
      BROKERS.forEach(function (url) {
        var rec = { mq: null }; H.mqs.push(rec); var me = H;
        (function link() {
          if (H !== me || me.mqGen !== gen) { return; }
          rec.mq = MQ(url, {
            open: function () { if (rec.mq) { rec.mq.sub(mqBase + '/u'); } },
            msg: function (topic, txt) {
              if (H !== me) { return; } var o; try { o = JSON.parse(txt); } catch (e) { return; } if (!o || !o.i || !o.m) { return; }
              var key = 'mq:' + o.i, rc = H.relays[key]; if (!rc) { rc = H.relays[key] = new MqConn(mqBase, o.i); }
              rc.mq = rec.mq; rc.last = Date.now(); rc.open = true;
              if (o.m.t === 'ping') { rc.send({ t: 'pong' }); return; } onMsg(rc, o.m);
            },
            close: function () { setTimeout(link, 3000); }
          });
        })();
      });
    }
    try { peer.socket.on('message', function (e) { if (!H || !e || !e.payload || !e.payload.ge3 || !e.src) { return; } var rc = H.relays[e.src], m = e.payload.m; if (!rc) { rc = H.relays[e.src] = new RelayConn(peer, e.src); } rc.last = Date.now(); rc.open = true; if (!m) { return; } if (m.t === 'ping') { rc.send({ t: 'pong' }); return; } onMsg(rc, m); }); } catch (e1) { /* ignore */ }
    H.rt = setInterval(function () { if (!H) { return; } Object.keys(H.relays).forEach(function (id) { var rc = H.relays[id]; if (rc.open && Date.now() - rc.last > 30000) { rc.open = false; dropConn(rc); } }); }, 10000);
    peer.on('connection', function (conn) { conn.on('data', function (m) { onMsg(conn, m); }); conn.on('close', function () { dropConn(conn); }); conn.on('error', function () { dropConn(conn); }); });
    peer.on('disconnected', function () { try { peer.reconnect(); } catch (e) { /* ignore */ } });
    H.opened = false; peer.on('open', function () { H.opened = true; });
  }
  function fail(msg) { var b = $('#lhb', H.d); if (b) { b.innerHTML = '<div class="notice bad" style="max-width:520px;margin:30px auto">' + E(msg) + '<div style="margin-top:10px"><button class="btn primary" id="lhr">Try again</button></div></div>'; $('#lhr', H.d).onclick = function () { H.tries = 0; $('#lhb', H.d).innerHTML = '<p style="text-align:center">Connecting…</p>'; boot(); }; } }
  function online() { return Object.keys(H.players).map(function (k) { return H.players[k]; }).filter(function (p) { return p.conn && p.conn.open; }); }
  function dropConn(conn) { if (!H) { return; } Object.keys(H.players).forEach(function (k) { var p = H.players[k]; if (p.conn === conn) { p.conn = null; } }); refreshCount(); if (H.phase === 'q') { checkAll(); } }
  function send(p, m) { try { if (p.conn && p.conn.open) { p.conn.send(m); } } catch (e) { /* ignore */ } }
  function sendAll(m) { Object.keys(H.players).forEach(function (k) { send(H.players[k], m); }); }
  function refreshCount() {
    var n = online().length, el = $('#lhn', H.d); if (el) { el.textContent = n + ' player' + (n === 1 ? '' : 's'); }
    var ch = $('#lhchips', H.d); if (ch) { ch.innerHTML = Object.keys(H.players).map(function (k) { var p = H.players[k]; return '<span class="lv-chip' + (p.conn ? '' : ' off') + '">' + E(p.nm) + '</span>'; }).join('') || '<span class="muted" style="color:#c9d4f5">Waiting for students to join…</span>'; }
    var st = $('#lhstart', H.d); if (st) { st.disabled = n === 0; }
  }
  function uniqueName(nm, tok) {
    var base = (nm || 'Player').trim().slice(0, 20) || 'Player', n = base, k = 2, taken = function (x) { return Object.keys(H.players).some(function (t) { return t !== tok && H.players[t].nm.toLowerCase() === x.toLowerCase(); }); };
    while (taken(n)) { n = base + ' ' + k++; } return n;
  }
  function onMsg(conn, m) {
    if (!H || !m) { return; }
    if (m.t === 'join') {
      var tok = String(m.tok || '').slice(0, 40), p = H.players[tok];
      if (!tok) { return; }
      if (!p) {
        if (H.phase !== 'lobby' && !H.late) { /* allow late joiners as new players */ }
        p = H.players[tok] = { tok: tok, nm: uniqueName(m.nm, tok), pts: 0, ok: 0, streak: 0, b: '', ans: null, gain: 0 };
        while (p.b.length < Math.max(0, H.i)) { p.b += '0'; }
        H.order.push(tok);
      } else if (m.nm && p.nm !== uniqueName(m.nm, tok) && H.phase === 'lobby') { p.nm = uniqueName(m.nm, tok); }
      p.conn = conn; send(p, { t: 'hello', nm: p.nm, pin: H.pin, title: H.act.title, icon: H.act.icon });
      refreshCount();
      if (H.phase === 'q' || H.phase === 'listen') { send(p, initMsg()); if (H.phase === 'q') { send(p, qMsg(p)); } else { send(p, listenMsg()); } }
      else if (H.phase === 'rev') { send(p, revMsg(p)); }
      else if (H.phase === 'end') { send(p, endMsg(p)); }
      if (H.paused) { send(p, { t: 'pause' }); }
      return;
    }
    if (m.t === 'ans') {
      var pl = H.players[m.tok]; if (!pl || H.phase !== 'q' || m.qi !== H.i || pl.ans !== null) { return; }
      pl.ans = +m.k; pl.ansT = nowT(); send(pl, { t: 'got', qi: H.i }); liveUpdate(); checkAll();
    }
  }
  function initMsg() { return { t: 'init', title: H.act.title, icon: H.act.icon, n: H.qs.length, passage: H.act.passage || '' }; }
  function curT() { var q = H.qs[H.i]; return H.T || q.T || H.act.T || 20; }
  function blkQs() { var id = H.qs[H.i].blk.id, l = []; for (var z = H.i; z < H.qs.length && H.qs[z].blk && H.qs[z].blk.id === id; z++) { l.push({ q: H.qs[z].q, o: H.qs[z].o }); } return l; }
  // several questions for one recording: students read them while they listen, as in the exam
  function listenMsg() { var l = blkQs(); return { t: 'listen', i: H.i, n: H.qs.length, qs: l.length > 1 ? l : null }; }
  function qsHTML(l, i0) { return '<div class="ls-qs">' + l.map(function (x, k) { return '<div><b>' + (i0 + k + 1) + '. ' + E(x.q) + '</b>' + x.o.map(function (o, j) { return '<span><i>' + 'ABCD'.charAt(j) + '</i> ' + E(o) + '</span>'; }).join('') + '</div>'; }).join('') + '</div>'; }
  function qMsg(p) {
    var q = H.qs[H.i];
    return { t: 'q', i: H.i, n: H.qs.length, q: q.q, o: q.o, chart: q.chart || null, T: leftT(), listen: !!q.blk, pts: p ? p.pts : 0 };
  }
  function ranking() { return H.order.map(function (t) { return H.players[t]; }).sort(function (a, b) { return b.pts - a.pts || b.ok - a.ok; }); }
  function rankOf(p, r) { return r.indexOf(p) + 1; }
  function revMsg(p) {
    var q = H.qs[H.i], r = ranking();
    return { t: 'rev', i: H.i, n: H.qs.length, a: q.a, ans: p.ans, ok: p.ans === q.a, gain: p.gain, pts: p.pts, streak: p.streak, rank: rankOf(p, r), of: r.length, last: H.i + 1 >= H.qs.length };
  }
  function endMsg(p) { var r = ranking(); return { t: 'end', pts: p.pts, ok: p.ok, n: H.qs.length, rank: rankOf(p, r), of: r.length, top: r.slice(0, 3).map(function (x) { return { nm: x.nm, pts: x.pts }; }) }; }

  /* ---- host screens ---- */
  function lobby() {
    setPhase('lobby'); var url = U.siteUrl(), link = url + '#live-' + H.pin, b = $('#lhb', H.d);
    $('#lhq', H.d).textContent = 'Lobby';
    b.innerHTML = '<div class="lv-lobby"><div class="lv-join"><div class="lv-lbl">Join at</div><div class="lv-site">' + E(url.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</div><div class="lv-lbl">Game PIN</div><div class="lv-pin">' + H.pin + '</div></div><div class="lv-qr">' + G.qrSvg(link, 6) + '</div></div>' +
      '<div class="lv-set"><label>Seconds per question <select id="lhT"><option value="0">Automatic (each quiz)</option><option value="10">10</option><option value="15">15</option><option value="20">20</option><option value="30">30</option><option value="45">45</option><option value="60">60</option><option value="90">90</option></select></label><label><input type="checkbox" id="lhshow"' + (H.show ? ' checked' : '') + '> Show live answers on the board</label></div>' +
      '<div class="lv-chips" id="lhchips"></div><div style="text-align:center"><button class="btn gold big" id="lhstart" disabled>▶ Start the game</button></div>' +
      (U.isLocal() ? '<div class="notice warn" style="max-width:640px;margin:14px auto 0">Students on phones need the public website address. Set it once in <b>Teacher → Settings &amp; backup → Site address</b>, or tell them to open the website and type the PIN.</div>' : '');
    $('#lhT', H.d).value = String(H.T); $('#lhT', H.d).onchange = function () { H.T = +this.value; };
    $('#lhshow', H.d).onchange = function () { H.show = this.checked; };
    $('#lhstart', H.d).onclick = startGame;
    refreshCount();
  }
  function startGame() { if (!online().length) { return; } sendAll(initMsg()); H.i = -1; nextQ(); }
  function nextQ() {
    if (H.paused) { setPause(false); } AP().stop(); clearInterval(H.tm); H.i++;
    if (H.i >= H.qs.length) { return finish(); }
    var q = H.qs[H.i], prev = H.qs[H.i - 1];
    if (q.blk && (!prev || !prev.blk || prev.blk.id !== q.blk.id)) { return listenScreen(q); }
    showQuestion();
  }
  function listenScreen(q) {
    setPhase('listen'); var left = 2, qs = listenMsg().qs, blk = q.blk, b = $('#lhb', H.d);
    $('#lhq', H.d).textContent = 'Question ' + (H.i + 1) + ' of ' + H.qs.length;
    sendAll(listenMsg());
    b.innerHTML = '<div class="ap-q" style="min-height:' + (qs ? 130 : 200) + 'px"><div><div style="font-size:' + (qs ? 44 : 70) + 'px">🎧</div>' + (blk.label ? '<div class="ls-part">' + E(blk.label) + '</div>' : '') + '<div id="lscap" style="font-size:26px">Listen carefully…</div></div></div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn gold big" id="lplay">▶ Play</button><button class="btn big" id="lgo">' + (qs ? 'Start the questions' : 'Show the question') + ' ▶</button></div><p style="text-align:center;opacity:.85;margin:0">Play the recording through the classroom speakers (up to two times).' + (qs ? ' Students can read the questions on their phones while they listen.' : '') + '</p>' + (qs ? qsHTML(qs, H.i) : '');
    function play() {
      if (left <= 0) { return; } if (H.paused) { setPause(false); } left--; var pb = $('#lplay', H.d); pb.disabled = true; $('#lscap', H.d).textContent = 'Playing…';
      AP().speak(blk, function (ok, why) { var p2 = H && $('#lplay', H.d); if (!p2) { return; } if (!ok) { left++; } $('#lscap', H.d).textContent = ok ? 'Finished' : AP().WHY[why]; p2.disabled = left <= 0; p2.textContent = left > 1 ? '▶ Play' : left > 0 ? '▶ Play again (' + left + ' left)' : 'No plays left'; });
    }
    $('#lplay', H.d).onclick = play; $('#lgo', H.d).onclick = function () { AP().stop(); showQuestion(); }; play();
  }
  function showQuestion() {
    var q = H.qs[H.i], b = $('#lhb', H.d), T = curT(), act = H.act; setPhase('q'); H.sx = {}; H.qStart = Date.now();
    Object.keys(H.players).forEach(function (k) { H.players[k].ans = null; H.players[k].ansT = 0; H.players[k].gain = 0; });
    $('#lhq', H.d).textContent = 'Question ' + (H.i + 1) + ' of ' + H.qs.length;
    var ctx = '';
    if (act.passage) { ctx += '<div class="ap-pass">' + act.passage + '</div>'; }
    if (q.chart) { ctx += '<div class="ap-pass" style="padding:6px;max-height:none;max-width:620px;width:100%;margin:0 auto">' + U.svgChart(q.chart, 620, 270) + '</div>'; }
    b.innerHTML = '<div class="lv-qtop"><div class="ap-timer" style="flex:1"><i id="lhtm"></i></div><span class="lv-sec" id="lhsec">' + T + '</span><span class="lv-ans" id="lhans">0 / ' + online().length + ' answered</span></div>' + ctx + '<div class="ap-q">' + E(q.q) + '</div><div class="ap-grid" id="lhgrid">' + q.o.map(function (x, i) { return '<div class="ap-opt c' + (i % 4) + '" data-i="' + i + '"><span class="sh">' + AP().SHAPES[i % 4] + '</span><span class="tx">' + E(x) + '</span><span class="cnt" id="lhc' + i + '"></span></div>'; }).join('') + '</div><div class="lv-ctl"><button class="btn gold" id="lhshowans">Show the answer ▶</button></div>';
    $('#lhshowans', H.d).onclick = reveal;
    Object.keys(H.players).forEach(function (k) { send(H.players[k], qMsg(H.players[k])); });
    clearInterval(H.tm); H.tm = setInterval(function () {
      if (!H || H.paused) { return; }
      var el = (Date.now() - H.qStart) / 1000, f = Math.max(0, 1 - el / T), bar = $('#lhtm', H.d), s = $('#lhsec', H.d);
      if (bar) { bar.style.width = f * 100 + '%'; } if (s) { s.textContent = Math.max(0, Math.ceil(T - el)); }
      if (G.sfx) { G.sfx.watch(H.sx || (H.sx = {}), T - el); }
      if (el >= T) { if (G.sfx) { G.sfx.timeup(); } reveal(); }
    }, 100);
    liveUpdate();
  }
  function liveUpdate() {
    if (!H || H.phase !== 'q') { return; }
    var on = online(), done = on.filter(function (p) { return p.ans !== null; }).length, a = $('#lhans', H.d);
    if (a) { a.textContent = done + ' / ' + on.length + ' answered'; }
    var q = H.qs[H.i], cnt = q.o.map(function () { return 0; });
    Object.keys(H.players).forEach(function (k) { var p = H.players[k]; if (p.ans !== null && p.ans >= 0 && p.ans < cnt.length) { cnt[p.ans]++; } });
    cnt.forEach(function (c, i) { var e = $('#lhc' + i, H.d); if (e) { e.textContent = H.show && c ? c : ''; } });
  }
  function checkAll() { if (!H || H.phase !== 'q' || H.paused) { return; } var on = online(); if (on.length && on.every(function (p) { return p.ans !== null; })) { var i0 = H.i; setTimeout(function () { if (H && H.phase === 'q' && H.i === i0 && !H.paused) { reveal(); } }, 600); } }
  function reveal() {
    if (!H || H.phase !== 'q') { return; } clearInterval(H.tm); setPhase('rev');
    var q = H.qs[H.i], T = curT(), cnt = q.o.map(function () { return 0; }), okN = 0;
    Object.keys(H.players).forEach(function (k) {
      var p = H.players[k], ok = p.ans === q.a;
      if (p.ans !== null && p.ans >= 0 && p.ans < cnt.length) { cnt[p.ans]++; }
      if (ok) { var el = Math.min(T, Math.max(0, ((p.ansT || Date.now()) - H.qStart) / 1000)); p.streak++; p.gain = Math.round(1000 * (1 - el / T / 2)) + Math.min(p.streak - 1, 5) * 50; p.pts += p.gain; p.ok++; okN++; } else { p.streak = 0; p.gain = 0; }
      p.b += ok ? '1' : '0';
    });
    Object.keys(H.players).forEach(function (k) { send(H.players[k], revMsg(H.players[k])); });
    var b = $('#lhb', H.d), r = ranking(), mx = Math.max.apply(null, cnt.concat([1])), act = H.act, last = H.i + 1 >= H.qs.length;
    var ctx = ''; if (act.passage) { ctx += ''; }
    b.innerHTML = '<div class="ap-q">' + E(q.q) + '</div><div class="lv-rev"><div class="lv-bars">' + q.o.map(function (x, i) { return '<div class="lv-bar c' + (i % 4) + (i === q.a ? ' right' : ' dim') + '"><div class="lv-barfill" style="height:' + Math.round(cnt[i] / mx * 100) + '%"></div><div class="lv-barn">' + cnt[i] + '</div><div class="lv-barl"><span class="sh">' + AP().SHAPES[i % 4] + '</span> ' + E(x) + (i === q.a ? ' ✔' : '') + '</div></div>'; }).join('') + '</div>' +
      '<div class="lv-board"><h3>🏆 Leaderboard</h3>' + (r.slice(0, 5).map(function (p, i) { return '<div class="lv-row"><b>' + (i + 1) + '</b><span>' + E(p.nm) + (p.streak > 1 ? ' 🔥' + p.streak : '') + '</span><span>' + p.pts + (p.gain ? ' <small>+' + p.gain + '</small>' : '') + '</span></div>'; }).join('') || '<div class="muted">No players</div>') + '<div class="lv-sum">' + okN + ' of ' + (r.length) + ' correct</div></div></div>' +
      '<div class="lv-ctl"><button class="btn gold big" id="lhnext">' + (last ? '🏆 Finish and show the podium' : 'Next question ▶') + '</button></div>';
    $('#lhnext', H.d).onclick = nextQ; $('#lhnext', H.d).focus();
  }
  function primary() { if (!H) { return; } if (H.paused) { setPause(false); return; } if (H.phase === 'q') { reveal(); } else if (H.phase === 'rev') { nextQ(); } else if (H.phase === 'listen') { var g = $('#lgo', H.d); if (g) { g.click(); } } }
  function finish() {
    setPhase('end'); clearInterval(H.tm);
    var r = ranking(); Object.keys(H.players).forEach(function (k) { send(H.players[k], endMsg(H.players[k])); });
    var recs = r.map(function (p) { return { nm: p.nm, pts: p.pts, ok: p.ok, n: H.qs.length, u: 0 }; });
    $('#lhq', H.d).textContent = 'Finished';
    $('#lhb', H.d).innerHTML = '<div class="lv-end"><h2>Game over 🎉</h2><p>' + r.length + ' player' + (r.length === 1 ? '' : 's') + '</p><div class="lv-board" style="max-width:560px;margin:0 auto">' + (r.slice(0, 10).map(function (p, i) { return '<div class="lv-row"><b>' + (i + 1) + '</b><span>' + E(p.nm) + '</span><span>' + p.pts + '</span></div>'; }).join('')) + '</div><div class="lv-ctl"><button class="btn gold big" id="lhpod">🏆 Show the podium</button> <button class="btn big" id="lhagain">Play another game</button> <button class="btn big" id="lhclose">Close</button></div></div>';
    $('#lhpod', H.d).onclick = function () { if (recs.length) { G.showPodium(H.act, recs, H.qs.length); } };
    $('#lhagain', H.d).onclick = function () { var a = H.act.n, t = H.T, s = H.show; shut(); G.live.host(a, { T: t, show: s }); };
    $('#lhclose', H.d).onclick = shut;
    if (recs.length) { setTimeout(function () { if (H && H.phase === 'end') { G.showPodium(H.act, recs, H.qs.length); } }, 700); }
  }

  /* =====================================================  PLAYER  ===================================================== */
  var P = null;
  G.live.join = function (pin) {
    if (P) { try { P.peer.destroy(); } catch (e) { /* ignore */ } P = null; }
    var u = G.store.get('who', { nm: '' }), tok = G.store.get('livetok', ''); if (!tok) { tok = 't' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); G.store.set('livetok', tok); }
    P = { pin: pin, tok: tok, nm: u.nm || '', step: 'name', pts: 0, answered: false };
    P.d = overlay('livejoin'); P.d.classList.add('lvp');
    if (P.nm) { connect(); } else { nameScreen(); }
  };
  function pbody(html) { var b = $('#lpb', P.d); if (!b) { P.d.innerHTML = '<div class="ap-top"><span id="lpt">🎮 Live game</span><span id="lpq"></span><span class="pill" id="lps">0</span><button class="btn small" id="lpx">Leave</button></div><div class="ap-body lv-body" id="lpb"></div>'; $('#lpx', P.d).onclick = leave; b = $('#lpb', P.d); } b.innerHTML = html; return b; }
  function leave() { if (!P) { return; } clearInterval(P.tm); clearInterval(P.mqj); P.mqOff = true; try { if (P.mqc) { P.mqc.close(); } } catch (e) { /* ignore */ } try { P.peer.destroy(); } catch (e) { /* ignore */ } P.d.remove(); document.body.style.overflow = ''; P = null; if (/^#live-/.test(location.hash)) { location.hash = 'home'; } }
  function nameScreen() {
    P.d.innerHTML = '<div class="ap-top"><span>🎮 Live game</span><span>PIN ' + E(P.pin) + '</span><button class="btn small" id="lpx">✕</button></div><div class="ap-body lv-body"><div class="lv-card"><h2>Join the game</h2><p>Type the name you want on the leaderboard.</p><input id="lpn" maxlength="20" placeholder="Your name" value="' + E(P.nm) + '" autocomplete="name"><button class="btn gold big" id="lpgo">Join</button><div id="lperr"></div></div></div>';
    $('#lpx', P.d).onclick = leave; var inp = $('#lpn', P.d); inp.focus();
    var go = function () { var nm = inp.value.trim(); if (!nm) { inp.focus(); return; } P.nm = nm; G.store.set('who', Object.assign(G.store.get('who', {}), { nm: nm })); connect(); };
    $('#lpgo', P.d).onclick = go; inp.onkeydown = function (e) { if (e.key === 'Enter') { go(); } };
  }
  function connect() {
    try { if (P.mqc) { P.mqc.close(); } } catch (e0) { /* ignore */ } clearInterval(P.mqj); P.mqOn = false; P.mqOff = false; P.mqUp = false; P.mqc = null;
    P.relay = false; P.over = false;
    var msg = function (t, retry) { var b = $('#lperr', P.d); if (b) { b.innerHTML = '<div class="notice bad" style="margin-top:12px">' + E(t) + '</div>'; } };
    pbody('<div class="lv-card"><h2>Connecting…</h2><p>Joining game ' + E(P.pin) + '</p></div>');
    if (!w.Peer) { nameScreen(); msg('Live mode could not load. Check your internet connection.'); return; }
    var peer; try { peer = mkPeer(); } catch (e) { nameScreen(); msg('Live mode is not available on this browser.'); return; }
    P.peer = peer; var opened = false, sig = false, na = false, hostId = PFX + P.pin, fb = null, timer = setTimeout(function () { if (!opened && P) { nameScreen(); P.mqOff = true; try { if (P.mqc) { P.mqc.close(); } } catch (e3) { /* ignore */ } msg(na ? 'Game not found. Check the PIN with your teacher, and that the teacher\'s game is still open.' : (sig || P.mqUp) ? 'The game server was reached but the teacher\'s screen did not answer [code B]. Check the PIN, and that the teacher\'s game is still open, then try again.' : 'Your phone could not reach the game server [code A]. Try Wi-Fi or mobile data, or another browser, then try again.'); try { peer.destroy(); } catch (e) { /* ignore */ } } }, 25000);
    function got() { if (!opened) { opened = true; clearTimeout(timer); } }
    var mqt = null;
    function startMq() {
      if (!P || P.mqOn || opened) { return; } P.mqOn = true; clearTimeout(mqt);
      var me = P, base = MQB + me.pin, myId = me.mid = 's' + Math.random().toString(36).slice(2, 10), bi = 0, cur = null;
      var rc = { open: true, relay: true, send: function (m) { if (cur && cur.ok) { cur.pub(base + '/u', JSON.stringify({ i: myId, m: m })); } }, on: function () { return rc; }, close: function () { } };
      function join() { rc.send({ t: 'join', tok: me.tok, nm: me.nm }); }
      var alive = 0;
      function go() {
        if (P !== me || me.over || me.mqOff) { return; }
        BROKERS.forEach(function (url) {
          alive++; var ended = false;
          function end() { if (ended) { return; } ended = true; alive--; if (!cur && alive <= 0 && !me.redial) { me.redial = setTimeout(function () { me.redial = null; go(); }, 2500); } }
          var mq = MQ(url, {
            open: function () { if (cur && cur.ok) { mq.close(); end(); return; } mq.sub(base + '/d/' + myId); cur = mq; me.mqc = mq; me.mqUp = true; me.relay = true; me.conn = rc; me.lastRx = Date.now(); join(); },
            msg: function (topic, txt) { if (P !== me || cur !== mq) { return; } var m; try { m = JSON.parse(txt); } catch (e) { return; } me.lastRx = Date.now(); got(); onHost(m); },
            close: function () { if (cur === mq) { cur = null; } end(); }
          });
          setTimeout(function () { if (!mq.ok) { mq.close(); end(); } }, 15000);
        });
      }
      go();
      me.mqj = setInterval(function () {
        if (P !== me || me.over || me.mqOff) { clearInterval(me.mqj); return; }
        if (!opened) { join(); return; } rc.send({ t: 'ping' });
        if (Date.now() - me.lastRx > 40000 && cur) { var dead = cur; cur = null; dead.close(); go(); }
      }, 4000);
    }
    mqt = setTimeout(startMq, 6000);
    peer.on('error', function (err) { if (!P) { return; } if (!opened) { if (err && err.type === 'peer-unavailable') { na = true; } if (err && err.type === 'webrtc') { /* the relay fallback will take over */ } else { clearTimeout(fb); startMq(); } } else if (!P.relay) { lost(); } });
    peer.on('open', function () {
      sig = true;
      var conn = peer.connect(hostId, { reliable: true }); P.conn = conn;
      conn.on('open', function () { if (P.relay) { return; } got(); conn.send({ t: 'join', tok: P.tok, nm: P.nm }); });
      conn.on('data', onHost); conn.on('close', function () { if (P && P.conn === conn) { lost(); } }); conn.on('error', function () { if (P && P.conn === conn && !P.relay) { lost(); } });
      // direct link did not open quickly (school networks often block it): use the relay through the server
      fb = setTimeout(function () {
        if (!P || P.peer !== peer || opened) { return; }
        var rc = new RelayConn(peer, hostId); P.relay = true; P.conn = rc; P.lastRx = Date.now();
        try { peer.socket.on('message', function (e) { if (!P || P.peer !== peer || !e || !e.payload || !e.payload.ge3 || e.src !== hostId) { return; } P.lastRx = Date.now(); got(); if (e.payload.m) { onHost(e.payload.m); } }); } catch (e2) { /* ignore */ }
        rc.send({ t: 'join', tok: P.tok, nm: P.nm });
        var jt = setInterval(function () { if (!P || P.peer !== peer || P.over) { clearInterval(jt); return; } if (!opened) { rc.send({ t: 'join', tok: P.tok, nm: P.nm }); return; } rc.send({ t: 'ping' }); if (Date.now() - P.lastRx > 30000) { clearInterval(jt); lost(); } }, 6000);
      }, 4500);
    });
  }
  function lost() {
    if (!P || P.over) { return; } clearInterval(P.tm);
    pbody('<div class="lv-card"><h2>Connection lost</h2><p>Your answers so far are saved. Tap to reconnect.</p><button class="btn gold big" id="lprc">Reconnect</button></div>');
    $('#lprc', P.d).onclick = function () { try { P.peer.destroy(); } catch (e) { /* ignore */ } connect(); };
  }
  function hold(on) { // the teacher paused the game
    P.paused = on; P.d.classList.toggle('is-paused', on);
    $$('#lpgrid .ap-opt', P.d).forEach(function (b) { b.disabled = on || P.answered; });
  }
  function onHost(m) {
    if (!P || !m) { return; }
    if (m.t === 'pause') { hold(true); return; }
    if (m.t === 'resume') { if (m.left && P.T) { P.t0 = Date.now() - (P.T - m.left) * 1000; } hold(false); return; }
    if (P.paused && /^(q|rev|listen|end|closed)$/.test(m.t)) { hold(false); }
    if (m.t === 'hello') { P.nm = m.nm; P.title = m.title; P.icon = m.icon; if (!P.started) { waiting(); } }
    else if (m.t === 'init') { P.started = true; P.passage = m.passage || ''; P.title = m.title; P.n = m.n; }
    else if (m.t === 'listen') { P.started = true; clearInterval(P.tm); setTop(m.i, m.n); pbody('<div class="lv-card"><div style="font-size:64px">🎧</div><h2>Listen to the board</h2><p>' + (m.qs ? 'Read the questions while you listen. You will answer them one by one afterwards.' : 'The question will appear in a moment.') + '</p></div>' + (m.qs ? qsHTML(m.qs, m.i) : '')); }
    else if (m.t === 'q') { P.started = true; question(m); }
    else if (m.t === 'got') { /* acknowledged */ }
    else if (m.t === 'pong') { /* keep-alive */ }
    else if (m.t === 'rev') { pReveal(m); }
    else if (m.t === 'end') { endScreen(m); }
    else if (m.t === 'closed') { P.over = true; pbody('<div class="lv-card"><h2>The game has ended</h2><p>Thanks for playing!</p><a class="btn gold big" href="#home" id="lphome">Back to the website</a></div>'); $('#lphome', P.d).onclick = function () { leave(); }; }
  }
  function setTop(i, n) { var q = $('#lpq', P.d); if (q) { q.textContent = 'Question ' + (i + 1) + ' of ' + n; } }
  function setPts(v) { P.pts = v; var s = $('#lps', P.d); if (s) { s.textContent = v; } }
  function waiting() {
    pbody('<div class="lv-card"><div style="font-size:54px">✅</div><h2>You are in, ' + E(P.nm) + '!</h2><p>Look at the board. The game starts when your teacher presses Start.</p><div class="lv-wait"><i></i><i></i><i></i></div><button class="btn small" id="lpchg">Not you? Change name</button></div>');
    $('#lpchg', P.d).onclick = function () { try { P.peer.destroy(); } catch (e) { /* ignore */ } P.nm = ''; nameScreen(); };
  }
  function question(m) {
    P.answered = false; P.qi = m.i; P.qo = m.o; clearInterval(P.tm); setTop(m.i, m.n); setPts(m.pts || P.pts);
    var ctx = '';
    if (P.passage) { ctx += '<details class="lv-pass"><summary>📖 Show the reading passage</summary><div class="ap-pass">' + P.passage + '</div></details>'; }
    if (m.chart) { ctx += '<div class="ap-pass" style="padding:6px;max-height:none;margin:0 auto;width:100%">' + U.svgChart(m.chart, 520, 240) + '</div>'; }
    pbody('<div class="ap-timer"><i id="lptm"></i></div>' + ctx + '<div class="ap-q" style="min-height:90px">' + E(m.q) + '</div><div class="ap-grid" id="lpgrid">' + m.o.map(function (x, i) { return '<button class="ap-opt c' + (i % 4) + '" data-i="' + i + '"><span class="sh">' + AP().SHAPES[i % 4] + '</span><span>' + E(x) + '</span></button>'; }).join('') + '</div>');
    $$('#lpgrid .ap-opt', P.d).forEach(function (b) { b.onclick = function () { answer(+b.getAttribute('data-i')); }; });
    P.t0 = Date.now(); P.T = m.T; P.tm = setInterval(function () { if (P.paused) { return; } var f = Math.max(0, 1 - (Date.now() - P.t0) / 1000 / P.T), bar = $('#lptm', P.d); if (bar) { bar.style.width = f * 100 + '%'; } }, 100);
  }
  function answer(k) {
    if (P.answered || P.paused) { return; } P.answered = true;
    try { P.conn.send({ t: 'ans', tok: P.tok, qi: P.qi, k: k }); } catch (e) { /* ignore */ }
    $$('#lpgrid .ap-opt', P.d).forEach(function (b, i) { b.disabled = true; if (i !== k) { b.classList.add('dim'); } else { b.classList.add('right'); } });
    var g = $('#lpgrid', P.d); if (g) { g.insertAdjacentHTML('afterend', '<div class="lv-sent">Answer sent ✔ — wait for the board…</div>'); }
  }
  function pReveal(m) {
    clearInterval(P.tm); setPts(m.pts); setTop(m.i, m.n);
    var cls = m.ok ? 'ok' : 'bad', head = m.ok ? '✔ Correct!' : (m.ans === null || m.ans < 0 ? '⏱ Time is up' : '✖ Not quite');
    pbody('<div class="ap-fb ' + cls + '" style="position:static"><div style="font-size:34px;font-weight:800">' + head + '</div>' + (m.ok ? '<div style="font-size:28px;margin:6px 0">+' + m.gain + '</div>' : '') + '<small>' + (m.ok ? (m.streak > 1 ? '🔥 ' + m.streak + ' in a row' : 'Faster answers earn more points') : 'The correct answer is ' + AP().SHAPES[m.a % 4] + ' ' + E((P.qo || [])[m.a] || '')) + '</small></div><div class="lv-card" style="margin-top:12px"><p style="margin:0">You are <b>#' + m.rank + '</b> of ' + m.of + ' · <b>' + m.pts + '</b> points</p>' + (m.last ? '<p class="muted" style="margin:6px 0 0">That was the last question!</p>' : '<p class="muted" style="margin:6px 0 0">Next question coming up…</p>') + '</div>');
  }
  function endScreen(m) {
    clearInterval(P.tm); P.over = true; setPts(m.pts);
    var medal = m.rank === 1 ? '🥇' : m.rank === 2 ? '🥈' : m.rank === 3 ? '🥉' : '🎉';
    pbody('<div class="lv-card"><div style="font-size:70px">' + medal + '</div><h2>You finished #' + m.rank + ' of ' + m.of + '</h2><p style="font-size:22px;margin:4px 0"><b>' + m.pts + '</b> points · ' + m.ok + ' of ' + m.n + ' correct</p><p class="muted">Well done, ' + E(P.nm) + '!</p><button class="btn gold big" id="lpdone">Back to the website</button></div>');
    $('#lpdone', P.d).onclick = leave;
  }
})(window);
