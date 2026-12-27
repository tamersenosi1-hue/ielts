/* IELTS Class Room: router, home, class join */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  var app = $('#app');
  function who() { return G.store.get('who', { nm: '', id: '', cl: '' }); }

  function route() {
    U.clearTicks();
    var h = (location.hash || '#home').slice(1).toLowerCase(), m, page = h || 'home';
    window.scrollTo(0, 0);
    if ((m = /^s-([a-z0-9]{4})-?([a-z0-9]{4})$/.exec(h))) { page = 'join'; pageJoin(m[1] + '-' + m[2]); }
    else if ((m = /^live-(\d{5})$/.exec(h))) { page = 'join'; pageHome(); if (G.live && G.live.join) { G.live.join(m[1]); } }
    else if (h === 'join') { pageJoin(''); }
    else if (h === 'act') { G.pages.act(app); }
    else if (h === 'actresult') { G.pages.actresult(app); page = 'act'; }
    else if (h === 'teacher') { G.pages.teacher(app); }
    else { page = 'home'; pageHome(); }
    $$('.nav a, .head-cta a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + page); });
  }
  G.route = route; w.addEventListener('hashchange', route);

  function joinSubmit(v) { v = v.replace(/[^a-z0-9]/gi, ''); if (/^\d{5}$/.test(v)) { location.hash = 'live-' + v; return; } if (v.length === 8) { location.hash = 's-' + v.match(/.{4}/g).join('-'); } else { U.toast('Type the 5-digit game PIN or the 8-character activity code'); } }

  function pageHome() {
    var n = G.ACTS.length, q = G.ACTS.reduce(function (s, a) { return s + a.qs.length; }, 0);
    app.innerHTML =
      '<section class="hero"><div class="wrap hero-grid"><div><span class="eyebrow">IELTS Class Room · ' + n + ' activities · ' + q + ' questions</span><h1>Learn IELTS <em>together</em>.</h1><p>Fast, Kahoot-style games for every IELTS skill: Listening with real recordings, Reading strategies, Task 1 and Task 2 language, Speaking, and Band 7+ vocabulary and grammar.</p>' +
      '<form class="join-box" id="jf"><input id="jc" maxlength="10" placeholder="PIN or CODE" autocomplete="off" aria-label="Game PIN or activity code"><button class="btn gold" type="submit">Join</button></form><div class="join-note">Your teacher shows a 5-digit game PIN, an 8-character code or a QR code on the board.</div></div>' +
      '<div class="tutor"><img class="pic" src="tamer.jpg" alt="Dr. Tamer"><div><b>Tamer Mohamed Elsenousy</b><span>English with Dr. Tamer</span><span>IELTS lecturer · CELTA · TEFL · MA (Keele)</span></div></div></div></section>' +
      '<div class="wrap"><div class="tiles">' + Object.keys(G.ACT_GROUPS).map(function (k) { var c = G.ACTS.filter(function (a) { return a.group === k; }).length; return '<a class="tile-big ac" href="#act" data-g="' + k + '"><div class="ico">' + G.ACT_GROUPS[k].split(' ')[0] + '</div><div><h2>' + G.ACT_GROUPS[k].replace(/^\S+\s/, '') + '</h2><p>' + c + ' activit' + (c === 1 ? 'y' : 'ies') + '</p></div><span class="go">›</span></a>'; }).join('') + '</div>' +
      '<div class="sec"><h2 class="t">How it works in class</h2><div class="steps">' +
      '<div class="step"><div class="n">1</div><h3>Teacher starts a game</h3><p>A live game with a PIN, or a timed activity with a code and QR.</p></div>' +
      '<div class="step"><div class="n">2</div><h3>Students join on their phones</h3><p>Scan the QR or type the PIN. Faster correct answers earn more points.</p></div>' +
      '<div class="step"><div class="n">3</div><h3>Podium and scores</h3><p>See the leaderboard live, and collect result codes to track every student\'s skills.</p></div></div></div>' +
      '<div class="sec" style="text-align:center"><a class="btn primary" href="../">← Back to the IELTS Practice Room (full tests)</a></div></div>';
    $('#jf').onsubmit = function (e) { e.preventDefault(); joinSubmit($('#jc').value); };
    $$('[data-g]', app).forEach(function (a) { a.onclick = function () { G.actGroup = a.getAttribute('data-g'); }; });
  }

  function pageJoin(code) {
    var c = code ? G.parseCode(code) : null;
    if (c && c.act && G.act(c.act)) { pageJoinAct(c); return; }
    if (code && !c && w.PassCode.parse(code)) { location.replace('../#login=' + w.PassCode.parse(code).code); return; } // a student pass typed in the class box
    if (c && c.exam) { location.replace('../#x/' + c.code); return; }
    app.innerHTML = '<div class="wrap narrow" style="padding:36px 0"><div class="panel"><h3>Join a class activity or exam</h3>' + (code ? '<div class="notice bad">That code is not valid. Check it and try again.</div>' : '<p>Enter the 5-digit game PIN or the 8-character code your teacher gave you, or scan the QR code on the board.</p>') +
      '<form class="join-box" id="jf2" style="max-width:none"><input id="jc2" maxlength="10" placeholder="PIN or CODE" autocomplete="off"><button class="btn gold" type="submit">Join</button></form></div></div>';
    $('#jf2').onsubmit = function (e) { e.preventDefault(); joinSubmit($('#jc2').value); };
  }

  function pageJoinAct(c) {
    var a = G.act(c.act), u = who();
    app.innerHTML = '<div class="wrap narrow" style="padding:30px 0"><div class="panel" style="border:2px solid #c8102e"><span class="eyebrow">Class activity · ' + c.code + '</span><h3 style="font-family:var(--display);font-size:28px;margin:4px 0">' + a.icon + ' ' + E(a.title) + '</h3><p style="margin:0 0 10px">' + E(a.blurb) + ' ' + a.qs.length + ' questions' + (c.tsec ? ' · ' + c.tsec + ' seconds each' : '') + '.</p>' +
      '<div class="notice"><b>Opens:</b> ' + G.fmtDT(c.startMs) + ' &nbsp; <b>Closes:</b> ' + G.fmtTime(c.endMs) + '<div class="sess-status" style="margin-top:6px"><span class="chip" id="jst"></span><span class="big-timer" id="jtm"></span></div></div>' +
      '<div class="row"><label>Your name *</label><input id="jn" value="' + E(u.nm) + '" maxlength="30" autocomplete="name" placeholder="The name shown on the podium"></div><button class="btn primary" id="jgo" disabled>Start</button><p class="muted" style="font-size:13px;margin-bottom:0">Faster correct answers earn more points. When you finish, send your code to your teacher.</p></div></div>';
    function upd() { var n = Date.now(), st = $('#jst'), tm = $('#jtm'), go = $('#jgo'); if (!st) { return; } var s = n < c.startMs ? 'before' : n <= c.endMs - 30000 ? 'open' : 'closed';
      if (s === 'before') { st.textContent = 'Opens in'; st.className = 'chip gold'; tm.textContent = U.dur(c.startMs - n); } else if (s === 'open') { st.textContent = 'Open now · time left'; st.className = 'chip ok'; tm.textContent = U.dur(c.endMs - n); } else { st.textContent = 'Closed'; st.className = 'chip bad'; tm.textContent = ''; }
      go.disabled = !(s === 'open' && $('#jn').value.trim().length > 0); }
    U.every(upd, 1000); $('#jn').addEventListener('input', upd);
    $('#jgo').onclick = function () { var nm = $('#jn').value.trim(); G.store.set('who', { nm: nm, id: u.id, cl: u.cl }); G.startActivity({ act: c.act, mode: 'class', session: c, who: { nm: nm }, endAt: c.endMs }); };
  }


  route();
})(window);
