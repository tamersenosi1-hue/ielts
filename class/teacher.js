/* Teacher area: class activities, full-exam codes, imported results, settings */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  G.pages = G.pages || {};
  var unlocked = false, tab = 'act';

  function results() { return G.store.get('results', []); }
  function saveResults(a) { G.store.set('results', a); }
  function marks() { return G.store.get('marks', {}); }

  G.pages.teacher = function (app) {
    var pin = G.store.get('pinh', '');
    if (!pin) {
      app.innerHTML = '<div class="wrap narrow" style="padding:34px 0"><div class="panel"><h3><img class="t-face" src="teacher-face.jpg" alt=""> Teacher area</h3><p>Create a PIN to protect this area on <b>this device</b>. Students cannot open it without the PIN.</p><div class="row"><label>New PIN (4+ digits)</label><input id="np" type="password" inputmode="numeric" autocomplete="off"></div><button class="btn primary" id="setp">Save PIN and enter</button><div class="notice warn" style="margin-top:14px">The PIN is a classroom lock only. Your data (sessions, imported results) is stored in this browser, so use the same device and the Backup tab to keep it safe.</div></div></div>';
      $('#setp').onclick = function () { var v = $('#np').value.trim(); if (v.length < 4) { U.toast('Use at least 4 digits'); return; } G.store.set('pinh', G.hash(v, 7)); unlocked = true; G.pages.teacher(app); };
      return;
    }
    if (!unlocked) {
      app.innerHTML = '<div class="wrap narrow" style="padding:34px 0"><div class="panel"><h3><img class="t-face" src="teacher-face.jpg" alt=""> Teacher area</h3><div class="row"><label>PIN</label><input id="ep" type="password" inputmode="numeric" autocomplete="off"></div><button class="btn primary" id="gop">Enter</button> <button class="btn ghost small" id="rst">Forgot PIN?</button></div></div>';
      var go = function () { if (G.hash($('#ep').value.trim(), 7) === pin) { unlocked = true; G.pages.teacher(app); } else { U.toast('Wrong PIN'); } };
      $('#gop').onclick = go; $('#ep').addEventListener('keydown', function (e) { if (e.key === 'Enter') { go(); } });
      $('#rst').onclick = function () { U.confirm('Reset teacher area?', 'This deletes the PIN, saved sessions, imported results, marks, and the student pass list and key on this device. Passes already given out keep working.', 'Erase and reset', function () { ['pinh', 'sessions', 'results', 'marks', 'asessions', 'actres', 'passes'].forEach(function (k) { localStorage.removeItem('ieltsc.' + k); }); G.passes.dropKey(); localStorage.removeItem('ieltsc.pinh'); unlocked = false; G.pages.teacher(app); }, true); };
      return;
    }
    var tabs = [['act', '🎮 Class activity'], ['exam', '📝 Full exam'], ['scores', '📊 Student scores'], ['passes', '🔑 Student passes'], ['settings', 'Settings & backup']];
    app.innerHTML = '<div class="page-head"><div class="wrap"><span class="eyebrow">Teacher</span><h1>Class dashboard</h1><p>Create a timed code or QR for your class, collect result codes, and follow every student\'s progress.</p></div></div><div class="wrap"><div class="tabs" id="ttabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="tbody"></div></div>';
    $$('#ttabs button').forEach(function (b) { b.onclick = function () { tab = b.getAttribute('data-t'); G.pages.teacher(app); }; });
    var body = $('#tbody');
    ({ passes: G.passes.tab, scores: tScores, act: tAct, exam: tExam, settings: tSettings })[tab](body);
  };

  /* ---------- class activities ---------- */
  function importAct(codes) {
    var all = G.store.get('actres', []), ids = {}, add = 0, dup = 0, bad = 0, tam = 0;
    all.forEach(function (r) { ids[G.resultId(r)] = 1; });
    codes.forEach(function (c) { var r = G.unpackResult(c); if (!r || r.sk !== 'ac') { bad++; return; } var id = G.resultId(r); if (ids[id]) { dup++; return; } ids[id] = 1; if (r.tampered) { tam++; return; } all.push(r); add++; });
    G.store.set('actres', all); return { add: add, dup: dup, bad: bad, tam: tam };
  }
  // read every code in a pasted chat: activity scores and full-exam results each go to their own list
  function importAll(text) {
    var ac = [], fx = [];
    G.extractCodes(text).forEach(function (c) { var r = G.unpackResult(c); if (r && r.sk === 'fx') { fx.push(r); } else { ac.push(c); } });
    var o = importAct(ac), all = results(), ids = {}; o.exam = 0;
    all.forEach(function (r) { ids[G.resultId(r)] = 1; });
    fx.forEach(function (r) { if (r.tampered) { o.tam++; return; } r = cleanExam(r); var id = G.resultId(r); if (ids[id]) { o.dup++; return; } ids[id] = 1; all.push(r); o.exam++; });
    saveResults(all); return o;
  }
  // result codes come from students: keep only the fields we show, in the types we expect
  function cleanExam(r) {
    function num(x) { return x == null || isNaN(+x) ? null : +x; }
    function pap(x) { return x ? { s: num(x.s) || 0, n: num(x.n) || 0, b: String(x.b || '').replace(/[^01]/g, '').slice(0, 60), bd: num(x.bd) } : undefined; }
    var o = { v: 1, sk: 'fx', ex: num(r.ex) || 0, nm: String(r.nm || 'Student').slice(0, 60), id: '', cl: '', cd: String(r.cd || '').slice(0, 12), sn: 0, t0: num(r.t0) || 0, t1: num(r.t1) || 0, u: num(r.u) || 0 };
    if (r.ls) { o.ls = pap(r.ls); } if (r.rd) { o.rd = pap(r.rd); }
    if (r.wr) { o.wr = { bd: num(r.wr.bd), b1: num(r.wr.b1), b2: num(r.wr.b2) }; o.w1 = String(r.w1 || ''); o.w2 = String(r.w2 || ''); }
    return o;
  }
  function importMsg(r) {
    var n = r.add + r.exam;
    return '<div class="notice ' + (n ? 'ok' : 'warn') + '">' + (n || r.dup || r.bad || r.tam ? r.add + ' activity score(s) and ' + r.exam + ' exam result(s) imported' + (r.dup ? ', ' + r.dup + ' already imported' : '') + (r.bad ? ', ' + r.bad + ' could not be read (was the code cut?)' : '') + (r.tam ? ', ' + r.tam + ' edited codes rejected' : '') + '.' : 'No result codes found in that text.') + '</div>';
  }
  function tAct(b) {
    var now = G.omanNowParts(), mm = Math.ceil((+now.t.slice(3) + 1) / 5) * 5, hh = +now.t.slice(0, 2); if (mm >= 60) { mm -= 60; hh = (hh + 1) % 24; }
    b.innerHTML = '<div class="panel"><h3>🎮 Run a class activity</h3><p class="muted" style="margin-top:0">Choose a quiz game. Students scan the QR code on the board, play on their phones, and send you their result code. After the time is up, show the podium.</p>' +
      '<div class="row"><label>Activity</label><select id="aa">' + G.ACT_CATS.map(function (gc) { var cat = gc[1]; return '<optgroup label="' + G.ACT_GROUPS[gc[0]] + ' · ' + cat + '">' + G.ACTS.filter(function (a) { return a.cat === cat && a.group === gc[0]; }).map(function (a) { return '<option value="' + a.n + '">' + a.icon + ' ' + E(a.title) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div>' +
      '<div class="notice" style="margin:0 0 12px;border-left:5px solid #ffc400"><b>📡 Live game (like Kahoot):</b> you run the quiz on the board question by question, students answer on their phones with a PIN, and you see the answers and a live leaderboard. <div style="margin-top:8px"><label style="font-weight:600">Time for each question <select id="alt" style="margin:0 8px 0 4px;padding:6px 10px;border-radius:8px"><option value="0">Automatic (set by the quiz)</option><option value="10">10 seconds</option><option value="15">15 seconds</option><option value="20">20 seconds</option><option value="30">30 seconds</option><option value="45">45 seconds</option><option value="60">60 seconds</option><option value="90">90 seconds</option></select></label><button class="btn gold" id="alive">▶ Start a live game now</button></div></div>' +
      '<div class="row"><label>Start</label><select id="ast"><option value="now">Start now – open immediately (no waiting)</option><option value="later">Schedule for a later time</option></select></div>' +
      '<div class="row" id="alater" hidden><label>Opens (Oman time)</label><span style="display:flex;gap:8px"><input type="date" id="adt" value="' + now.d + '"><input type="time" id="atm" step="300" value="' + G.pad(hh) + ':' + G.pad(mm) + '"></span></div>' +
      '<div class="row"><label>Open for (minutes)</label><input type="number" id="adu" min="5" max="60" step="5" value="10"></div>' +
      '<div class="row"><label>Time for each question</label><select id="aqt"><option value="0">Automatic (set by the quiz)</option><option value="1">15 seconds</option><option value="2">30 seconds</option><option value="3">60 seconds</option></select></div>' +
      '<div class="row"><label>Class / group</label><input id="alb" placeholder="optional"></div><button class="btn primary" id="amk">Create activity code &amp; QR</button><div id="aerr"></div></div><div id="amade"></div>' +
      '<div class="panel"><h3>Collect scores</h3><p class="muted" style="margin-top:0">Paste the result codes your students sent (the whole chat is fine).</p><textarea class="field" id="apaste" rows="3" placeholder="Paste here…"></textarea><div style="margin-top:8px"><button class="btn primary" id="aimp">Import scores</button></div><div id="aimsg"></div></div><div id="alist"></div>';
    $('#alive').onclick = function () { G.live.host(+$('#aa').value, { T: +$('#alt').value }); };
    $('#ast').onchange = function () { $('#alater').hidden = this.value === 'now'; };
    $('#amk').onclick = function () {
      var now0 = $('#ast').value === 'now', startMs = now0 ? Date.now() : G.omanMs($('#adt').value, $('#atm').value), dur = Math.round(+$('#adu').value / 5) * 5, n = +$('#aa').value;
      var tq = +$('#aqt').value, code = G.makeActCode(n, startMs, dur, tq);
      if (code && now0) { var c0 = G.parseCode(code); dur = Math.min(60, Math.ceil(((Date.now() - c0.startMs) + dur * 60000) / 300000) * 5); code = G.makeActCode(n, startMs, dur, tq); }
      if (!code || isNaN(startMs)) { $('#aerr').innerHTML = '<div class="notice bad">Please choose a valid date, time and 5–60 minutes.</div>'; return; }
      var ss = G.store.get('asessions', []); if (!ss.some(function (x) { return x.code === code; })) { ss.unshift({ code: code, label: $('#alb').value.trim(), made: Date.now() }); G.store.set('asessions', ss.slice(0, 60)); }
      showAct(code, $('#amade')); drawList();
    };
    $('#aimp').onclick = function () { $('#aimsg').innerHTML = importMsg(importAll($('#apaste').value)); $('#apaste').value = ''; drawList(); };
    function drawList() {
      var ss = G.store.get('asessions', []), el = $('#alist'), rs = G.store.get('actres', []);
      if (!ss.length) { el.innerHTML = ''; return; }
      el.innerHTML = '<h3 style="margin:20px 0 10px">Your activities</h3><div class="tw"><table class="t"><thead><tr><th>Code</th><th>Activity</th><th>When (Oman)</th><th>Status</th><th>Players</th><th></th></tr></thead><tbody>' + ss.map(function (s) {
        var c = G.parseCode(s.code); if (!c || !c.act) { return ''; } var n = G.leaderboard(rs.filter(function (r) { return r.cd === s.code; })).length, now = Date.now(), a = G.act(c.act);
        var st = now < c.startMs ? '<span class="chip gold">Upcoming</span>' : now <= c.endMs ? '<span class="chip ok">Open now</span>' : '<span class="chip">Finished</span>';
        return '<tr><td><b>' + s.code + '</b></td><td>' + a.icon + ' ' + E(a.title) + (s.label ? '<br><span class="muted">' + E(s.label) + '</span>' : '') + '</td><td>' + G.fmtDT(c.startMs) + ' → ' + G.fmtTime(c.endMs) + '</td><td>' + st + '</td><td>' + n + '</td><td><button class="btn small" data-o="' + s.code + '">Open</button> <button class="btn small primary" data-p="' + s.code + '">🏆 Podium</button></td></tr>';
      }).join('') + '</tbody></table></div>';
      $$('[data-o]', el).forEach(function (x) { x.onclick = function () { showAct(x.getAttribute('data-o'), $('#amade')); $('#amade').scrollIntoView({ behavior: 'smooth' }); }; });
      $$('[data-p]', el).forEach(function (x) { x.onclick = function () { podium(x.getAttribute('data-p')); }; });
    }
    drawList();
  }
  function podium(code) {
    var c = G.parseCode(code), a = G.act(c.act), rank = G.leaderboard(G.store.get('actres', []).filter(function (r) { return r.cd === code; }));
    if (!rank.length) { U.toast('No scores imported yet for this activity'); return; }
    G.showPodium(a, rank, a.qs.length);
  }
  function showAct(code, el) {
    var c = G.parseCode(code), a = G.act(c.act), url = U.siteUrl(), link = url + '#s-' + c.code;
    el.innerHTML = '<div class="panel" style="border:2px solid #c8102e"><span class="eyebrow">Activity ready</span><h3>' + a.icon + ' ' + E(a.title) + '</h3><div class="codebox">' + c.code + '</div><div class="code-grid"><div style="width:200px;max-width:100%">' + G.qrSvg(link, 6) + '</div><div><p style="margin:0 0 6px"><b>Opens:</b> ' + G.fmtDT(c.startMs) + '<br><b>Closes:</b> ' + G.fmtTime(c.endMs) + ' · ' + c.durMin + ' minutes<br><b>Time per question:</b> ' + (c.tsec ? c.tsec + ' seconds' : 'automatic') + '</p><div class="sess-status"><span class="chip" id="sst"></span><span class="big-timer" id="stm"></span></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" id="bproj">📽 Show on board</button><button class="btn" id="bcode">Copy code</button><button class="btn gold" id="bpod">🏆 Show podium</button></div></div></div>' +
      (U.isLocal() ? '<div class="notice warn" style="margin-top:14px"><b>One-time step:</b> open <b>Settings &amp; backup → Site address</b> and paste the public link of this website, so the QR code opens on students\' phones.</div>' : '') + '</div>';
    $('#bcode').onclick = function () { U.copy(c.code, 'Code copied'); }; $('#bproj').onclick = function () { projector(c, link); }; $('#bpod').onclick = function () { podium(c.code); };
    U.every(function () { var s = $('#sst'); if (!s) { return; } var n = Date.now(), t = $('#stm'); if (n < c.startMs) { s.textContent = 'Opens in'; t.textContent = U.dur(c.startMs - n); } else if (n <= c.endMs) { s.textContent = 'Playing · closes in'; s.className = 'chip ok'; t.textContent = U.dur(c.endMs - n); } else { s.textContent = 'Finished – import scores, then show the podium'; t.textContent = ''; } }, 1000);
  }

  /* ---------- full exams: a code and QR that open one practice test for the class ---------- */
  function band(x) { return x && x.bd != null ? String(x.bd) : '—'; }
  function tExam(b) {
    var now = G.omanNowParts(), mm = Math.ceil((+now.t.slice(3) + 1) / 5) * 5, hh = +now.t.slice(0, 2); if (mm >= 60) { mm -= 60; hh = (hh + 1) % 24; }
    var nums = []; for (var i = 1; i <= G.EXAM_COUNT; i++) { nums.push(i); }
    b.innerHTML = '<div class="panel"><h3>📝 Run a full exam in class</h3><p class="muted" style="margin-top:0">Choose a practice test. Students scan the QR code on the board, sign in with their student pass if they are not signed in yet, and take the exam on their own device. At the end each student sends you a result code.</p>' +
      '<div class="row"><label>Exam</label><select id="ex">' + nums.map(function (n) { return '<option value="' + n + '">Practice Test ' + n + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><label>Papers</label><select id="pp">' + G.PAPERS.map(function (p) { return '<option value="' + p.k + '">' + E(p.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><label>How they take it</label><select id="pm"><option value="0">Exam conditions – timed, the recording plays once</option><option value="1">Practice – students can pause and replay</option></select></div>' +
      '<div class="row"><label>Start</label><select id="tst"><option value="now">Start now – open immediately (no waiting)</option><option value="later">Schedule for a later time</option></select></div>' +
      '<div class="row" id="tlater" hidden><label>Opens (Oman time)</label><span style="display:flex;gap:8px"><input type="date" id="dt" value="' + now.d + '"><input type="time" id="tm" step="300" value="' + G.pad(hh) + ':' + G.pad(mm) + '"></span></div>' +
      '<div class="row"><label>Open for (minutes)</label><input type="number" id="du" min="5" max="300" step="5" value="' + G.PAPERS[0].min + '"></div>' +
      '<div class="row"><label>After the exam</label><select id="sa"><option value="1">Students see the correct answers</option><option value="0">Hide the correct answers</option></select></div>' +
      '<div class="row"><label>Class / group</label><input id="lb" placeholder="optional"></div><button class="btn primary" id="mk">Create exam code &amp; QR</button><div id="mkerr"></div></div><div id="made"></div>' +
      '<div class="panel"><h3>Collect results</h3><p class="muted" style="margin-top:0">Paste the result codes your students sent (the whole chat is fine).</p><textarea class="field" id="paste" rows="3" placeholder="Paste here…"></textarea><div style="margin-top:8px"><button class="btn primary" id="imp">Import results</button></div><div id="impmsg"></div></div><div id="slist"></div><div id="rlist"></div>';
    $('#pp').onchange = function () { var k = this.value; $('#du').value = G.PAPERS.filter(function (p) { return p.k === k; })[0].min; };
    $('#tst').onchange = function () { $('#tlater').hidden = this.value === 'now'; };
    $('#mk').onclick = function () {
      var isNow = $('#tst').value === 'now', startMs = isNow ? Date.now() : G.omanMs($('#dt').value, $('#tm').value), dur = Math.round(+$('#du').value / 5) * 5;
      var o = { exam: +$('#ex').value, papers: $('#pp').value, practice: $('#pm').value === '1', showAns: $('#sa').value === '1', startMs: startMs, durMin: dur };
      var code = dur >= 5 && dur <= 300 && !isNaN(startMs) ? G.makeExamCode(o) : null;
      // codes start on a 5-minute mark, so add the minutes already gone
      if (code && isNow) { o.durMin = Math.ceil(((Date.now() - G.parseCode(code).startMs) + dur * 60000) / 300000) * 5; code = G.makeExamCode(o); }
      if (!code) { $('#mkerr').innerHTML = '<div class="notice bad">Please choose a valid date, time and 5–300 minutes.</div>'; return; }
      $('#mkerr').innerHTML = '';
      var ss = G.store.get('sessions', []); if (!ss.some(function (s) { return s.code === code; })) { ss.unshift({ code: code, label: $('#lb').value.trim(), made: Date.now() }); G.store.set('sessions', ss.slice(0, 80)); }
      showExam(code, $('#made')); draw();
    };
    $('#imp').onclick = function () { $('#impmsg').innerHTML = importMsg(importAll($('#paste').value)); $('#paste').value = ''; draw(); };
    function draw() {
      var ss = G.store.get('sessions', []), rs = results().filter(function (r) { return r.sk === 'fx'; }), el = $('#slist');
      el.innerHTML = !ss.length ? '' : '<h3 style="margin:20px 0 10px">Your class exams</h3><div class="tw"><table class="t"><thead><tr><th>Code</th><th>Exam</th><th>When (Oman)</th><th>Status</th><th>Results</th><th></th></tr></thead><tbody>' + ss.map(function (s) {
        var c = G.parseCode(s.code); if (!c || !c.exam) { return ''; } var n = Date.now(), k = rs.filter(function (r) { return r.cd === s.code; }).length;
        var st = n < c.startMs ? '<span class="chip gold">Upcoming</span>' : n <= c.endMs ? '<span class="chip ok">Open now</span>' : '<span class="chip">Finished</span>';
        return '<tr><td><b>' + s.code + '</b></td><td>Practice Test ' + c.exam + '<br><span class="muted">' + E(c.name) + (s.label ? ' · ' + E(s.label) : '') + '</span></td><td>' + G.fmtDT(c.startMs) + ' → ' + G.fmtTime(c.endMs) + '</td><td>' + st + '</td><td>' + k + '</td><td><button class="btn small" data-o="' + s.code + '">Open</button></td></tr>';
      }).join('') + '</tbody></table></div>';
      $$('[data-o]', el).forEach(function (x) { x.onclick = function () { showExam(x.getAttribute('data-o'), $('#made')); $('#made').scrollIntoView({ behavior: 'smooth' }); }; });
      var rl = $('#rlist'); if (!rs.length) { rl.innerHTML = ''; return; }
      rs.sort(function (a, b2) { return b2.t1 - a.t1; });
      rl.innerHTML = '<h3 style="margin:20px 0 10px">Exam results</h3><div class="tw"><table class="t"><thead><tr><th>Student</th><th>Exam</th><th>Listening</th><th>Reading</th><th>Writing (estimate)</th><th>Finished</th><th></th></tr></thead><tbody>' + rs.map(function (r, j) {
        function sc(x) { return x ? '<b>' + x.s + '/' + x.n + '</b><br><span class="muted">band ' + band(x) + '</span>' : '—'; }
        return '<tr><td><b>' + E(r.nm) + '</b></td><td>Test ' + (+r.ex) + '<br><span class="muted">' + E(r.cd) + '</span></td><td>' + sc(r.ls) + '</td><td>' + sc(r.rd) + '</td><td>' + (r.wr ? '<b>band ' + band(r.wr) + '</b>' : '—') + '</td><td>' + G.fmtDT(r.t1) + '</td><td><button class="btn small" data-r="' + j + '">Details</button></td></tr>';
      }).join('') + '</tbody></table></div><button class="btn small" id="fcsv" style="margin-top:10px">Export CSV</button>';
      $$('[data-r]', rl).forEach(function (x) { x.onclick = function () { detail(rs[+x.getAttribute('data-r')], draw); }; });
      $('#fcsv').onclick = function () {
        var rows = [['Student', 'Exam', 'Code', 'Listening', 'Listening band', 'Reading', 'Reading band', 'Writing band (estimate)', 'Finished']].concat(rs.map(function (r) { return [r.nm, 'Test ' + r.ex, r.cd, r.ls ? r.ls.s + ' of ' + r.ls.n : '', r.ls ? band(r.ls) : '', r.rd ? r.rd.s + ' of ' + r.rd.n : '', r.rd ? band(r.rd) : '', r.wr ? band(r.wr) : '', G.fmtDT(r.t1)]; }));
        var csv = rows.map(function (r) { return r.map(function (x) { x = String(x); if (/^[=+\-@]/.test(x)) { x = "'" + x; } return '"' + x.replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'ielts-class-exam-results.csv'; a.click();
      };
    }
    draw();
  }
  function detail(r, redraw) {
    function qs(title, x) { return x ? '<h4 style="margin:14px 0 6px">' + title + ' · ' + x.s + '/' + x.n + ' · band ' + band(x) + '</h4><div style="display:flex;flex-wrap:wrap;gap:5px">' + String(x.b).split('').map(function (c, i) { return '<span class="mk ' + (c === '1' ? 'ok' : 'bad') + '">' + (i + 1) + (c === '1' ? ' ✓' : ' ✗') + '</span>'; }).join('') + '</div>' : ''; }
    function wt(n, t, bd) { return t == null ? '' : '<h4 style="margin:16px 0 4px">Writing Task ' + n + ' · ' + U.wc(t) + ' words · estimated band ' + (bd == null ? '—' : E(bd)) + '</h4><div class="notice" style="white-space:pre-wrap;max-height:240px;overflow:auto">' + E(t || '(no answer)') + '</div>'; }
    var m = U.modal('<h3>' + E(r.nm) + ' · Practice Test ' + (+r.ex) + '</h3><p class="muted">' + E(r.cd) + ' · ' + G.fmtDT(r.t1) + ' · ' + Math.round(r.u / 60) + ' min</p>' + qs('Listening', r.ls) + qs('Reading', r.rd) + (r.wr ? wt(1, r.w1, r.wr.b1) + wt(2, r.w2, r.wr.b2) : '') + '<div class="acts"><button class="btn danger" id="del">Delete</button><button class="btn" data-close>Close</button></div>', { wide: true });
    $('#del', m.el).onclick = function () { m.close(); U.confirm('Delete this result?', 'This removes the result of ' + E(r.nm) + ' from this device.', 'Delete', function () { var id = G.resultId(r); saveResults(results().filter(function (x) { return G.resultId(x) !== id; })); redraw(); }, true); };
  }
  function showExam(code, el) {
    var c = G.parseCode(code), link = U.mainUrl() + '#x/' + c.code;
    var inv = 'IELTS class exam: Practice Test ' + c.exam + ' (' + c.name + ')\nCode: ' + c.code + '\nOpens: ' + G.fmtDT(c.startMs) + ' (Oman time)\nCloses: ' + G.fmtTime(c.endMs) + '\nLink: ' + link;
    el.innerHTML = '<div class="panel" style="border:2px solid #c8102e"><span class="eyebrow">Exam ready</span><h3>📝 Practice Test ' + c.exam + ' · ' + E(c.name) + '</h3><div class="codebox">' + c.code + '</div><div class="code-grid"><div style="width:200px;max-width:100%">' + G.qrSvg(link, 6) + '</div><div><p style="margin:0 0 6px"><b>Opens:</b> ' + G.fmtDT(c.startMs) + '<br><b>Closes:</b> ' + G.fmtTime(c.endMs) + ' · ' + c.durMin + ' minutes<br><b>Mode:</b> ' + (c.practice ? 'practice' : 'exam conditions') + ' · correct answers ' + (c.showAns ? 'shown at the end' : 'hidden') + '</p><div class="sess-status"><span class="chip" id="xst"></span><span class="big-timer" id="xtm"></span></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" id="xproj">📽 Show on board</button><button class="btn" id="xcode">Copy code</button><button class="btn" id="xinv">Copy invitation</button></div></div></div></div>';
    $('#xproj').onclick = function () { projector(c, link); }; $('#xcode').onclick = function () { U.copy(c.code, 'Code copied'); }; $('#xinv').onclick = function () { U.copy(inv, 'Invitation copied'); };
    U.every(function () { var s = $('#xst'); if (!s) { return; } var n = Date.now(), t = $('#xtm'); if (n < c.startMs) { s.textContent = 'Opens in'; t.textContent = U.dur(c.startMs - n); } else if (n <= c.endMs) { s.textContent = 'Open · closes in'; s.className = 'chip ok'; t.textContent = U.dur(c.endMs - n); } else { s.textContent = 'Finished – import the results'; t.textContent = ''; } }, 1000);
  }
  function projector(c, link) {
    var d = document.createElement('div'); d.className = 'proj';
    d.innerHTML = '<span class="ap-btns x"><button class="btn small" id="pteach"><img class="t-face" src="teacher-face.jpg" alt=""> Teacher</button><button class="btn small" id="px">✕ Close</button></span><div class="card"><img class="l" src="english-with-dr-tamer.svg" alt=""><p style="margin:10px 0 0;font-size:20px"><b>' + (c.act ? G.act(c.act).icon + ' ' + E(G.act(c.act).title) : '📝 Practice Test ' + c.exam) + '</b><br>' + (c.act ? 'Class activity' : E(c.name)) + '</p>' + '<p class="muted" style="margin:6px 0">Scan the QR code, or open the site and enter the code</p><div class="qr">' + G.qrSvg(link, 8) + '</div><div class="code">' + c.code + '</div><p style="margin:6px 0 2px">' + E(U.siteUrl().replace(/^https?:\/\//, '').slice(0, 70)) + '</p><p style="margin:0">Opens ' + G.fmtTime(c.startMs) + ' · closes ' + G.fmtTime(c.endMs) + '</p><div class="big-timer" id="pt"></div></div>';
    document.body.appendChild(d);
    var id = setInterval(function () { var n = Date.now(), t = $('#pt'); if (!t) { return; } t.textContent = n < c.startMs ? 'Opens in ' + U.dur(c.startMs - n) : n <= c.endMs ? 'Time left ' + U.dur(c.endMs - n) : 'Test closed'; }, 500);
    function close() { clearInterval(id); d.remove(); document.removeEventListener('keydown', k); } function k(e) { if (e.key === 'Escape') { close(); } }
    document.addEventListener('keydown', k); $('#px', d).onclick = close; $('#pteach', d).onclick = close;
  }

  /* ---------- student scores from class activities ---------- */
  function tScores(b) {
    var rs = G.store.get('actres', []), by = {};
    rs.forEach(function (r) { var k = G.norm(r.nm); if (!by[k]) { by[k] = { nm: r.nm, n: 0, ok: 0, q: 0, pts: 0, last: 0, acts: {} }; } var s = by[k]; s.n++; s.ok += r.ok; s.q += r.n; s.pts += r.pts; s.last = Math.max(s.last, r.t1 || 0); var a = G.act(r.ex); if (a) { var g = G.ACT_GROUPS[a.group] || ''; s.acts[g] = s.acts[g] || { ok: 0, q: 0 }; s.acts[g].ok += r.ok; s.acts[g].q += r.n; } });
    var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.ok / Math.max(1, b.q) - a.ok / Math.max(1, a.q); });
    if (!list.length) { b.innerHTML = '<div class="panel"><h3>📊 Student scores</h3><p class="muted">No results yet. Run a class activity, then paste your students\' result codes under <b>Collect scores</b> in the Class activity tab.</p></div>'; return; }
    var groups = Object.keys(G.ACT_GROUPS).map(function (k) { return G.ACT_GROUPS[k]; });
    function pc(o) { return o && o.q ? Math.round(100 * o.ok / o.q) + '%' : '—'; }
    b.innerHTML = '<div class="panel"><h3>📊 Student scores</h3><p class="muted" style="margin-top:0">Every class activity result you imported, per student. Accuracy shows the share of correct answers; use it to see which skill each student needs to practise.</p><div class="tw"><table class="t"><thead><tr><th>Student</th><th>Activities</th><th>Accuracy</th>' + groups.map(function (g) { return '<th>' + E(g) + '</th>'; }).join('') + '<th>Points</th><th>Last played</th></tr></thead><tbody>' +
      list.map(function (s) { return '<tr><td><b>' + E(s.nm) + '</b></td><td>' + s.n + '</td><td><b>' + pc(s) + '</b></td>' + groups.map(function (g) { return '<td>' + pc(s.acts[g]) + '</td>'; }).join('') + '<td>' + s.pts + '</td><td>' + (s.last ? G.fmtDT(s.last) : '') + '</td></tr>'; }).join('') + '</tbody></table></div><button class="btn small" id="scsv" style="margin-top:10px">Export CSV</button></div>';
    $('#scsv').onclick = function () { var rows = [['Student', 'Activities', 'Accuracy'].concat(groups).concat(['Points'])].concat(list.map(function (s) { return [s.nm, s.n, pc(s)].concat(groups.map(function (g) { return pc(s.acts[g]); })).concat([s.pts]); })); var csv = rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'ielts-class-scores.csv'; a.click(); };
  }

  function tSettings(b) {
    b.innerHTML = '<div class="panel"><h3>Site address</h3><p class="muted" style="margin-top:0">The public web address of this site. It is put inside the QR code so students\' phones can open it.</p><input class="field" id="site" placeholder="https://…" value="' + E(G.store.get('site', '')) + '"><div style="margin-top:8px"><button class="btn primary" id="ss">Save</button> <span class="muted">Currently using: ' + E(U.siteUrl()) + '</span></div></div>' +
      '<div class="panel"><h3>Backup</h3><p class="muted" style="margin-top:0">Data lives in this browser. Copy a backup now and then, and paste it into a new browser to restore.</p><button class="btn" id="bk">Create backup</button> <button class="btn" id="rs">Restore from backup</button></div>' +
      '<div class="panel"><h3>Change PIN</h3><div class="row"><label>New PIN</label><input id="np2" type="password" inputmode="numeric"></div><button class="btn" id="cpn">Change PIN</button> <button class="btn ghost" id="lk">Lock now</button></div>';
    $('#ss').onclick = function () { var v = $('#site').value.trim(); if (v && !/^https:\/\//i.test(v)) { U.toast('The address must start with https://'); return; } G.store.set('site', v); U.toast('Saved'); tSettings(b); };
    $('#bk').onclick = function () { var js = JSON.stringify({ sessions: G.store.get('sessions', []), results: results(), actres: G.store.get('actres', []), asessions: G.store.get('asessions', []), marks: marks(), passes: G.store.get('passes', []), site: G.store.get('site', '') }); var m = U.modal('<h3>Backup</h3><textarea class="codeout" style="min-height:160px">' + E(js) + '</textarea><div class="acts"><button class="btn" data-close>Close</button><button class="btn primary" id="cb">Copy</button></div>', { wide: true }); $('#cb', m.el).onclick = function () { U.copy(js, 'Backup copied'); }; };
    $('#rs').onclick = function () { var m = U.modal('<h3>Restore</h3><p>Paste a backup. Existing results are kept and merged.</p><textarea class="codeout" id="rt" style="min-height:140px"></textarea><div class="acts"><button class="btn" data-close>Cancel</button><button class="btn primary" id="rok">Restore</button></div>', { wide: true }); $('#rok', m.el).onclick = function () { try { var o = JSON.parse($('#rt', m.el).value), ids = {}, cur = results(); cur.forEach(function (r) { ids[G.resultId(r)] = 1; }); (o.results || []).forEach(function (r) { if (!ids[G.resultId(r)]) { cur.push(r); } }); saveResults(cur); G.store.set('actres', (G.store.get('actres', [])).concat((o.actres || []).filter(function (r) { var id = G.resultId(r); return !G.store.get('actres', []).some(function (x) { return G.resultId(x) === id; }); }))); if (o.asessions && !G.store.get('asessions', []).length) { G.store.set('asessions', o.asessions); } var ss = G.store.get('sessions', []); (o.sessions || []).forEach(function (s) { if (!ss.some(function (x) { return x.code === s.code; })) { ss.push(s); } }); G.store.set('sessions', ss); var mm = marks(); Object.keys(o.marks || {}).forEach(function (k) { if (!mm[k]) { mm[k] = o.marks[k]; } }); G.store.set('marks', mm); G.passes.merge(o.passes); if (o.site && !G.store.get('site', '')) { G.store.set('site', o.site); } m.close(); U.toast('Restored'); tSettings(b); } catch (e) { U.toast('That is not a valid backup'); } }; };
    $('#cpn').onclick = function () { var v = $('#np2').value.trim(); if (v.length < 4) { U.toast('Use at least 4 digits'); return; } G.store.set('pinh', G.hash(v, 7)); U.toast('PIN changed'); };
    $('#lk').onclick = function () { unlocked = false; G.pages.teacher($('#app')); };
  }
})(window);
