/* Teacher area > Student passes: personal codes and QR codes that open the IELTS Practice Room for a limited time.
   The code format is in passcode.js, like the study passes on the GE3 site. Longer codes (IELTS-...) given out earlier still work.
   Cancelled passes and changed end dates are saved through the teacher's Google Sheet script (the site's reportUrl), and student
   devices ask it about their own pass. ../revoked.json is the older way; the sheet wins for every pass it knows. */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  var DAY = 86400000;
  var P = G.passes = {}, live = null, liveErr = false; // live = what student devices see now

  try { w.indexedDB.deleteDatabase('ielts-teacher'); } catch (e) {} // the first version kept a signing key here; it is not needed now

  /* ---- make passes: numbers run on from a random start, so two devices rarely give the same code ---- */
  function makeAll(names, from, days) {
    var c = +G.store.get('passnum', 0) || Math.floor(Math.random() * 1023), used = {}, out = [], tries = 0;
    all().forEach(function (r) { used[r.id] = 1; });
    while (out.length < names.length && tries++ < 1023) {
      c = c % 1023 + 1; var q = w.PassCode.parse(w.PassCode.make(from, days, c));
      if (!q) { return null; } if (used[q.id] || G.parseCode(q.code)) { continue; } // never the same as a class activity code
      out.push(q);
    }
    G.store.set('passnum', c); return out.length === names.length ? out : null;
  }

  /* ---- list on this device: [{id, nm, grp, b(atch), from, to, to0 (date inside the code), off, code, p (1 = change not published yet)}] ---- */
  function all() { return G.store.get('passes', []); }
  function save(a) { if (!G.store.set('passes', a)) { U.toast('This browser is full or blocks saving. Make a backup.'); } }
  P.merge = function (list) {
    var a = all(), ids = {}, n = 0; a.forEach(function (r) { ids[r.id] = 1; });
    (Array.isArray(list) ? list : []).forEach(function (r) {
      var id = String(r && r.id || '').toLowerCase(); if (!/^[0-9a-f]{8}$/.test(id) || ids[id] || !(/^IELTS-[0-9A-Z-]{100,160}$/.test(String(r.code)) || w.PassCode.parse(r.code))) { return; }
      var old = r.nm == null, to = +(old ? r.exp : r.to), from = +(old ? r.iat : r.from); if (!(to > from)) { return; }
      ids[id] = 1; n++; a.push({ id: id, nm: String((old ? r.name : r.nm) || 'Student').slice(0, 60), grp: String(old ? 'Earlier codes' : r.grp || '').slice(0, 60), b: old ? 1 : +r.b || 1, from: from, to: to, to0: +(old ? r.exp : r.to0) || to, off: old ? !!r.revoked : !!r.off, p: (old ? r.revoked : r.p) ? 1 : 0, code: String(r.code) });
    });
    save(a); return n;
  };
  function status(r) { var n = Date.now(); return r.off ? 'off' : n > r.to ? 'end' : n < r.from ? 'pre' : 'ok'; }
  function chip(r) { var d = Math.ceil((r.to - Date.now()) / DAY); return { off: '<span class="chip bad">Cancelled</span>', end: '<span class="chip">Ended</span>', pre: '<span class="chip gold">Not started</span>', ok: '<span class="chip ok">Active · ' + d + (d === 1 ? ' day' : ' days') + ' left</span>' }[status(r)]; }
  function link(r) { return U.mainUrl() + '#login=' + r.code; }
  function short(r) { return r.code.length < 12; } // earlier signed codes are too long to show or type
  function invite(r) { return 'Hello ' + r.nm + ',\nThis is your personal pass for the IELTS Practice Room with Dr. Tamer.\nOpen this link to sign in:\n' + link(r) + (short(r) ? '\n\nOr open ' + U.mainUrl() + ' and type your code: ' + r.code : '') + '\n\nValid from ' + G.fmtDate(r.from) + ' until ' + G.fmtDate(r.to) + '. Please do not share it.'; }
  function dstr(ms) { return new Date(ms + G.OFFSET).toISOString().slice(0, 10); }

  /* ---- the published list ---- */
  function cleanLive(j) { return { revoked: (j && Array.isArray(j.revoked) ? j.revoked : []).map(function (x) { return String(x).toLowerCase(); }), until: j && j.until && typeof j.until === 'object' ? j.until : {} }; }

  /* ---- the Google Sheet script: '' = not checked, 'off' = cannot be reached, 'old' = script without passes, 'nokey' = needs the teacher key, 'on' ---- */
  var sheet = '', sheetUrl = '';
  function key() { return String(G.store.get('sheetkey', '') || ''); }
  function findSheet() {
    return sheetUrl ? Promise.resolve(sheetUrl) : fetch('../index.html').then(function (r) { return r.text(); }).then(function (t) {
      var u = JSON.parse(/<script type="application\/json" id="access">([\s\S]*?)<\/script>/.exec(t)[1]).reportUrl || '';
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) { throw new Error('nourl'); } sheetUrl = u; return u;
    });
  }
  function ask(q, body) { // -> parsed answer, or an error whose message is 'net' or 'old'
    return findSheet().then(function (u) {
      var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 20000), o = { cache: 'no-store', signal: c.signal };
      if (body) { o.method = 'POST'; o.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; o.body = JSON.stringify(body); }
      return fetch(u + q, o).then(function (r) { return r.text(); }).then(function (x) { clearTimeout(t); return x; }, function (e) { clearTimeout(t); throw e; });
    }).catch(function () { throw new Error('net'); }).then(function (x) { try { return JSON.parse(x); } catch (e) { throw new Error('old'); } });
  }
  function teacher(k, act, rows) { return ask('', { v: 1, type: 'teacher', key: k, act: act, rows: rows || [] }).then(function (j) { if (!j || j.ok !== true) { throw new Error(j && j.err === 'key' ? 'key' : 'net'); } return j.passes || {}; }); }
  function loadSheet() { // -> the passes saved in the sheet ({} when it is not connected)
    var p = key() ? teacher(key(), 'list').then(function (x) { sheet = 'on'; return x; }) : ask('?a=ping').then(function (j) { sheet = j && j.ok ? 'nokey' : 'old'; return {}; });
    return p.catch(function (e) { sheet = e.message === 'key' ? 'nokey' : e.message === 'old' ? 'old' : 'off'; return null; });
  }
  function overlay(base, ps) { // the sheet's word replaces the file's for each pass it knows
    Object.keys(ps).forEach(function (id) { base.revoked = base.revoked.filter(function (x) { return x !== id; }); delete base.until[id]; if (ps[id][0]) { base.revoked.push(id); } if (ps[id][1]) { base.until[id] = ps[id][1]; } });
    return base;
  }
  function loadLive() {
    var file = fetch('../revoked.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) { throw 0; } return r.json(); });
    return Promise.all([file, loadSheet()]).then(function (a) {
      live = cleanLive(a[0]); if (a[1]) { overlay(live, a[1]); } liveErr = false;
      if (sheet === 'on' || sheet === 'old') { adopt(); } // otherwise the sheet may know changes that we cannot see
    }).catch(function () { live = null; liveErr = true; });
  }
  // save every change made here that is not live yet
  function push() {
    var rows = all().filter(function (r) { return r.p; }).map(function (r) { return [r.id, r.off ? 1 : 0, r.to !== r.to0 ? r.to : 0]; });
    if (!rows.length) { return Promise.resolve(0); }
    return teacher(key(), 'set', rows).then(function (ps) { sheet = 'on'; if (live) { overlay(live, ps); } else { live = overlay({ revoked: [], until: {} }, ps); } adopt(); return rows.length; });
  }
  // the website is the truth for every pass that has no unpublished change here (it may have been changed on another device)
  function adopt() {
    var a = all(), ch = false;
    a.forEach(function (r) {
      var off = live.revoked.indexOf(r.id) >= 0, to = +live.until[r.id] || r.to0;
      if (r.off === off && r.to === to) { if (r.p) { r.p = 0; ch = true; } } else if (!r.p) { r.off = off; r.to = to; ch = true; }
    });
    if (ch) { save(a); }
  }
  // what should be published: the live list plus the changes made here
  P.wanted = function (base) {
    var rv = {}, un = {}; base.revoked.forEach(function (x) { rv[x] = 1; }); Object.keys(base.until).forEach(function (k) { un[k] = base.until[k]; });
    all().forEach(function (r) { if (!r.p) { return; } if (r.off) { rv[r.id] = 1; } else { delete rv[r.id]; } if (r.to !== r.to0) { un[r.id] = r.to; } else { delete un[r.id]; } });
    return { revoked: Object.keys(rv).sort(), until: un };
  };
  function same(a, b) { function k(x) { return JSON.stringify([x.revoked.slice().sort(), Object.keys(x.until).sort().map(function (i) { return [i, +x.until[i]]; })]); } return k(a) === k(b); }

  /* ---- QR card as a picture, to send or keep ---- */
  function picture(r) {
    var q = w.qrcode(0, 'M'); q.addData(link(r)); q.make();
    var n = q.getModuleCount(), s = Math.floor(720 / n), size = n * s, W = 900, H = size + (short(r) ? 400 : 330), y = size + (short(r) ? 284 : 214), x0 = Math.round((W - size) / 2), c = document.createElement('canvas'), x = c.getContext('2d'), i, j;
    c.width = W; c.height = H; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#0a3a9c'; x.fillRect(0, 0, W, 96); x.fillStyle = '#ffc400'; x.fillRect(0, 96, W, 8);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 40px Arial'; x.fillText('IELTS with Dr. Tamer', W / 2, 62);
    x.fillStyle = '#000'; for (i = 0; i < n; i++) { for (j = 0; j < n; j++) { if (q.isDark(i, j)) { x.fillRect(x0 + j * s, 144 + i * s, s, s); } } }
    x.font = '700 42px Arial'; if (short(r)) { x.fillStyle = '#0a3a9c'; x.font = '700 60px Consolas, monospace'; x.fillText(r.code, W / 2, size + 214); x.fillStyle = '#000'; x.font = '700 42px Arial'; } x.fillText(r.nm, W / 2, y, W - 60); x.fillStyle = '#444'; x.font = '28px Arial'; x.fillText('Scan to sign in · valid until ' + G.fmtDate(r.to), W / 2, y + 46); x.fillText('Personal pass. Please do not share it.', W / 2, y + 86);
    var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'IELTS pass - ' + r.nm.replace(/[\\\/:*?"<>|]/g, '') + '.png'; a.click();
  }
  function printCards(rows) {
    var d = document.createElement('div'); d.id = 'passprint';
    d.innerHTML = rows.map(function (r) { return '<div class="pcard"><div class="q">' + G.qrSvg(link(r), 4) + '</div><div><small>IELTS with Dr. Tamer</small><b>' + E(r.nm) + '</b>' + (short(r) ? '<b class="pc">' + r.code + '</b>' : '') + '<span>Scan with your phone camera to sign in' + (short(r) ? ', or open the site and type the code' : '') + '</span><span>Valid ' + G.fmtDate(r.from) + ' to ' + G.fmtDate(r.to) + '</span><span>Personal pass. Please do not share it.</span></div></div>'; }).join('');
    document.body.appendChild(d); document.body.classList.add('print-passes');
    var done = function () { d.remove(); document.body.classList.remove('print-passes'); w.removeEventListener('afterprint', done); };
    w.addEventListener('afterprint', done); w.print();
  }

  /* ---- the tab ---- */
  P.tab = function (b) {
    b.innerHTML = '<div id="psync"></div><div id="pform"></div><div id="pout"></div><div id="plist"></div><div id="psite"></div><div id="pconn"></div><div id="ptools"></div>';
    var open = null;
    form(); site(); tools();
    loadLive().then(function () { if ($('#plist')) { if (open) { show(open); } list(); conn(); if (sheet === 'on' && pending()) { send(); } else { sync(); } } }); list();

    function form() {
      $('#pform').innerHTML = '<div class="panel"><h3>🔑 Create student passes</h3><p class="muted" style="margin-top:0">Each student gets a personal code and a QR code. They scan the QR, or type the code on the sign-in page, and can use the IELTS Practice Room until the last day. Then it stops by itself.</p>' +
        '<div class="row"><label for="pgl">Class / group</label><input id="pgl" maxlength="60" placeholder="optional, e.g. IELTS Group B"></div>' +
        '<div class="row"><label for="pgs">First day</label><input type="date" id="pgs" value="' + G.omanNowParts().d + '"></div>' +
        '<div class="row"><label for="pgd">Valid for (days)</label><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="number" id="pgd" min="1" max="365" value="30" style="width:110px">' + [[3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '1 month'], [90, '3 months']].map(function (x) { return '<button type="button" class="btn small" data-d="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</span></div>' +
        '<div class="row"><label for="pgn">Student names</label><textarea id="pgn" rows="6" placeholder="One student per line&#10;Fatma Al Balushi&#10;Salim Al Mashani"></textarea></div><button class="btn primary" id="pgmk">Create student passes</button><div id="pgerr"></div></div>';
      $$('#pform [data-d]').forEach(function (x) { x.onclick = function () { $('#pgd').value = x.getAttribute('data-d'); }; });
      $('#pgmk').onclick = function () {
        var names = $('#pgn').value.split(/\r?\n/).map(function (l) { return l.replace(/[,;\t].*$/, '').trim().slice(0, 60); }).filter(Boolean), days = Math.round(+$('#pgd').value), ds = $('#pgs').value, er = $('#pgerr');
        function bad(t) { er.innerHTML = '<div class="notice bad">' + t + '</div>'; }
        if (!names.length) { bad('Type your student names first, one per line.'); return; }
        if (names.length > 300) { bad('Please create at most 300 passes at a time.'); return; }
        if (!ds || !(days >= 1 && days <= 365)) { bad('Choose the first day and 1 to 365 days.'); return; }
        var from = G.omanMs(ds, '00:00'), to = from + days * DAY - 1000, bt = Date.now(), grp = $('#pgl').value.trim();
        if (to < Date.now()) { bad('These dates are already over. Choose a later first day.'); return; }
        var made = makeAll(names, from, days); if (!made) { bad('The passes could not be created. Check the first day, or choose a different number of days.'); return; }
        er.innerHTML = '';
        save(made.map(function (q, i) { return { id: q.id, nm: names[i], grp: grp, b: bt, from: q.from, to: q.to, to0: q.to, off: false, code: q.code }; }).concat(all()));
        $('#pgn').value = ''; show(bt); list(); $('#pout').scrollIntoView({ behavior: 'smooth' });
      };
    }
    function rowsOf(bt) { return all().filter(function (r) { return r.b === bt; }); }
    function edit(ids, fn) { var a = all(); a.forEach(function (r) { if (ids.indexOf(r.id) >= 0) { fn(r); r.p = 1; } }); save(a); show(open); list(); if (sheet === 'on') { send(); } else { sync(); if ($('#psync').firstChild) { $('#psync').scrollIntoView({ behavior: 'smooth' }); } } }
    function pending() { return all().some(function (r) { return r.p; }); }
    function send() {
      $('#psync').innerHTML = '<div class="notice">Saving…</div>';
      push().then(function () { U.toast('Saved. It works on the site now.'); }).catch(function (e) { sheet = e.message === 'key' ? 'nokey' : e.message === 'old' ? 'old' : sheet; }).then(function () { if ($('#psync')) { if (open) { show(open); } list(); sync(); conn(); } });
    }
    function show(bt) {
      open = bt; var rs = rowsOf(bt), o = $('#pout'); if (!rs.length) { open = null; o.innerHTML = ''; return; }
      o.innerHTML = '<div class="panel" style="border:2px solid #d4112b"><span class="eyebrow">Student passes</span><h3>' + (rs[0].grp ? E(rs[0].grp) + ' · ' : '') + rs.length + ' student' + (rs.length === 1 ? '' : 's') + '</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn primary" id="ppr">🖨 Print QR cards</button><button class="btn" id="pca">Copy all names + codes</button><button class="btn" id="pcd">Change last day for all</button><button class="btn ghost" id="pcl">Close</button></div><div class="tw"><table class="t"><thead><tr><th>Student</th><th>Code</th><th>Valid (Oman time)</th><th>Status</th><th></th></tr></thead><tbody>' +
        rs.map(function (r) { var s = status(r); return '<tr><td><b>' + E(r.nm) + '</b></td><td style="white-space:nowrap">' + (short(r) ? '<b style="letter-spacing:.08em">' + r.code + '</b>' : '<span class="muted">long code</span>') + '</td><td>' + G.fmtDate(r.from) + ' → ' + G.fmtDate(r.to) + '</td><td>' + chip(r) + '</td><td><div style="display:flex;gap:6px;flex-wrap:wrap;min-width:260px">' + (s === 'off' ? '' : '<button class="btn small primary" data-q="' + r.id + '">QR code</button><a class="btn small" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(invite(r)) + '">WhatsApp</a><button class="btn small" data-c="' + r.id + '">Copy link</button><button class="btn small" data-e="' + r.id + '">Change last day</button>') + (s === 'off' ? '<button class="btn small" data-r="' + r.id + '">Give access back</button>' : '<button class="btn small danger" data-k="' + r.id + '">Cancel access</button>') + '</div></td></tr>'; }).join('') + '</tbody></table></div></div>';
      function by(el, at) { var id = el.getAttribute(at); return rs.filter(function (r) { return r.id === id; })[0]; }
      function on(at, fn) { $$('[' + at + ']', o).forEach(function (x) { x.onclick = function () { fn(by(x, at)); }; }); }
      var usable = rs.filter(function (r) { return !r.off && r.to > Date.now(); });
      $('#ppr').onclick = function () { if (usable.length) { printCards(usable); } else { U.toast('No active passes in this group'); } };
      $('#pca').onclick = function () { U.copy(usable.map(function (r) { return r.nm + ' – ' + (short(r) ? r.code : link(r)); }).join('\n'), 'Names and codes copied'); };
      $('#pcd').onclick = function () { period(rs.filter(function (r) { return !r.off; })); };
      $('#pcl').onclick = function () { open = null; o.innerHTML = ''; };
      on('data-q', qr); on('data-c', function (r) { U.copy(link(r), 'Link copied'); }); on('data-e', function (r) { period([r]); });
      on('data-k', function (r) { U.confirm('Cancel access for ' + r.nm + '?', sheet === 'on' ? 'Their pass stops working straight away. You can give access back later.' : 'Their pass stops working after the change is saved on the website.', 'Cancel access', function () { edit([r.id], function (x) { x.off = true; }); }, true); });
      on('data-r', function (r) { edit([r.id], function (x) { x.off = false; }); });
    }
    function qr(r) {
      var m = U.modal('<h3>' + E(r.nm) + '</h3><p class="muted" style="margin:0">Scan with the phone camera to sign in. Valid until ' + G.fmtDate(r.to) + '.</p><div style="width:min(340px,100%);margin:10px auto">' + G.qrSvg(link(r), 6) + '</div>' + (short(r) ? '<div class="codebox" style="font-size:34px;padding:0 0 8px">' + r.code + '</div>' : '') + '<div class="acts"><button class="btn" data-close>Close</button><button class="btn" id="pq1">Copy link</button><button class="btn primary" id="pq2">Save as picture</button></div>');
      $('#pq1', m.el).onclick = function () { U.copy(link(r), 'Link copied'); }; $('#pq2', m.el).onclick = function () { picture(r); };
    }
    function period(rows) {
      if (!rows.length) { U.toast('No active passes in this group'); return; }
      var m = U.modal('<h3>Change the last day</h3><p class="muted" style="margin:0 0 10px">' + (rows.length === 1 ? E(rows[0].nm) : rows.length + ' students') + '. The QR codes they already have keep working for the new date. Nothing needs to be sent again.</p><div class="row"><label for="pld">Last day (included)</label><input type="date" id="pld" value="' + dstr(rows[0].to) + '"></div><div id="ple"></div><div class="acts"><button class="btn" data-close>Cancel</button><button class="btn primary" id="plg">Save</button></div>');
      $('#plg', m.el).onclick = function () {
        var v = $('#pld', m.el).value, t = v ? G.omanMs(v, '00:00') + DAY - 1000 : 0;
        if (!t || rows.some(function (r) { return t <= r.from; })) { $('#ple', m.el).innerHTML = '<div class="notice bad">The last day must be on or after the first day.</div>'; return; }
        m.close(); edit(rows.map(function (r) { return r.id; }), function (x) { x.to = t; });
      };
    }
    function list() {
      var a = all(), el = $('#plist'), bs = []; a.forEach(function (r) { if (bs.indexOf(r.b) < 0) { bs.push(r.b); } });
      if (!bs.length) { el.innerHTML = ''; return; }
      el.innerHTML = '<h3 style="margin:20px 0 10px">Your student passes</h3><div class="tw"><table class="t"><thead><tr><th>Group</th><th>Students</th><th>Last day</th><th>Status</th><th></th></tr></thead><tbody>' + bs.map(function (bt) {
        var rs = rowsOf(bt), n = rs.filter(function (r) { return status(r) === 'ok'; }).length, pre = rs.filter(function (r) { return status(r) === 'pre'; }).length, off = rs.filter(function (r) { return r.off; }).length;
        return '<tr><td><b>' + E(rs[0].grp || 'No group') + '</b></td><td>' + E(rs.slice(0, 3).map(function (r) { return r.nm; }).join(', ')) + (rs.length > 3 ? ' + ' + (rs.length - 3) + ' more' : '') + '</td><td>' + G.fmtDate(Math.max.apply(null, rs.map(function (r) { return r.to; }))) + '</td><td>' + (n ? '<span class="chip ok">' + n + ' active</span> ' : '') + (pre ? '<span class="chip gold">' + pre + ' not started</span> ' : '') + (off ? '<span class="chip bad">' + off + ' cancelled</span> ' : '') + (!n && !pre && !off ? '<span class="chip">Ended</span>' : '') + '</td><td><button class="btn small" data-o="' + bt + '">Open</button></td></tr>';
      }).join('') + '</tbody></table></div>';
      $$('[data-o]', el).forEach(function (x) { x.onclick = function () { show(+x.getAttribute('data-o')); $('#pout').scrollIntoView({ behavior: 'smooth' }); }; });
    }
    function sync() {
      var el = $('#psync'); if (!el) { return; }
      var dirty = all().some(function (r) { return r.p; }), changed = all().some(function (r) { return r.off || r.to !== r.to0; });
      if (sheet === 'on' || sheet === 'nokey' || sheet === 'off') {
        el.innerHTML = !dirty ? '' : '<div class="notice warn"><b>Your change is not saved yet.</b> ' + (sheet === 'nokey' ? 'Type your teacher key under <b>One-click changes</b> below, and it is saved.' : 'Your Google Sheet could not be reached. Check your internet connection. <button class="btn small" id="psa">Try again</button>') + '</div>';
        if ($('#psa')) { $('#psa').onclick = function () { if (sheet === 'on') { send(); } else { P.tab(b); } }; }
        return;
      }
      if (!sheet) { el.innerHTML = ''; return; }
      if (!live) { el.innerHTML = liveErr && dirty ? '<div class="notice warn">Could not check which changes are live on the website. Connect to the internet and open this tab again.</div>' : ''; return; }
      var want = P.wanted(live); if (same(want, live)) { el.innerHTML = changed ? '<div class="notice ok">✅ All cancelled passes and changed dates are live on the website.</div>' : ''; return; }
      var m = /^https:\/\/([^.\/]+)\.github\.io\/([^\/#?]+)/.exec(U.mainUrl()), url = m ? 'https://github.com/' + m[1] + '/' + m[2] + '/edit/main/revoked.json' : 'https://github.com/';
      el.innerHTML = '<div class="panel" style="border:2px solid #ffc400"><h3>⚠️ Publish your changes</h3><p style="margin-top:0">You cancelled a pass or changed a last day. Students see it after this step:</p><ol style="margin:0 0 12px 18px;padding:0;line-height:1.6"><li>Click <b>Copy the new list</b>.</li><li>Click <b>Open the file on GitHub</b>. Select everything there, paste, and click <b>Commit changes</b>.</li><li>Wait about two minutes, then click <b>Check again</b>.</li></ol><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="psc">1. Copy the new list</button><a class="btn" target="_blank" rel="noopener" href="' + E(url) + '">2. Open the file on GitHub</a><button class="btn" id="psr">3. Check again</button></div></div>';
      $('#psc').onclick = function () { U.copy(JSON.stringify({ updated: new Date().toISOString(), revoked: want.revoked, until: want.until }, null, 1) + '\n', 'List copied'); };
      $('#psr').onclick = function () { loadLive().then(function () { if (!$('#psync')) { return; } if (open) { show(open); } list(); sync(); if ($('#psr')) { U.toast('Not live yet. Try again in a minute.'); } }); };
    }
    function conn() {
      var el = $('#pconn'); if (!el) { return; }
      if (sheet === 'on') { el.innerHTML = '<div class="notice ok">✅ One-click changes are on. Cancelled passes and new last days are saved in your Google Sheet and work straight away. <button class="btn small" id="pko">Disconnect this device</button></div>'; $('#pko').onclick = function () { G.store.set('sheetkey', ''); sheet = 'nokey'; conn(); }; return; }
      if (sheet !== 'old' && sheet !== 'nokey') { el.innerHTML = ''; return; }
      el.innerHTML = '<div class="panel" style="margin-top:20px;border:2px solid #0a3a9c"><h3>☁️ One-click changes</h3>' + (sheet === 'old' ? '<p style="margin:0">Your Google Sheet still has the old script. Put the new script in it once, and cancelling a pass or changing its last day takes one click. Then open this tab again.</p>' :
        '<p class="muted" style="margin-top:0">Type your teacher key once on this device. It is in the <b>Settings</b> tab of your Google Sheet.</p><div class="row"><label for="pkk">Teacher key</label><input id="pkk" autocomplete="off" maxlength="20" style="text-transform:uppercase;letter-spacing:.08em"></div><button class="btn primary" id="pkc">Connect</button><div id="pkm"></div>') + '</div>';
      if ($('#pkc')) { $('#pkc').onclick = function () {
        var k = $('#pkk').value.trim().toUpperCase(), btn = this; if (!k) { return; } btn.disabled = true; $('#pkm').innerHTML = '<div class="notice">Connecting…</div>';
        teacher(k, 'list').then(function () { G.store.set('sheetkey', k); U.toast('Connected'); if ($('#pconn')) { P.tab(b); } }).catch(function (e) { if (!$('#pkm')) { return; } btn.disabled = false; $('#pkm').innerHTML = '<div class="notice bad">' + (e.message === 'key' ? 'This key is not correct. Copy it again from the Settings tab of your sheet.' : 'Your Google Sheet could not be reached. Try again in a minute.') + '</div>'; });
      }; }
    }
    function site() {
      var url = U.mainUrl();
      $('#psite').innerHTML = '<div class="panel" style="margin-top:20px"><h3>📱 One QR code for the whole class</h3><p class="muted" style="margin-top:0">Show this on the board. Students scan it to open the site, then type their own code.</p><div class="code-grid"><div style="width:180px;max-width:100%">' + G.qrSvg(url, 6) + '</div><div><p style="margin:0 0 10px;word-break:break-all"><b>' + E(url) + '</b></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="psb">📽 Show on board</button><button class="btn" id="psl">Copy link</button></div></div></div></div>';
      $('#psl').onclick = function () { U.copy(url, 'Link copied'); };
      $('#psb').onclick = function () {
        var d = document.createElement('div'); d.className = 'proj';
        d.innerHTML = '<span class="ap-btns x"><button class="btn small" id="px">✕ Close</button></span><div class="card"><img class="l" src="english-with-dr-tamer.svg" alt=""><p style="margin:10px 0 0;font-size:24px"><b>Scan to open the IELTS Practice Room</b></p><div class="qr" style="width:min(56vh,400px)">' + G.qrSvg(url, 8) + '</div><p style="margin:0;font-size:18px;word-break:break-all">' + E(url) + '</p><p style="margin:10px 0 0;font-size:20px">Then type <b>your own code</b></p></div>';
        document.body.appendChild(d);
        function close() { d.remove(); document.removeEventListener('keydown', k); w.removeEventListener('hashchange', close); } function k(e) { if (e.key === 'Escape') { close(); } }
        document.addEventListener('keydown', k); w.addEventListener('hashchange', close); $('#px', d).onclick = close;
      };
    }
    function tools() {
      $('#ptools').innerHTML = '<div class="panel" style="margin-top:20px"><h3>More</h3><p class="muted" style="margin-top:0">This list is kept in this browser. It is included in Settings &amp; backup → Create backup.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="ptn">Copy IDs + names for my progress sheet</button><label class="btn" for="pti">Add codes from my old admin page</label><input type="file" id="pti" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"></div></div>';
      $('#ptn').onclick = function () { U.copy(all().map(function (r) { return r.id + '\t' + r.nm; }).join('\n'), 'Copied. Paste it into the Names tab of your sheet.'); };
      $('#pti').onchange = function () { var f = this.files[0]; if (!f) { return; } f.text().then(function (t) { var n = P.merge(JSON.parse(t)); U.toast(n + ' code' + (n === 1 ? '' : 's') + ' added'); if (live) { adopt(); } list(); if (sheet === 'on' && pending()) { send(); } else { sync(); } }).catch(function () { U.toast('That is not the codes backup file'); }); this.value = ''; };
    }
  };
})(window);
