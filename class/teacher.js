/* GE3 teacher area: create class sessions, import results, follow progress */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  G.pages = G.pages || {};
  var unlocked = false, tab = 'act', filt = { cd: '', cl: '', ex: '' };

  function results() { return G.store.get('results', []); }
  function saveResults(a) { G.store.set('results', a); }
  function rosterOf(cd) { var x = G.store.get('sessions', []).filter(function (q) { return q.code === cd; })[0]; return x && x.roster; }
  function res() {
    var cnt = {};
    var all = results().map(function (r) { var o = Object.assign({}, r), ro; o.rid = G.resultId(r); ro = r.sn && r.cd && rosterOf(r.cd); if (ro && ro[r.sn - 1]) { o.nm = ro[r.sn - 1].nm; o.id = ro[r.sn - 1].id || r.id; } if (r.sn) { var k = r.cd + '#' + r.sn + '#' + r.sk; cnt[k] = (cnt[k] || 0) + 1; o._k = k; } return o; });
    all.forEach(function (o) { if (o._k && cnt[o._k] > 1) { o.multi = cnt[o._k]; } });
    return all;
  }
  function marks() { return G.store.get('marks', {}); }
  function skillName(s) { return s === 'rw' ? 'Reading & Writing' : 'Listening & Speaking'; }

  G.pages.teacher = function (app) {
    var pin = G.store.get('pinh', '');
    if (!pin) {
      app.innerHTML = '<div class="wrap narrow" style="padding:34px 0"><div class="panel"><h3>👩‍🏫 Teacher area</h3><p>Create a PIN to protect this area on <b>this device</b>. Students cannot open it without the PIN.</p><div class="row"><label>New PIN (4+ digits)</label><input id="np" type="password" inputmode="numeric" autocomplete="off"></div><button class="btn primary" id="setp">Save PIN and enter</button><div class="notice warn" style="margin-top:14px">The PIN is a classroom lock only. Your data (sessions, imported results) is stored in this browser, so use the same device and the Backup tab to keep it safe.</div></div></div>';
      $('#setp').onclick = function () { var v = $('#np').value.trim(); if (v.length < 4) { U.toast('Use at least 4 digits'); return; } G.store.set('pinh', G.hash(v, 7)); unlocked = true; G.pages.teacher(app); };
      return;
    }
    if (!unlocked) {
      app.innerHTML = '<div class="wrap narrow" style="padding:34px 0"><div class="panel"><h3>👩‍🏫 Teacher area</h3><div class="row"><label>PIN</label><input id="ep" type="password" inputmode="numeric" autocomplete="off"></div><button class="btn primary" id="gop">Enter</button> <button class="btn ghost small" id="rst">Forgot PIN?</button></div></div>';
      var go = function () { if (G.hash($('#ep').value.trim(), 7) === pin) { unlocked = true; G.pages.teacher(app); } else { U.toast('Wrong PIN'); } };
      $('#gop').onclick = go; $('#ep').addEventListener('keydown', function (e) { if (e.key === 'Enter') { go(); } });
      $('#rst').onclick = function () { U.confirm('Reset teacher area?', 'This deletes the PIN, saved sessions, imported results and marks on this device.', 'Erase and reset', function () { ['pinh', 'sessions', 'results', 'marks', 'asessions', 'actres'].forEach(function (k) { G.store.set(k, null); }); localStorage.removeItem('ieltsc.pinh'); unlocked = false; G.pages.teacher(app); }, true); };
      return;
    }
    var tabs = [['act', '🎮 Class activity'], ['scores', '📊 Student scores'], ['settings', 'Settings & backup']];
    app.innerHTML = '<div class="page-head"><div class="wrap"><span class="eyebrow">Teacher</span><h1>Class dashboard</h1><p>Create a timed code or QR for your class, collect result codes, and follow every student\'s progress.</p></div></div><div class="wrap"><div class="tabs" id="ttabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="tbody"></div></div>';
    $$('#ttabs button').forEach(function (b) { b.onclick = function () { tab = b.getAttribute('data-t'); G.pages.teacher(app); }; });
    var body = $('#tbody');
    ({ scores: tScores, act: tAct, create: tCreate, results: tResults, students: tStudents, items: tItems, settings: tSettings })[tab](body);
  };

  /* ---------- class activities ---------- */
  function importAct(codes) {
    var all = G.store.get('actres', []), ids = {}, add = 0, dup = 0, bad = 0, tam = 0;
    all.forEach(function (r) { ids[G.resultId(r)] = 1; });
    codes.forEach(function (c) { var r = G.unpackResult(c); if (!r || r.sk !== 'ac') { bad++; return; } var id = G.resultId(r); if (ids[id]) { dup++; return; } ids[id] = 1; if (r.tampered) { tam++; return; } all.push(r); add++; });
    G.store.set('actres', all); return { add: add, dup: dup, bad: bad, tam: tam };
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
    $('#aimp').onclick = function () { var r = importAct(G.extractCodes($('#apaste').value)); $('#aimsg').innerHTML = '<div class="notice ' + (r.add ? 'ok' : 'warn') + '">' + r.add + ' score(s) imported' + (r.dup ? ', ' + r.dup + ' already imported' : '') + (r.bad ? ', ' + r.bad + ' not activity codes' : '') + (r.tam ? ', ' + r.tam + ' edited codes rejected' : '') + '.</div>'; $('#apaste').value = ''; drawList(); };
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
    el.innerHTML = '<div class="panel" style="border:2px solid #c8102e"><span class="eyebrow">Activity ready</span><h3>' + a.icon + ' ' + E(a.title) + '</h3><div class="codebox">' + c.code + '</div><div style="display:grid;grid-template-columns:200px 1fr;gap:20px;align-items:center"><div style="width:200px;max-width:100%">' + G.qrSvg(link, 6) + '</div><div><p style="margin:0 0 6px"><b>Opens:</b> ' + G.fmtDT(c.startMs) + '<br><b>Closes:</b> ' + G.fmtTime(c.endMs) + ' · ' + c.durMin + ' minutes<br><b>Time per question:</b> ' + (c.tsec ? c.tsec + ' seconds' : 'automatic') + '</p><div class="sess-status"><span class="chip" id="sst"></span><span class="big-timer" id="stm"></span></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" id="bproj">📽 Show on board</button><button class="btn" id="bcode">Copy code</button><button class="btn gold" id="bpod">🏆 Show podium</button></div></div></div>' +
      (U.isLocal() ? '<div class="notice warn" style="margin-top:14px"><b>One-time step:</b> open <b>Settings &amp; backup → Site address</b> and paste the public link of this website, so the QR code opens on students\' phones.</div>' : '') + '</div>';
    $('#bcode').onclick = function () { U.copy(c.code, 'Code copied'); }; $('#bproj').onclick = function () { projector(c, link); }; $('#bpod').onclick = function () { podium(c.code); };
    U.every(function () { var s = $('#sst'); if (!s) { return; } var n = Date.now(), t = $('#stm'); if (n < c.startMs) { s.textContent = 'Opens in'; t.textContent = U.dur(c.startMs - n); } else if (n <= c.endMs) { s.textContent = 'Playing · closes in'; s.className = 'chip ok'; t.textContent = U.dur(c.endMs - n); } else { s.textContent = 'Finished – import scores, then show the podium'; t.textContent = ''; } }, 1000);
  }

  /* ---------- create session ---------- */
  function tCreate(b) {
    var now = G.omanNowParts(), mm = Math.ceil((+now.t.slice(3) + 1) / 5) * 5, hh = +now.t.slice(0, 2); if (mm >= 60) { mm -= 60; hh = (hh + 1) % 24; }
    var def = G.pad(hh) + ':' + G.pad(mm);
    b.innerHTML = '<div class="panel"><h3>New class test</h3><div class="row"><label>Skill</label><select id="sk"><option value="rw">Reading &amp; Writing</option><option value="ls">Listening &amp; Speaking</option></select></div>' +
      '<div class="row"><label>Exam</label><select id="ex">' + G.EXAMS.map(function (e) { return '<option value="' + e.n + '">Exam ' + e.n + ' – ' + E(e.title) + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><label>Sections</label><select id="pt"></select></div>' +
      '<div class="row"><label>Start</label><select id="tst"><option value="now">Start now – open immediately (no waiting)</option><option value="later">Schedule for a later time</option></select></div>' +
      '<div class="row" id="tlater" hidden><label>Opens (Oman time)</label><span style="display:flex;gap:8px"><input type="date" id="dt" value="' + now.d + '"><input type="time" id="tm" step="300" value="' + def + '"></span></div>' +
      '<div class="row"><label>Duration (minutes)</label><input type="number" id="du" min="5" max="300" step="5" value="60"></div>' +
      '<div class="row"><label>Class / group (optional)</label><input id="lb" placeholder="e.g. IELTS – Group A"></div>' +
      '<div class="row"><label>Who can join</label><select id="ac"><option value="0">One code for the whole class</option><option value="1">A personal code for each student</option></select></div><div class="row" id="rrow" hidden><label>Student list</label><textarea id="ro" class="field" rows="6" placeholder="One student per line: name, student ID (ID is optional)&#10;Fatma Al Balushi, 2023001&#10;Salim Al Mashani, 2023002"></textarea></div>' +
      '<div class="row"><label>After the test</label><select id="sa"><option value="1">Students can see correct answers</option><option value="0">Hide correct answers from students</option></select></div>' +
      '<button class="btn primary" id="mk">Generate code &amp; QR</button><div id="mkerr"></div></div><div id="made"></div><h3 style="margin:24px 0 10px">Your class tests</h3><div id="slist"></div>';
    function fillParts() { var s = $('#sk').value; $('#pt').innerHTML = '<option value="3">' + (s === 'rw' ? 'Reading + Writing' : 'Listening + Speaking') + '</option><option value="1">' + (s === 'rw' ? 'Reading only' : 'Listening only') + '</option><option value="2">' + (s === 'rw' ? 'Writing only' : 'Speaking only') + '</option>'; }
    fillParts(); $('#sk').onchange = fillParts; $('#ac').onchange = function () { $('#rrow').hidden = this.value !== '1'; }; $('#tst').onchange = function () { $('#tlater').hidden = this.value === 'now'; };
    $('#mk').onclick = function () {
      var nowT = $('#tst').value === 'now', startMs = nowT ? Date.now() : G.omanMs($('#dt').value, $('#tm').value), dur = Math.round(+$('#du').value / 5) * 5;
      var ind = $('#ac').value === '1', roster = ind ? $('#ro').value.split(/\r?\n/).map(function (l) { var p = l.split(/[,\t;]/); return { nm: (p[0] || '').trim(), id: (p[1] || '').trim() }; }).filter(function (x) { return x.nm; }).slice(0, 1000) : null;
      if (ind && !roster.length) { $('#mkerr').innerHTML = '<div class="notice bad">Paste your student list first (one name per line).</div>'; return; }
      var mo = { skill: $('#sk').value, exam: +$('#ex').value, parts: +$('#pt').value, startMs: startMs, durMin: dur, showAns: $('#sa').value === '1', ind: ind };
      var code = G.makeCode(mo);
      if (code && nowT) { var c1 = G.parseCode(code); mo.durMin = Math.min(315, Math.ceil(((Date.now() - c1.startMs) + dur * 60000) / 300000) * 5); code = G.makeCode(mo); dur = mo.durMin; }
      if (!code || isNaN(startMs)) { $('#mkerr').innerHTML = '<div class="notice bad">Please choose a valid date (2026–2028), time and a duration of 5–300 minutes.</div>'; return; }
      var ss = G.store.get('sessions', []); if (!ss.some(function (s) { return s.code === code; })) { ss.unshift({ code: code, label: $('#lb').value.trim(), made: Date.now(), roster: roster }); G.store.set('sessions', ss.slice(0, 80)); }
      showSession(code, $('#made'), true); renderList();
    };
    function renderList() {
      var ss = G.store.get('sessions', []), el = $('#slist'); if (!ss.length) { el.innerHTML = '<p class="muted">No class tests yet.</p>'; return; }
      var rs = results();
      el.innerHTML = '<div class="tw"><table class="t"><thead><tr><th>Code</th><th>Test</th><th>When (Oman)</th><th>Status</th><th>Results</th><th></th></tr></thead><tbody>' + ss.map(function (s) {
        var c = G.parseCode(s.code); if (!c) { return ''; } var n = rs.filter(function (r) { return r.cd === s.code; }).length, now = Date.now();
        var st = now < c.startMs ? '<span class="chip gold">Upcoming</span>' : now <= c.endMs ? '<span class="chip ok">Open now</span>' : '<span class="chip">Closed</span>';
        return '<tr><td><b>' + s.code + '</b></td><td>Exam ' + c.exam + ' · ' + G.partNames(c.skill, c.parts) + (c.ind ? ' <span class="chip gold">personal codes</span>' : '') + (s.label ? '<br><span class="muted">' + E(s.label) + '</span>' : '') + '</td><td>' + G.fmtDT(c.startMs) + ' → ' + G.fmtTime(c.endMs) + '</td><td>' + st + '</td><td>' + n + '</td><td><button class="btn small" data-show="' + s.code + '">Open</button> <button class="btn small ghost" data-res="' + s.code + '">Results</button></td></tr>';
      }).join('') + '</tbody></table></div>';
      $$('[data-show]', el).forEach(function (x) { x.onclick = function () { showSession(x.getAttribute('data-show'), $('#made'), false); $('#made').scrollIntoView({ behavior: 'smooth' }); }; });
      $$('[data-res]', el).forEach(function (x) { x.onclick = function () { filt = { cd: x.getAttribute('data-res'), cl: '', ex: '' }; tab = 'results'; G.pages.teacher($('#app')); }; });
    }
    renderList();
  }

  function inviteText(c, url) {
    return 'GE3 class test – Exam ' + c.exam + ' (' + G.partNames(c.skill, c.parts) + ')\nCode: ' + c.code + '\nOpens: ' + G.fmtDT(c.startMs) + ' (Oman time)\nCloses: ' + G.fmtTime(c.endMs) + ' (' + c.durMin + ' minutes)\nLink: ' + url + '#s-' + c.code.replace('-', '-');
  }
  function showSession(code, el, fresh) {
    var c = G.parseCode(code), url = U.siteUrl(), link = url + '#s-' + c.code;
    el.innerHTML = '<div class="panel" style="border:2px solid var(--brand)"><span class="eyebrow">' + (fresh ? 'Your class test is ready' : 'Class test') + '</span><h3>Exam ' + c.exam + ' · ' + E(G.exam(c.exam).title) + ' · ' + G.partNames(c.skill, c.parts) + '</h3><div class="codebox">' + c.code + '</div>' +
      '<div style="display:grid;grid-template-columns:200px 1fr;gap:20px;align-items:center"><div id="qrb" style="width:200px;max-width:100%">' + (c.ind ? '<div class="notice">Each student has a <b>personal code</b>. See the list below.</div>' : G.qrSvg(link, 6)) + '</div><div><p style="margin:0 0 6px"><b>Opens:</b> ' + G.fmtDT(c.startMs) + ' (Oman time)<br><b>Closes:</b> ' + G.fmtTime(c.endMs) + ' · ' + c.durMin + ' minutes<br><b>Answers after test:</b> ' + (c.showAns ? 'shown' : 'hidden') + '</p><div class="sess-status"><span class="chip" id="sst"></span><span class="big-timer" id="stm"></span></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" id="bproj">📽 Projector view</button>' + (c.ind ? '' : '<button class="btn" id="bcode">Copy code</button><button class="btn" id="binv">Copy invitation</button>') + '</div></div></div>' +
      (U.isLocal() ? '<div class="notice warn" style="margin-top:14px"><b>One-time step:</b> the QR code currently points to <b>' + E(url) + '</b>. Open <b>Settings &amp; backup → Site address</b>, paste the public link of this website, then generate the code again so students\' phones open the right page.</div>' : '') + '</div>';
    if (!c.ind) { $('#bcode').onclick = function () { U.copy(c.code, 'Code copied'); }; $('#binv').onclick = function () { U.copy(inviteText(c, url), 'Invitation copied'); }; }
    var ro = rosterOf(code);
    if (c.ind && ro) { el.insertAdjacentHTML('beforeend', rosterPanel(c, ro, url)); wireRoster(c, ro, url, el); }
    $('#bproj').onclick = function () { projector(c, link); };
    U.every(function () { var s = $('#sst'); if (!s) { return; } var n = Date.now(), t = $('#stm'); if (n < c.startMs) { s.textContent = 'Opens in'; t.textContent = U.dur(c.startMs - n); } else if (n <= c.endMs) { s.textContent = 'Open · closes in'; s.className = 'chip ok'; t.textContent = U.dur(c.endMs - n); } else { s.textContent = 'Closed'; t.textContent = ''; } }, 1000);
  }
  function rosterPanel(c, ro, url) {
    return '<div class="panel"><h3>Personal codes · ' + ro.length + ' students</h3><p class="muted" style="margin-top:0">Give each student only their own code. If two devices submit the same code you will see a warning on the Results tab.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn small primary" id="rall">Copy name + code list</button><button class="btn small" id="rqr">QR cards</button></div><div class="tw"><table class="t"><thead><tr><th>#</th><th>Student</th><th>ID</th><th>Personal code</th><th></th></tr></thead><tbody>' + ro.map(function (x, i) { var fc = G.seatCode(c.code, i + 1); return '<tr><td>' + (i + 1) + '</td><td><b>' + E(x.nm) + '</b></td><td>' + E(x.id) + '</td><td style="font-family:ui-monospace,Consolas,monospace;font-weight:700;letter-spacing:.08em">' + fc + '</td><td><button class="btn small" data-cp="' + (i + 1) + '">Copy</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  function wireRoster(c, ro, url, el) {
    $('#rall', el).onclick = function () { U.copy(ro.map(function (x, i) { return x.nm + '\t' + G.seatCode(c.code, i + 1); }).join('\n'), 'List copied (paste into Excel or a message)'); };
    $$('[data-cp]', el).forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-cp'); U.copy('GE3 class test – Exam ' + c.exam + ' (' + G.partNames(c.skill, c.parts) + ')\nHello ' + ro[i - 1].nm + ', your personal code: ' + G.seatCode(c.code, i) + '\nOpens: ' + G.fmtDT(c.startMs) + ' (Oman time), closes ' + G.fmtTime(c.endMs) + '\nLink: ' + url + '#s-' + G.seatCode(c.code, i), 'Message copied'); }; });
    $('#rqr', el).onclick = function () { U.modal('<h3>QR cards</h3><p class="muted">Each card opens the test with that student\'s code. Show on screen or screenshot to send privately.</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px">' + ro.map(function (x, i) { var fc = G.seatCode(c.code, i + 1); return '<div style="border:1px solid var(--line);border-radius:10px;padding:8px;text-align:center"><b>' + E(x.nm) + '</b>' + G.qrSvg(url + '#s-' + fc, 4) + '<div style="font-family:ui-monospace,Consolas,monospace;font-weight:700">' + fc + '</div></div>'; }).join('') + '</div><div class="acts"><button class="btn" data-close>Close</button></div>', { wide: true }); };
  }
  function projector(c, link) {
    var d = document.createElement('div'); d.className = 'proj';
    d.innerHTML = '<button class="btn x" id="px">✕ Close</button><div class="card"><img class="l" src="english-with-dr-tamer.svg" alt=""><p style="margin:10px 0 0;font-size:20px"><b>' + (c.act ? G.act(c.act).icon + ' ' + E(G.act(c.act).title) : 'Exam ' + c.exam + ' · ' + E(G.exam(c.exam).title)) + '</b><br>' + (c.act ? 'Class activity' : G.partNames(c.skill, c.parts)) + '</p>' + (c.ind ? '<p class="muted" style="margin:14px 0">Open the site and enter <b>your personal code</b></p><div class="code" style="font-size:clamp(28px,5vw,56px)">XXXX-XXXX-XXXX</div>' : '<p class="muted" style="margin:6px 0">Scan the QR code, or open the site and enter the code</p><div class="qr">' + G.qrSvg(link, 8) + '</div><div class="code">' + c.code + '</div>') + '<p style="margin:6px 0 2px">' + E(U.siteUrl().replace(/^https?:\/\//, '').slice(0, 70)) + '</p><p style="margin:0">Opens ' + G.fmtTime(c.startMs) + ' · closes ' + G.fmtTime(c.endMs) + '</p><div class="big-timer" id="pt"></div></div>';
    document.body.appendChild(d);
    var id = setInterval(function () { var n = Date.now(), t = $('#pt'); if (!t) { return; } t.textContent = n < c.startMs ? 'Opens in ' + U.dur(c.startMs - n) : n <= c.endMs ? 'Time left ' + U.dur(c.endMs - n) : 'Test closed'; }, 500);
    function close() { clearInterval(id); d.remove(); document.removeEventListener('keydown', k); } function k(e) { if (e.key === 'Escape') { close(); } }
    document.addEventListener('keydown', k); $('#px').onclick = close;
  }

  /* ---------- results ---------- */
  function tResults(b) {
    var rs = results(), mk = marks();
    b.innerHTML = '<div class="panel"><h3>Import student result codes</h3><p class="muted" style="margin-top:0">Paste the messages from your class WhatsApp/Teams chat. Every <b>CLASS-…</b> code in the text is read automatically.</p><textarea class="field" id="paste" rows="4" placeholder="Paste here…"></textarea><div style="margin-top:8px"><button class="btn primary" id="imp">Import results</button></div><div id="impmsg"></div></div>' +
      '<div class="panel"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>Filter:</b><select id="fcd"><option value="">All class tests</option>' + G.store.get('sessions', []).map(function (s) { return '<option value="' + s.code + '"' + (filt.cd === s.code ? ' selected' : '') + '>' + s.code + (s.label ? ' – ' + E(s.label) : '') + '</option>'; }).join('') + '</select><select id="fex"><option value="">All exams</option>' + G.EXAMS.map(function (e) { return '<option value="' + e.n + '"' + (String(filt.ex) === String(e.n) ? ' selected' : '') + '>Exam ' + e.n + '</option>'; }).join('') + '</select><input id="fcl" class="field" style="max-width:200px" placeholder="Class contains…" value="' + E(filt.cl) + '"><span style="margin-left:auto"><button class="btn small" id="csv">Export CSV</button></span></div></div><div id="rtab"></div>';
    $('#imp').onclick = function () {
      var codes = G.extractCodes($('#paste').value), all = results(), ids = {}, add = 0, dup = 0, bad = 0, tam = 0;
      all.forEach(function (r) { ids[G.resultId(r)] = 1; });
      codes.forEach(function (c) { var r = G.unpackResult(c); if (!r) { bad++; return; } if (r.sk === 'ac') { importAct([c]); return; } var id = G.resultId(r); if (ids[id]) { dup++; return; } ids[id] = 1; if (r.tampered) { tam++; } all.push(r); add++; });
      saveResults(all); $('#impmsg').innerHTML = '<div class="notice ' + (add ? 'ok' : 'warn') + '">' + (codes.length ? add + ' new result(s) imported' + (dup ? ', ' + dup + ' already imported' : '') + (bad ? ', ' + bad + ' unreadable (copy was cut?)' : '') + (tam ? ', <b>' + tam + ' look edited</b>' : '') + '.' : 'No result codes found in that text.') + '</div>'; $('#paste').value = ''; draw();
    };
    function view() { return res().filter(function (r) { return (!filt.cd || r.cd === filt.cd) && (!filt.ex || String(r.ex) === String(filt.ex)) && (!filt.cl || (r.cl || '').toLowerCase().indexOf(filt.cl.toLowerCase()) >= 0); }).sort(function (a, b) { return b.t1 - a.t1; }); }
    function draw() {
      var v = view(), mk = marks(), el = $('#rtab'), ro = filt.cd && rosterOf(filt.cd), miss = '';
      if (ro) { var got = {}; res().forEach(function (r) { if (r.cd === filt.cd && r.sn) { got[r.sn] = 1; } }); var ms = ro.filter(function (x, i) { return !got[i + 1]; }); miss = '<div class="notice ' + (ms.length ? 'warn' : 'ok') + '">' + (ms.length ? '<b>Not submitted yet (' + ms.length + '):</b> ' + ms.map(function (x) { return E(x.nm); }).join(', ') : '<b>All ' + ro.length + ' students have submitted.</b>') + '</div>'; }
      if (!v.length) { el.innerHTML = miss + '<p class="muted">No results yet. Import student codes above.</p>'; return; }
      var avg = Math.round(v.reduce(function (a, r) { return a + (U.recPct(r) || 0); }, 0) / v.length);
      el.innerHTML = miss + '<div class="stat-row"><div class="stat"><div class="lbl">Submissions</div><div class="big">' + v.length + '</div></div><div class="stat"><div class="lbl">Average score</div><div class="big">' + avg + '%</div></div></div><div class="tw"><table class="t"><thead><tr><th>Student</th><th>Class</th><th>Exam</th><th>Score</th><th>%</th><th>Writing / Speaking</th><th>Time</th><th>Submitted</th></tr></thead><tbody>' + v.map(function (r) {
        var p = U.recPct(r), sc = r.rd || r.ls, id = r.rid, m = mk[id];
        return '<tr class="click" data-id="' + id + '"><td><b>' + E(r.nm) + '</b>' + (r.id ? '<br><span class="muted">' + E(r.id) + '</span>' : '') + (r.tampered ? ' <span class="chip bad">edited?</span>' : '') + (r.multi ? ' <span class="chip gold">code used ' + r.multi + '×</span>' : '') + '</td><td>' + E(r.cl) + '</td><td>Exam ' + r.ex + '<br><span class="muted">' + skillName(r.sk) + '</span></td><td>' + (sc ? sc.s + '/' + sc.n : '—') + '</td><td>' + (p == null ? '—' : '<b class="' + G.levelOf(p).cls + '">' + p + '%</b>') + '</td><td>' + (r.w1 != null ? U.wc(r.w1) + ' / ' + U.wc(r.w2) + ' words' + (m && m.m1 != null && m.m1 !== '' ? '<br><span class="chip ok">marked</span>' : '') : r.sp != null ? (r.sp.match(/1/g) || []).length + '/9 answered' : '—') + '</td><td>' + Math.round(r.u / 60) + ' min</td><td>' + G.fmtDT(r.t1) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      $$('tr.click', el).forEach(function (tr) { tr.onclick = function () { detail(tr.getAttribute('data-id'), draw); }; });
    }
    $('#fcd').onchange = function () { filt.cd = this.value; draw(); }; $('#fex').onchange = function () { filt.ex = this.value; draw(); }; $('#fcl').oninput = function () { filt.cl = this.value; draw(); };
    $('#csv').onclick = function () {
      var rows = [['Name', 'ID', 'Class', 'Session', 'Exam', 'Skill', 'Score', 'Max', 'Percent', 'Task1 words', 'Task2 words', 'Speaking answered', 'Mark T1', 'Mark T2', 'Feedback', 'Minutes', 'Submitted']];
      var mk2 = marks(); view().forEach(function (r) { var sc = r.rd || r.ls, m = mk2[r.rid] || {}; rows.push([r.nm, r.id, r.cl, r.cd, r.ex, skillName(r.sk), sc ? sc.s : '', sc ? sc.n : '', U.recPct(r) == null ? '' : U.recPct(r), r.w1 != null ? U.wc(r.w1) : '', r.w2 != null ? U.wc(r.w2) : '', r.sp != null ? (r.sp.match(/1/g) || []).length : '', m.m1 || '', m.m2 || '', m.fb || '', Math.round(r.u / 60), G.fmtDT(r.t1)]); });
      var csv = rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var m = U.modal('<h3>Export CSV</h3><p class="muted">Copy this, paste it into Excel or Google Sheets (Data → Split text to columns), or save as a .csv file.</p><textarea class="codeout" id="csvt" style="min-height:220px">' + E(csv) + '</textarea><div class="acts"><button class="btn" data-close>Close</button><button class="btn primary" id="cpc">Copy</button></div>', { wide: true });
      $('#cpc', m.el).onclick = function () { U.copy(csv, 'Copied'); };
    };
    draw();
  }
  function detail(id, redraw) {
    var r = res().filter(function (x) { return x.rid === id; })[0]; if (!r) { return; }
    var ex = G.exam(r.ex), sc = r.rd || r.ls, mk = marks()[id] || {}, k = r.rd ? 'r' : 'l', h = '<h3>' + E(r.nm) + ' · Exam ' + r.ex + '</h3><p class="muted">' + E(r.id) + ' ' + E(r.cl) + ' · ' + G.fmtDT(r.t1) + ' · ' + Math.round(r.u / 60) + ' min' + (r.cd ? ' · ' + r.cd : '') + '</p>';
    if (r.tampered) { h += '<div class="notice bad">This code does not match its security check – it may have been edited.</div>'; }
    if (sc) {
      h += '<div class="res-top">' + U.ring(U.pct(sc.s, sc.n)) + '<div><b style="font-size:20px">' + sc.s + ' / ' + sc.n + '</b></div></div><h4 style="margin:14px 0 6px">By question type</h4>' + U.typeBars(G.typeStats([r])) + '<h4 style="margin:14px 0 6px">Question by question</h4><div style="display:flex;flex-wrap:wrap;gap:5px">' + G.qlist(ex, k).map(function (q, i) { var ok = sc.b[i] === '1'; return '<span class="mk ' + (ok ? 'ok' : 'bad') + '" title="' + E(G.TYPES[q.type]) + '">' + q.n + (ok ? ' ✓' : ' ✗') + '</span>'; }).join('') + '</div>';
    }
    if (r.w1 != null) {
      h += [1, 2].map(function (t) { var tx = t === 1 ? r.w1 : r.w2; return '<h4 style="margin:16px 0 4px">Writing Task ' + t + ' · ' + U.wc(tx) + ' words</h4><div class="notice" style="white-space:pre-wrap;max-height:240px;overflow:auto">' + E(tx || '(no answer)') + '</div><div class="row" style="margin-bottom:4px"><label>Your mark (0–10)</label><input class="field" type="number" min="0" max="10" step="0.5" id="m' + t + '" value="' + E(mk['m' + t] == null ? '' : mk['m' + t]) + '"></div>'; }).join('') + '<div class="row"><label>Feedback</label><textarea class="field" id="fb" rows="3">' + E(mk.fb || '') + '</textarea></div>';
    }
    if (r.sp != null) { h += '<p><b>Speaking:</b> ' + (r.sp.match(/1/g) || []).length + ' of 9 questions ticked as answered. Recordings stay on the student\'s device.</p>'; }
    h += '<div class="acts"><button class="btn danger" id="del">Delete</button><button class="btn" data-close>Close</button>' + (r.w1 != null ? '<button class="btn primary" id="sv">Save marks</button>' : '') + '</div>';
    var m = U.modal(h, { wide: true });
    var sv = $('#sv', m.el); if (sv) { sv.onclick = function () { var all = marks(); all[id] = { m1: $('#m1', m.el).value, m2: $('#m2', m.el).value, fb: $('#fb', m.el).value }; G.store.set('marks', all); m.close(); redraw(); U.toast('Marks saved'); }; }
    $('#del', m.el).onclick = function () { m.close(); U.confirm('Delete this result?', 'This removes ' + E(r.nm) + '\'s result from the dashboard.', 'Delete', function () { saveResults(results().filter(function (x) { return G.resultId(x) !== id; })); redraw(); }, true); };
  }

  /* ---------- students ---------- */
  function groupStudents() {
    var g = {}; res().forEach(function (r) { var k = G.norm(r.nm) + '|' + G.norm(r.id); (g[k] = g[k] || { nm: r.nm, id: r.id, cl: r.cl, rs: [] }).rs.push(r); });
    return Object.keys(g).map(function (k) { var s = g[k]; s.rs.sort(function (a, b) { return a.t1 - b.t1; }); var ps = s.rs.map(U.recPct).filter(function (x) { return x != null; }); s.avg = ps.length ? Math.round(ps.reduce(function (a, b) { return a + b; }, 0) / ps.length) : null; s.last = s.rs[s.rs.length - 1]; s.trend = ps.length > 1 ? ps[ps.length - 1] - ps[0] : null; return s; }).sort(function (a, b) { return a.nm.localeCompare(b.nm); });
  }
  function tStudents(b) {
    var gs = groupStudents(); if (!gs.length) { b.innerHTML = '<p class="muted">Import results first to see student progress.</p>'; return; }
    b.innerHTML = '<div class="tw"><table class="t"><thead><tr><th>Student</th><th>Class</th><th>Tests</th><th>Average</th><th>Trend</th><th>Last test</th><th></th></tr></thead><tbody>' + gs.map(function (s, i) { return '<tr><td><b>' + E(s.nm) + '</b><br><span class="muted">' + E(s.id) + '</span></td><td>' + E(s.cl) + '</td><td>' + s.rs.length + '</td><td>' + (s.avg == null ? '—' : '<b class="' + G.levelOf(s.avg).cls + '">' + s.avg + '%</b>') + '</td><td>' + (s.trend == null ? '—' : s.trend > 0 ? '<span class="lv3">▲ +' + s.trend + '</span>' : s.trend < 0 ? '<span class="lv1">▼ ' + s.trend + '</span>' : '＝') + '</td><td>' + G.fmtDate(s.last.t1) + '</td><td><button class="btn small" data-i="' + i + '">Progress</button></td></tr>'; }).join('') + '</tbody></table></div>';
    $$('[data-i]', b).forEach(function (x) { x.onclick = function () { var s = gs[+x.getAttribute('data-i')], sc = s.rs.filter(function (r) { return U.recPct(r) != null; }); U.modal('<h3>' + E(s.nm) + ' · progress</h3><p class="muted">' + E(s.id) + ' ' + E(s.cl) + '</p>' + (sc.length ? '<div class="chartbox">' + U.svgChart({ kind: 'line', title: 'Score per test (%)', unit: '%', labels: sc.map(function (r, i) { return (i + 1) + ''; }), series: [{ name: 'Score %', data: sc.map(U.recPct) }], fixedMax: 100 }, 640, 300) + '</div><h4 style="margin:14px 0 6px">Strengths and weak points</h4>' + U.typeBars(G.typeStats(s.rs)) : '<p>No scored tests yet.</p>') + '<div class="acts"><button class="btn" data-close>Close</button></div>', { wide: true }); }; });
  }

  /* ---------- question analysis ---------- */
  function tItems(b) {
    b.innerHTML = '<div class="panel"><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="ax">' + G.EXAMS.map(function (e) { return '<option value="' + e.n + '">Exam ' + e.n + ' – ' + E(e.title) + '</option>'; }).join('') + '</select><select id="ask"><option value="rd">Reading</option><option value="ls">Listening</option></select></div></div><div id="aout"></div>';
    function draw() {
      var n = +$('#ax').value, key = $('#ask').value, rs = res().filter(function (r) { return r.ex === n && r[key]; }), el = $('#aout');
      if (!rs.length) { el.innerHTML = '<p class="muted">No results for this exam and skill yet.</p>'; return; }
      var ql = G.qlist(G.exam(n), key === 'rd' ? 'r' : 'l');
      el.innerHTML = '<p class="muted">' + rs.length + ' student(s). Red = most students got it wrong – re-teach these.</p><div class="tw"><table class="t"><thead><tr><th>#</th><th>Type</th><th>Correct</th><th style="width:40%"></th></tr></thead><tbody>' + ql.map(function (q, i) { var ok = rs.filter(function (r) { return r[key].b[i] === '1'; }).length, p = U.pct(ok, rs.length); return '<tr><td>' + q.n + '</td><td>' + E(G.TYPES[q.type]) + '</td><td>' + ok + '/' + rs.length + ' (' + p + '%)</td><td>' + U.bar(p, p >= 70 ? 'ok' : p < 40 ? 'bad' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><h4 style="margin:16px 0 6px">By question type</h4>' + U.typeBars(G.typeStats(rs));
    }
    $('#ax').onchange = draw; $('#ask').onchange = draw; draw();
  }

  /* ---------- settings / backup ---------- */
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
    $('#bk').onclick = function () { var js = JSON.stringify({ sessions: G.store.get('sessions', []), results: results(), actres: G.store.get('actres', []), asessions: G.store.get('asessions', []), marks: marks(), site: G.store.get('site', '') }); var m = U.modal('<h3>Backup</h3><textarea class="codeout" style="min-height:160px">' + E(js) + '</textarea><div class="acts"><button class="btn" data-close>Close</button><button class="btn primary" id="cb">Copy</button></div>', { wide: true }); $('#cb', m.el).onclick = function () { U.copy(js, 'Backup copied'); }; };
    $('#rs').onclick = function () { var m = U.modal('<h3>Restore</h3><p>Paste a backup. Existing results are kept and merged.</p><textarea class="codeout" id="rt" style="min-height:140px"></textarea><div class="acts"><button class="btn" data-close>Cancel</button><button class="btn primary" id="rok">Restore</button></div>', { wide: true }); $('#rok', m.el).onclick = function () { try { var o = JSON.parse($('#rt', m.el).value), ids = {}, cur = results(); cur.forEach(function (r) { ids[G.resultId(r)] = 1; }); (o.results || []).forEach(function (r) { if (!ids[G.resultId(r)]) { cur.push(r); } }); saveResults(cur); G.store.set('actres', (G.store.get('actres', [])).concat((o.actres || []).filter(function (r) { var id = G.resultId(r); return !G.store.get('actres', []).some(function (x) { return G.resultId(x) === id; }); }))); if (o.asessions && !G.store.get('asessions', []).length) { G.store.set('asessions', o.asessions); } var ss = G.store.get('sessions', []); (o.sessions || []).forEach(function (s) { if (!ss.some(function (x) { return x.code === s.code; })) { ss.push(s); } }); G.store.set('sessions', ss); var mm = marks(); Object.keys(o.marks || {}).forEach(function (k) { if (!mm[k]) { mm[k] = o.marks[k]; } }); G.store.set('marks', mm); if (o.site && !G.store.get('site', '')) { G.store.set('site', o.site); } m.close(); U.toast('Restored'); tSettings(b); } catch (e) { U.toast('That is not a valid backup'); } }; };
    $('#cpn').onclick = function () { var v = $('#np2').value.trim(); if (v.length < 4) { U.toast('Use at least 4 digits'); return; } G.store.set('pinh', G.hash(v, 7)); U.toast('PIN changed'); };
    $('#lk').onclick = function () { unlocked = false; G.pages.teacher($('#app')); };
  }
})(window);
