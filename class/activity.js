/* GE3 class activities: Kahoot-style quiz player, results, podium */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  G.ACTS = (w.ACTS || []).filter(function (a) { return !a.hidden; });
  G.act = function (n) { return (w.ACTS || []).filter(function (a) { return a.n === n; })[0]; };
  var SHAPES = ['▲', '◆', '●', '■'], T = 20;
  var A = null, tm = null;

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function prepQs(act) {
    var base = act.ordered ? act.qs : shuffle(act.qs);
    return base.map(function (q) { if (Array.isArray(q)) { var opts = shuffle([q[1], q[2], q[3], q[4]]); return { q: q[0], o: opts, a: opts.indexOf(q[1]), T: act.T }; } if (q.fixed) { return Object.assign({}, q); } var ans = q.o[q.a], sh2 = shuffle(q.o); return Object.assign({}, q, { o: sh2, a: sh2.indexOf(ans) }); });
  }
  /* ---------- hub page ---------- */
  G.pages = G.pages || {};
  G.ACT_GROUPS = { L: '🎧 Listening', R: '📖 Reading', W: '✍️ Writing', S: '🗣️ Speaking', V: '🧩 Vocabulary & Grammar' };
  G.ACT_CATS = [];
  G.ACTS.forEach(function (a) { if (!G.ACT_CATS.some(function (c) { return c[0] === a.group && c[1] === a.cat; })) { G.ACT_CATS.push([a.group, a.cat]); } });
  G.ACT_CATS.sort(function (x, y) { return 'LRWSV'.indexOf(x[0]) - 'LRWSV'.indexOf(y[0]); });
  var grp = 'L';
  G.pages.act = function (app) {
    if (G.actGroup) { grp = G.actGroup; G.actGroup = null; }
    var cats = {}; G.ACT_CATS.forEach(function (c) { (cats[c[0]] = cats[c[0]] || []).push(c[1]); });
    var h = '<div class="acts-page"><div class="page-head"><div class="wrap"><span class="eyebrow">Class activities</span><h1>🎮 Quick games for the classroom</h1><p>Kahoot-style quizzes: faster correct answers earn more points. Play alone to practise, or press <b>📡 Live game</b> to run it on the board like Kahoot: students join with a PIN or QR code and you choose the time for each question.</p></div></div><div class="wrap"><div class="tabs" id="gtabs">' + Object.keys(G.ACT_GROUPS).map(function (k) { return '<button data-g="' + k + '" class="' + (grp === k ? 'on' : '') + '">' + G.ACT_GROUPS[k] + '</button>'; }).join('') + '</div>';
    cats[grp].forEach(function (cat) {
      var list = G.ACTS.filter(function (a) { return a.group === grp && a.cat === cat; });
      h += '<h2 style="font-family:var(--display);font-size:24px;margin:20px 0 0">' + cat + '</h2>';
      if (list[0].test) { h += testCards(list); return; }
      h += '<div class="act-cards">' + list.map(function (a) { return '<div class="acard"><div class="ai">' + a.icon + '</div><h3>' + E(a.title) + '</h3><p class="muted" style="margin:0">' + E(a.blurb) + '</p><div class="meta" style="display:flex;gap:6px"><span class="chip">' + a.qs.length + ' questions</span>' + (a.listen ? '<span class="chip gold">audio</span>' : '') + '</div><div style="display:flex;gap:8px;margin-top:auto"><button class="btn primary" data-play="' + a.n + '" style="flex:1">Play solo</button><button class="btn gold" data-live="' + a.n + '" style="flex:1">📡 Live game</button></div></div>'; }).join('') + '</div>';
    });
    var st = +G.store.get('solot', 0);
    h = h.replace('<div class="wrap"><div class="tabs" id="gtabs">', '<div class="wrap"><div class="notice" style="margin:16px 0 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Time for each question:</b> <select id="solot" style="padding:6px 10px;border-radius:8px">' + [[0, 'Automatic'], [10, '10 seconds'], [15, '15 seconds'], [20, '20 seconds'], [30, '30 seconds'], [45, '45 seconds'], [60, '60 seconds'], [90, '90 seconds']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === st ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div class="tabs" id="gtabs">');
    app.innerHTML = h + '</div></div>';
    $('#solot').onchange = function () { G.store.set('solot', +this.value); };
    $$('#gtabs button').forEach(function (b) { b.onclick = function () { grp = b.getAttribute('data-g'); G.pages.act(app); }; });
    $$('[data-live]').forEach(function (b) { b.onclick = function () { if (G.live && G.live.host) { G.live.host(+b.getAttribute('data-live'), { T: +(($('#solot') || {}).value || 0) }); } }; });
    $$('[data-play]').forEach(function (b) { b.onclick = function () { var u = G.store.get('who', { nm: '' }); G.startActivity({ act: +b.getAttribute('data-play'), mode: 'solo', tsec: +G.store.get('solot', 0), who: { nm: u.nm || 'Player' } }); }; });
  };

  // the listening tests: one card per test, one row per part, so each part plays its own recording
  function testCards(list) {
    var by = {}; list.forEach(function (a) { (by[a.test] = by[a.test] || []).push(a); });
    return '<div class="act-cards">' + Object.keys(by).map(function (t) {
      return '<div class="acard"><div class="ai">🎧</div><h3>Listening Test ' + t + '</h3>' + by[t].map(function (a) {
        return '<div class="part-row"><div><b>Part ' + a.part + '</b><small>' + a.qs.length + ' questions · ' + E(a.blurb.replace(/\.$/, '')) + '</small></div><button class="btn small primary" data-play="' + a.n + '" aria-label="Play solo: ' + E(a.title) + '">Solo</button><button class="btn small gold" data-live="' + a.n + '" aria-label="Live game: ' + E(a.title) + '">📡 Live</button></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }

  /* ---------- a running game can be set aside while the teacher's page is open ---------- */
  G.dock = function (el, label, back) {
    G.undock(); el.style.display = 'none'; document.body.style.overflow = '';
    var b = document.createElement('button'); b.className = 'btn gold dock-btn'; b.id = 'dockbtn'; b.textContent = label;
    b.onclick = function () { G.undock(); el.style.display = ''; document.body.style.overflow = 'hidden'; back(); };
    document.body.appendChild(b);
    if (location.hash === '#teacher') { G.route(); } else { location.hash = '#teacher'; }
  };
  G.undock = function () { var b = document.getElementById('dockbtn'); if (b) { b.remove(); } };

  /* ---------- player ---------- */
  G.startActivity = function (o) {
    if (A && !A.done) { quitTo(null); }
    var act = G.act(o.act), solo = o.mode === 'solo';
    var qs = prepQs(act);
    A = { o: o, act: act, qs: qs, blk: null, plays: {}, i: 0, pts: 0, ok: 0, streak: 0, b: '', t0: Date.now(), done: false, locked: false };
    var d = document.createElement('div'); d.className = 'actplay'; d.id = 'actplay'; document.body.appendChild(d); document.body.style.overflow = 'hidden';
    d.innerHTML = '<div class="ap-top"><span>' + act.icon + ' ' + E(act.title.slice(0, 40)) + '</span><span id="apq"></span><span class="pill" id="apw"' + (o.endAt ? '' : ' style="display:none"') + '></span><span class="pill" id="aps">0</span><span class="ap-btns">' + (solo ? '<button class="btn small gold" id="appause">⏸ Pause</button><button class="btn small" id="apteach"><img class="t-face" src="teacher-face.jpg" alt=""> Teacher</button>' : '') + '<button class="btn small" id="apx">✕ Exit</button></span></div><div class="ap-body" id="apb"></div>';
    if (solo) {
      $('#appause', d).onclick = function () { setPause(!A.paused); };
      $('#apteach', d).onclick = function () { setPause(true); G.dock(d, '▶ Back to the game', function () {}); };
    }
    $('#apx', d).onclick = function () { askExit(d); };
    d.addEventListener('keydown', function (e) { var k = +e.key; if (k >= 1 && k <= 4 && !A.locked && !A.paused && A.qs[A.i] && k <= A.qs[A.i].o.length) { pick(k - 1); } });
    A.win = setInterval(function () { if (!A || A.done) { return; } var w1 = $('#apw'); if (o.endAt) { var rem = o.endAt - Date.now(); if (w1) { w1.textContent = '⏱ ' + G.mmss(rem / 1000); } if (rem <= 0) { end(true); } } else if (w1) { w1.style.display = 'none'; } }, 500);
    ask();
  };
  var speakTok = 0;
  var aud = null, held = false; // held = the teacher paused the recording
  function stopAudio() { speakTok++; held = false; try { if (aud) { aud.onended = null; aud.onerror = null; aud.pause(); aud = null; } } catch (e0) { /* ignore */ } try { if (w.speechSynthesis) { w.speechSynthesis.cancel(); w.speechSynthesis.resume(); } } catch (e) { /* ignore */ } }
  function pauseAudio() { held = true; try { if (aud) { aud.pause(); } else if (w.speechSynthesis) { w.speechSynthesis.pause(); } } catch (e) { /* ignore */ } }
  function resumeAudio() { if (!held) { return; } held = false; try { if (aud) { if (!aud.ended) { var p = aud.play(); if (p && p.catch) { p.catch(function () { /* onerror reports real failures */ }); } } } else if (w.speechSynthesis) { w.speechSynthesis.resume(); } } catch (e) { /* ignore */ } }
  function pickVoice(i) { var v = (w.speechSynthesis.getVoices() || []).filter(function (x) { return /^en/i.test(x.lang); }); if (!v.length) { return null; } var gb = v.filter(function (x) { return /en[-_]GB/i.test(x.lang); }), pool = gb.length ? gb : v; return pool[i % pool.length]; }
  // onEnd(ok, why): why is 'tap' (the browser wants a tap first), 'load' (the recording did not load) or 'none' (no audio on this device)
  function speak(blk, onEnd) {
    if (blk.audio) {
      stopAudio(); var tk = ++speakTok, over = false, me = aud = new Audio(blk.audio);
      var fail = function (why) {
        if (over || tk !== speakTok) { return; } over = true;
        if (why === 'load' && blk.script && blk.script.length && w.speechSynthesis) { aud = null; speak({ id: blk.id, intro: blk.intro, script: blk.script }, onEnd); return; }
        stopAudio(); onEnd(false, why);
      };
      me.onended = function () { if (tk === speakTok && !over) { over = true; onEnd(true); } }; me.onerror = function () { fail('load'); };
      var pr = me.play();
      if (pr && pr.catch) { pr.catch(function (e) { if (e && e.name === 'AbortError') { return; } fail(e && e.name === 'NotAllowedError' ? 'tap' : 'load'); }); }
      return;
    }
    if (!w.speechSynthesis) { onEnd(false, 'none'); return; }
    stopAudio(); var tok = ++speakTok, sp = {}, ns = 0, lines = (blk.intro ? [{ w: '', t: blk.intro, narr: true }] : []).concat(blk.script), i = 0;
    (function next() {
      if (tok !== speakTok) { return; } if (i >= lines.length) { onEnd(true); return; }
      var ln = lines[i++], u = new SpeechSynthesisUtterance(ln.t); u.lang = 'en-GB'; u.rate = blk.script.length === 2 && blk.script[0].t === blk.script[1].t ? 0.8 : 0.92;
      if (ln.narr) { u.voice = pickVoice(0); } else { if (!(ln.w in sp)) { sp[ln.w] = ns++; } var k = sp[ln.w]; u.voice = pickVoice(k + 1); u.pitch = k % 2 ? 1.2 : 0.9; }
      u.onend = function () { setTimeout(next, ln.narr ? 1200 : 500); }; u.onerror = function () { setTimeout(next, 100); };
      w.speechSynthesis.speak(u);
    })();
  }
  var WHY = { tap: 'Press Play to start the recording.', load: 'The recording did not load. Check the internet and press Play again.', none: 'Audio is not supported on this device. Read the script aloud.' };
  G._ap = { shuffle: shuffle, speak: speak, stop: stopAudio, pause: pauseAudio, resume: resumeAudio, WHY: WHY, SHAPES: SHAPES, prep: prepQs };
  function ctxHTML(q) {
    var h = '';
    if (A.act.passage) { h += '<div class="ap-pass">' + A.act.passage + '</div>'; }
    if (q.chart) { h += '<div class="ap-pass" style="padding:6px;max-height:none;max-width:560px;width:100%;margin:0 auto">' + U.svgChart(q.chart, 560, 250) + '</div>'; }
    return h;
  }
  function ask() {
    var q = A.qs[A.i];
    if (q.blk && A.blk !== q.blk.id) { A.blk = q.blk.id; listenScreen(q); return; }
    showQ(q);
  }
  function listenScreen(q) {
    var left = 2, blk = q.blk, L = [], k0 = A.i; A.locked = true;
    for (var z = A.i; z < A.qs.length && A.qs[z].blk && A.qs[z].blk.id === blk.id; z++) { L.push(A.qs[z]); }
    var sel = L.map(function () { return -1; });
    $('#apq').textContent = 'Questions ' + (k0 + 1) + '–' + (k0 + L.length) + ' of ' + A.qs.length;
    var qh = L.map(function (x, n) {
      return '<div style="background:rgba(255,255,255,.1);border-radius:12px;padding:12px 14px"><div style="font-weight:700;margin-bottom:8px">' + (k0 + n + 1) + '. ' + E(x.q) + '</div><div style="display:grid;gap:6px">' + x.o.map(function (o, k) { return '<button class="lq-o" data-n="' + n + '" data-k="' + k + '" style="text-align:left;padding:10px 12px;border-radius:10px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit;font:inherit;cursor:pointer"><b>' + 'ABCD'.charAt(k) + '.</b> ' + E(o) + '</button>'; }).join('') + '</div></div>';
    }).join('');
    $('#apb').innerHTML = '<div class="ap-q" style="min-height:130px"><div><div style="font-size:48px">🎧</div>' + (blk.label ? '<div class="ls-part">' + E(blk.label) + '</div>' : '') + '<div id="lscap">Press Play to listen</div></div></div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn gold" id="lplay">▶ Play</button></div><p style="text-align:center;opacity:.9;margin:0" id="lnote">Answer the questions <b>while you listen</b>. You can listen up to two times. Tap an answer; you can change it until you press Submit.</p><div style="display:grid;gap:10px;max-width:760px;width:100%;margin:6px auto 0;text-align:left">' + qh + '</div><div style="text-align:center;margin:12px 0 24px"><button class="btn primary big" id="lsub">Submit my answers</button></div>';
    function play() {
      if (left <= 0) { return; } if (A.paused) { setPause(false); } left--; $('#lplay').disabled = true; $('#lscap').textContent = 'Playing…';
      speak(blk, function (ok, why) { var p = $('#lplay'); if (!p) { return; } if (!ok) { left++; } $('#lscap').textContent = ok ? 'Finished' : WHY[why]; p.disabled = left <= 0; p.textContent = left > 1 ? '▶ Play' : left > 0 ? '▶ Play again (' + left + ' left)' : 'No plays left'; });
    }
    $('#lplay').onclick = play;
    $$('.lq-o').forEach(function (bt) { bt.onclick = function () { var n = +bt.getAttribute('data-n'), k = +bt.getAttribute('data-k'); sel[n] = k; $$('.lq-o').forEach(function (x) { if (+x.getAttribute('data-n') === n) { var on = +x.getAttribute('data-k') === k; x.style.background = on ? '#ffc107' : 'rgba(255,255,255,.08)'; x.style.color = on ? '#0d0f14' : ''; x.style.borderColor = on ? '#ffc107' : 'rgba(255,255,255,.25)'; } }); }; });
    $('#lsub').onclick = function () {
      if (A.paused) { setPause(false); } stopAudio(); A.lastBlk = blk; var rows = '', got = 0, p0 = A.pts;
      L.forEach(function (x, n) {
        var ok = sel[n] === x.a; if (ok) { A.streak++; A.pts += 700 + Math.min(A.streak - 1, 5) * 50; A.ok++; got++; } else { A.streak = 0; } A.b += ok ? '1' : '0';
        rows += '<div style="background:rgba(255,255,255,.1);border-radius:12px;padding:10px 14px;text-align:left"><b>' + (k0 + n + 1) + '. ' + (ok ? '✔' : '✖') + '</b> ' + E(x.q) + '<div style="opacity:.9;margin-top:4px">' + (ok ? 'Your answer: ' : 'Correct answer: ') + '<b>' + E(x.o[x.a]) + '</b>' + (ok || sel[n] < 0 ? '' : ' <span style="opacity:.8">(you chose ' + E(x.o[sel[n]]) + ')</span>') + '</div></div>';
      });
      $('#aps').textContent = A.pts; A.i = k0 + L.length - 1;
      var last = A.i + 1 >= A.qs.length;
      $('#apb').innerHTML = '<div class="ap-fb ' + (got === L.length ? 'ok' : 'bad') + '" style="position:static">' + got + ' of ' + L.length + ' correct<small>Points added: ' + (A.pts - p0) + '</small></div><div style="display:grid;gap:8px;max-width:760px;width:100%;margin:8px auto">' + rows + '</div><div style="text-align:center;margin:10px 0 24px"><button class="btn gold big" id="apn">' + (last ? 'See my score' : 'Next') + '</button></div>';
      $('#apn').onclick = next;
    };
  }
  function showQ(q) {
    A.locked = false; A.sx = {}; A.qt = Date.now(); A.T = (A.o.session && A.o.session.tsec) || A.o.tsec || q.T || A.act.T || 20;
    $('#apq').textContent = 'Question ' + (A.i + 1) + ' of ' + A.qs.length;
    $('#apb').innerHTML = '<div class="ap-timer"><i id="aptm"></i></div>' + ctxHTML(q) + '<div class="ap-q">' + E(q.q) + '</div><div class="ap-grid">' + q.o.map(function (x, i) { return '<button class="ap-opt c' + (i % 4) + '" data-i="' + i + '"><span class="sh">' + SHAPES[i % 4] + '</span><span>' + E(x) + '</span></button>'; }).join('') + '</div>';
    $$('.ap-opt').forEach(function (b) { b.onclick = function () { pick(+b.getAttribute('data-i')); }; });
    clearInterval(tm); tm = setInterval(function () { var nw = Date.now(); if (A.paused) { A.qt += nw - (A.pl || nw); A.pl = nw; return; } A.pl = nw; var el = (Date.now() - A.qt) / 1000, f = Math.max(0, 1 - el / A.T), bar = $('#aptm'); if (bar) { bar.style.width = f * 100 + '%'; } SX.watch(A.sx || (A.sx = {}), A.T - el); if (el >= A.T) { SX.timeup(); pick(-1); } }, 100);
  }
  function pick(i) {
    if (A.locked || A.paused) { return; } A.locked = true; clearInterval(tm);
    var q = A.qs[A.i], TT = A.T || T, el = Math.min(TT, (Date.now() - A.qt) / 1000), ok = i === q.a, gain = 0;
    if (ok) { A.streak++; gain = Math.round(1000 * (1 - el / TT / 2)) + Math.min(A.streak - 1, 5) * 50; A.pts += gain; A.ok++; } else { A.streak = 0; }
    A.b += ok ? '1' : '0';
    $$('.ap-opt').forEach(function (b, k) { b.disabled = true; if (k === q.a) { b.classList.add('right'); } else { b.classList.add('dim'); } });
    $('#aps').textContent = A.pts;
    var fb = document.createElement('div'); fb.className = 'ap-fb ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = (ok ? '✔ Correct! +' + gain : (i < 0 ? '⏱ Time is up' : '✖ Not quite')) + '<small>' + (ok ? (A.streak > 1 ? '🔥 ' + A.streak + ' in a row' : 'Faster answers earn more points') : 'Correct answer: ' + E(q.o[q.a])) + '</small><button class="btn gold" id="apn" style="margin-top:12px">' + (A.i + 1 < A.qs.length ? 'Next question' : 'See my score') + '</button>';
    $('#apb').appendChild(fb); $('#apn').onclick = next; $('#apn').focus();
    A.auto = setTimeout(next, 4500);
  }
  // teacher's pause in a solo game: stops the clock, the recording and the automatic next question
  function setPause(on) {
    if (!A || A.done || !!A.paused === on) { return; }
    A.paused = on;
    if (on) { A.hadAuto = !!A.auto; clearTimeout(A.auto); A.auto = null; pauseAudio(); } else { if (A.hadAuto) { A.auto = setTimeout(next, 3500); } A.hadAuto = false; resumeAudio(); }
    var d = $('#actplay'), b = $('#appause'); if (d) { d.classList.toggle('is-paused', on); } if (b) { b.textContent = on ? '▶ Resume' : '⏸ Pause'; }
  }
  function quitTo(hash) {
    if (!A) { return; } G.undock();
    A.paused = false; A.done = true; clearInterval(tm); clearInterval(A.win); clearTimeout(A.auto); stopAudio();
    var d = $('#actplay'); if (d) { d.remove(); } document.body.style.overflow = '';
    if (!hash) { return; } if (location.hash === hash) { if (G.route) { G.route(); } } else { location.hash = hash; }
  }
  function askExit(d) {
    if (!A || A.done || $('#apexit')) { return; }
    var m = document.createElement('div'); m.id = 'apexit'; m.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;z-index:5;padding:16px';
    var solo = A.o && A.o.mode === 'solo';
    m.innerHTML = '<div style="background:#fff;color:#0d0f14;border-radius:16px;padding:22px;max-width:380px;width:100%;text-align:center"><h3 style="margin:0 0 6px">Leave this activity?</h3><p class="muted" style="margin:0 0 16px">' + (solo ? 'Your score so far will not be saved.' : 'Your score for this activity will not be sent to your teacher.') + '</p><div style="display:grid;gap:8px"><button class="btn primary" id="apk">▶ Keep playing</button><button class="btn" id="apr">↻ Restart this activity</button><button class="btn" id="apm">🎮 Back to all activities</button><button class="btn" id="aph">🏠 Exit to home page</button></div></div>';
    d.appendChild(m);
    var was = !!A.paused; setPause(true);
    $('#apk').onclick = function () { if (!was) { setPause(false); } m.remove(); };
    $('#apr').onclick = function () { var o = A.o; quitTo(null); G.startActivity(o); };
    $('#apm').onclick = function () { quitTo('#act'); };
    $('#aph').onclick = function () { quitTo('#home'); };
  }
  function next() { if (A.paused) { setPause(false); } clearTimeout(A.auto); A.auto = null; stopAudio(); if (A.i + 1 < A.qs.length) { A.i++; ask(); } else { end(false); } }
  function end(auto) {
    if (A.done) { return; } A.done = true; clearInterval(tm); clearInterval(A.win); clearTimeout(A.auto);
    while (A.b.length < A.qs.length) { A.b += '0'; }
    var u = A.o.who, r = { v: 1, sk: 'ac', ex: A.act.n, nm: u.nm || 'Player', id: '', cl: '', cd: A.o.session ? A.o.session.code : '', sn: 0, t0: A.t0, t1: Date.now(), u: Math.round((Date.now() - A.t0) / 1000), pts: A.pts, ok: A.ok, n: A.qs.length, b: A.b };
    G.undock(); stopAudio(); var d = $('#actplay'); if (d) { d.remove(); } document.body.style.overflow = '';
    var code = G.packResult(r); G.lastAct = { r: r, code: code, mode: A.o.mode, act: A.act, auto: auto };
    if (A.o.session) { var sub = G.store.get('sub', {}); sub[A.o.session.code + '|' + G.norm(r.nm)] = code; G.store.set('sub', sub); }
    location.hash = 'actresult'; if (G.route) { G.route(); }
  }

  /* ---------- student result ---------- */
  G.pages.actresult = function (app) {
    var R = G.lastAct; if (!R) { app.innerHTML = '<div class="wrap"><div class="panel" style="margin-top:30px"><h3>No result to show</h3><a class="btn primary" href="#act">Class activities</a></div></div>'; return; }
    var r = R.r, p = U.pct(r.ok, r.n), msg = p >= 90 ? 'Outstanding! 🌟' : p >= 70 ? 'Great work! 👏' : p >= 50 ? 'Good effort – keep practising 💪' : 'Keep going – you will improve 📚';
    app.innerHTML = '<div style="background:linear-gradient(160deg,#0d0f14,#0a3a9c);color:#fff;padding:30px 0"><div class="wrap ap-end"><div style="font-size:42px">' + R.act.icon + '</div><h2 style="font-family:var(--display);margin:6px 0">' + E(R.act.title) + '</h2><div class="score">' + r.pts + '</div><div style="font-size:18px;margin:6px 0 4px">points · ' + r.ok + ' of ' + r.n + ' correct · ' + G.mmss(r.u) + '</div><div style="font-size:22px;font-weight:700">' + msg + (R.auto ? '<br><small>Time ran out, your answers were submitted.</small>' : '') + '</div></div></div>' +
      '<div class="wrap narrow" style="padding:22px 0">' + (R.mode === 'class' ? '<div class="panel" style="border:2px solid var(--brand)"><h3>📤 Send this code to your teacher</h3><p>Copy the code and send it in your class chat so your score appears on the podium.</p><textarea class="codeout" readonly id="acode" style="min-height:70px">' + E(R.code) + '</textarea><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn primary" id="cpa">Copy code</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(R.code) + '">Send via WhatsApp</a></div></div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="again">Play again</button><a class="btn" href="#act">More activities</a><a class="btn" href="#home">Home</a></div></div>';
    var c = $('#cpa'); if (c) { c.onclick = function () { U.copy(R.code, 'Code copied'); }; }
    $('#again').onclick = function () { G.startActivity({ act: r.ex, mode: 'solo', tsec: +G.store.get('solot', 0), who: { nm: r.nm } }); };
  };

  /* ---------- podium (teacher) ---------- */
  G.leaderboard = function (list) { // list of ac result records -> ranked best attempt per student
    var best = {};
    list.forEach(function (r) { var k = G.norm(r.nm); var b = best[k]; if (!b || r.pts > b.pts || (r.pts === b.pts && r.u < b.u)) { best[k] = r; } });
    return Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, b) { return b.pts - a.pts || a.u - b.u; });
  };
  var SX = G.sfx = { ctx: null, on: function () { try { return localStorage.getItem('ieltsc.mute') !== '1'; } catch (e) { return true; } } };
  SX.c = function () { try { if (!SX.ctx) { var C = w.AudioContext || w.webkitAudioContext; SX.ctx = new C(); } if (SX.ctx.state === 'suspended') { SX.ctx.resume(); } return SX.ctx; } catch (e) { return null; } };
  SX.tone = function (f, at, d, type, vol) { var c = SX.c(); if (!c || !SX.on()) { return; } var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); };
  SX.noise = function (at, d, vol) { var c = SX.c(); if (!c || !SX.on()) { return; } var t = c.currentTime + (at || 0), n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (var i = 0; i < n; i++) { a[i] = (Math.random() * 2 - 1) * (1 - i / n); } var s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol || 0.2; s.connect(g); g.connect(c.destination); s.start(t); };
  // one tick per second for the last 5 seconds; rem = whole seconds left (5..1)
  SX.tick = function (rem) { SX.tone(rem <= 2 ? 1320 : 880, 0, 0.12, 'square', rem <= 2 ? 0.2 : 0.14); if (rem === 1) { SX.tone(1320, 0.15, 0.12, 'square', 0.2); } };
  SX.timeup = function () { SX.tone(220, 0, 0.35, 'sawtooth', 0.22); SX.tone(165, 0.18, 0.5, 'sawtooth', 0.22); };
  SX.drum = function (secs) { var n = Math.round((secs || 1.8) / 0.09); for (var i = 0; i < n; i++) { SX.noise(i * 0.09, 0.06, 0.12 + 0.14 * i / n); } SX.tone(110, 0, secs || 1.8, 'triangle', 0.12); };
  SX.win = function () { SX.drum(1.6); var m = [523, 659, 784, 1047, 784, 1047, 1319, 1568]; m.forEach(function (f, i) { SX.tone(f, 1.7 + i * 0.16, 0.34, 'triangle', 0.26); SX.tone(f / 2, 1.7 + i * 0.16, 0.34, 'sine', 0.12); }); [1047, 1319, 1568].forEach(function (f) { SX.tone(f, 1.7 + m.length * 0.16, 0.9, 'triangle', 0.22); }); SX.noise(1.7, 0.4, 0.12); };
  SX.right = function () { SX.tone(660, 0, 0.12, 'triangle', 0.22); SX.tone(990, 0.1, 0.22, 'triangle', 0.22); };
  SX.wrong = function () { SX.tone(200, 0, 0.3, 'sawtooth', 0.18); };
  // tick helper: call from a timer with seconds left (float); fires once per whole second at 5..1
  SX.watch = function (st, left) { var r = Math.ceil(left - 0.001); if (r >= 1 && r <= 5 && st.r !== r) { st.r = r; SX.tick(r); } };
  document.addEventListener('click', function () { SX.c(); }, { once: true });
  function confetti() {
    var cols = ['#ffc107', '#c8102e', '#0a3a9c', '#0a3a9c', '#c8102e', '#ffffff'];
    for (var i = 0; i < 110; i++) { (function (i) { setTimeout(function () { var c = document.createElement('div'); c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length]; c.style.animationDuration = (2.5 + Math.random() * 2.5) + 's'; c.style.transform = 'rotate(' + Math.random() * 360 + 'deg)'; document.body.appendChild(c); setTimeout(function () { c.remove(); }, 5600); }, Math.random() * 1500); })(i); }
  }
  function fanfare() { var m = [523, 659, 784, 1047, 784, 1047, 1319, 1568]; m.forEach(function (f, i) { SX.tone(f, i * 0.16, 0.34, 'triangle', 0.26); SX.tone(f / 2, i * 0.16, 0.34, 'sine', 0.12); }); [1047, 1319, 1568].forEach(function (f) { SX.tone(f, m.length * 0.16, 0.9, 'triangle', 0.22); }); SX.noise(0, 0.4, 0.12); }
  G.showPodium = function (act, rank, total) {
    var d = document.createElement('div'); d.className = 'podium';
    var top = rank.slice(0, 3), order = [2, 1, 3];
    d.innerHTML = '<span class="ap-btns" style="position:absolute;right:14px;top:14px"><button class="btn small" id="pdt"><img class="t-face" src="teacher-face.jpg" alt=""> Teacher</button><button class="btn small" id="pdx">✕ Close</button></span><div style="font-size:52px">🏆</div><h2>' + E(act.title) + '</h2><p style="opacity:.85;margin:0">' + rank.length + ' player' + (rank.length === 1 ? '' : 's') + ' · ' + total + ' questions</p>' +
      '<div class="pod-row">' + order.map(function (pos) { var r = top[pos - 1]; if (!r) { return '<div class="pod" style="visibility:hidden"></div>'; } return '<div class="pod p' + pos + '" data-pos="' + pos + '">' + (pos === 1 ? '<span class="crown">👑</span>' : '') + '<div class="nm">' + E(r.nm) + '</div><div class="pt">' + r.pts + ' pts · ' + r.ok + '/' + r.n + '</div><div class="blk">' + pos + '</div></div>'; }).join('') + '</div>' +
      '<div class="board" id="brd" style="opacity:0;transition:opacity .8s">' + rank.slice(3, 10).map(function (r, i) { return '<div><b>' + (i + 4) + '</b><span>' + E(r.nm) + '</span><span>' + r.pts + '</span></div>'; }).join('') + '</div>';
    document.body.appendChild(d);
    $('#pdx', d).onclick = function () { d.remove(); };
    $('#pdt', d).onclick = function () { d.remove(); if (G.live && G.live.toTeacher && G.live.toTeacher()) { return; } if (location.hash !== '#teacher') { location.hash = '#teacher'; } };
    var seq = [3, 2, 1]; seq.forEach(function (pos, i) { setTimeout(function () { var el = $('.pod[data-pos="' + pos + '"]', d); if (el) { el.classList.add('show'); } if (pos !== 1) { SX.right(); } if (pos === 1) { confetti(); fanfare(); } }, 600 + i * 1700); });
    setTimeout(function () { SX.drum(1.3); }, 2700);
    setTimeout(function () { var b = $('#brd', d); if (b) { b.style.opacity = 1; } }, 600 + 3 * 1700);
    if (!top.length) { d.insertAdjacentHTML('beforeend', '<p>No scores yet.</p>'); }
  };
})(window);
