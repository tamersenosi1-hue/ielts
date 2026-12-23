/* Teacher area > Student passes: personal sign-in codes and QR cards for the IELTS Practice Room.
   A pass is signed with the teacher's private key, and the practice site checks it with the public key in ../index.html.
   The key is never in the website files: the teacher adds owner-key.json once per device, and the browser
   keeps it in a form that can sign passes but cannot be read out again.
   Cancelled passes and changed end dates are published in ../revoked.json, which every student device checks. */
(function (w) {
  'use strict';
  var G = w.GE3, U = G.ui, E = G.esc, $ = U.$, $$ = U.$$;
  var DAY = 86400000, EPOCH = 1704067200, B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', SIG = { name: 'ECDSA', hash: 'SHA-256' }, EC = { name: 'ECDSA', namedCurve: 'P-256' };
  var P = G.passes = {}, live = null, liveErr = false; // live = the revoked.json students see now

  /* ---- the signing key (IndexedDB, not extractable) ---- */
  function db(mode, fn) {
    return new Promise(function (ok, no) {
      var o = indexedDB.open('ielts-teacher', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('k'); };
      o.onerror = function () { no(o.error); };
      o.onsuccess = function () {
        var d = o.result, t = d.transaction('k', mode), r = fn(t.objectStore('k'));
        t.oncomplete = function () { d.close(); ok(r.result); }; t.onerror = t.onabort = function () { d.close(); no(t.error); };
      };
    });
  }
  P.getKey = function () { return db('readonly', function (s) { return s.get('sign'); }).catch(function () { return null; }); };
  P.dropKey = function () { return db('readwrite', function (s) { return s.delete('sign'); }).catch(function () {}); };
  function sitePub() {
    return fetch('../index.html', { cache: 'no-cache' }).then(function (r) { if (!r.ok) { throw 0; } return r.text(); }).then(function (t) {
      return JSON.parse(/<script type="application\/json" id="access">([\s\S]*?)<\/script>/.exec(t)[1]).pub;
    }).catch(function () { throw new Error('Could not read the website to check the key. Check your internet connection and try again.'); });
  }
  P.addKey = function (text) {
    var priv, key;
    try { priv = JSON.parse(text).priv; } catch (e) { priv = null; }
    if (!priv || !priv.d) { return Promise.reject(new Error('That is not the key file. Choose the file named owner-key.json.')); }
    var probe = new Uint8Array([1, 2, 3, 4]);
    return crypto.subtle.importKey('jwk', { kty: priv.kty, crv: priv.crv, x: priv.x, y: priv.y, d: priv.d }, EC, false, ['sign']).catch(function () { throw new Error('That key file is damaged. Try your backup copy.'); })
      .then(function (k) { key = k; return sitePub(); })
      .then(function (pub) { return Promise.all([crypto.subtle.importKey('jwk', pub, EC, false, ['verify']), crypto.subtle.sign(SIG, key, probe)]); })
      .then(function (a) { return crypto.subtle.verify(SIG, a[0], a[1], probe); })
      .then(function (good) {
        if (!good) { throw new Error('This key does not belong to this website, so its passes would not work. In your old "Teacher Admin - Access Codes" page, open My key, download the backup, and choose that file here.'); }
        return db('readwrite', function (s) { return s.put(key, 'sign'); });
      });
  };

  /* ---- make a pass ---- */
  function b32(u) { var bits = 0, v = 0, o = ''; u.forEach(function (b) { v = (v << 8) | b; bits += 8; while (bits >= 5) { o += B32[(v >>> (bits - 5)) & 31]; bits -= 5; v &= (1 << bits) - 1; } }); return bits ? o + B32[(v << (5 - bits)) & 31] : o; }
  P.make = function (key, fromMs, toMs) {
    var p = new Uint8Array(13), dv = new DataView(p.buffer); p[0] = 1; crypto.getRandomValues(p.subarray(1, 5));
    dv.setUint32(5, Math.floor(fromMs / 1000) - EPOCH); dv.setUint32(9, Math.floor(toMs / 1000) - EPOCH);
    return crypto.subtle.sign(SIG, key, p).then(function (s) {
      var all = new Uint8Array(77); all.set(p); all.set(new Uint8Array(s), 13);
      return { id: Array.from(p.subarray(1, 5)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''), code: 'IELTS-' + b32(all).match(/.{1,6}/g).join('-') };
    });
  };

  /* ---- list on this device: [{id, nm, grp, b(atch), from, to, to0 (date inside the code), off, code, p (1 = change not published yet)}] ---- */
  function all() { return G.store.get('passes', []); }
  function save(a) { if (!G.store.set('passes', a)) { U.toast('This browser is full or blocks saving. Make a backup.'); } }
  P.merge = function (list) {
    var a = all(), ids = {}, n = 0; a.forEach(function (r) { ids[r.id] = 1; });
    (Array.isArray(list) ? list : []).forEach(function (r) {
      var id = String(r && r.id || '').toLowerCase(); if (!/^[0-9a-f]{8}$/.test(id) || ids[id] || !/^IELTS-[0-9A-Z-]{100,160}$/.test(String(r.code))) { return; }
      var old = r.nm == null, to = +(old ? r.exp : r.to), from = +(old ? r.iat : r.from); if (!(to > from)) { return; }
      ids[id] = 1; n++; a.push({ id: id, nm: String((old ? r.name : r.nm) || 'Student').slice(0, 60), grp: String(old ? 'Earlier codes' : r.grp || '').slice(0, 60), b: old ? 1 : +r.b || 1, from: from, to: to, to0: +(old ? r.exp : r.to0) || to, off: old ? !!r.revoked : !!r.off, p: (old ? r.revoked : r.p) ? 1 : 0, code: String(r.code) });
    });
    save(a); return n;
  };
  function status(r) { var n = Date.now(); return r.off ? 'off' : n > r.to ? 'end' : n < r.from ? 'pre' : 'ok'; }
  function chip(r) { var d = Math.ceil((r.to - Date.now()) / DAY); return { off: '<span class="chip bad">Cancelled</span>', end: '<span class="chip">Ended</span>', pre: '<span class="chip gold">Not started</span>', ok: '<span class="chip ok">Active · ' + d + (d === 1 ? ' day' : ' days') + ' left</span>' }[status(r)]; }
  function link(r) { return U.mainUrl() + '#login=' + r.code; }
  function invite(r) { return 'Hello ' + r.nm + ',\nThis is your personal pass for the IELTS Practice Room with Dr. Tamer.\nOpen this link to sign in:\n' + link(r) + '\n\nValid from ' + G.fmtDate(r.from) + ' until ' + G.fmtDate(r.to) + '. Please do not share it.'; }
  function dstr(ms) { return new Date(ms + G.OFFSET).toISOString().slice(0, 10); }

  /* ---- the published list ---- */
  function cleanLive(j) { return { revoked: (j && Array.isArray(j.revoked) ? j.revoked : []).map(function (x) { return String(x).toLowerCase(); }), until: j && j.until && typeof j.until === 'object' ? j.until : {} }; }
  function loadLive() { return fetch('../revoked.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) { throw 0; } return r.json(); }).then(function (j) { live = cleanLive(j); liveErr = false; adopt(); }).catch(function () { live = null; liveErr = true; }); }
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
    var n = q.getModuleCount(), s = Math.floor(720 / n), size = n * s, W = 900, H = size + 330, x0 = Math.round((W - size) / 2), c = document.createElement('canvas'), x = c.getContext('2d'), i, j;
    c.width = W; c.height = H; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#0a3a9c'; x.fillRect(0, 0, W, 96); x.fillStyle = '#ffc400'; x.fillRect(0, 96, W, 8);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 40px Arial'; x.fillText('IELTS with Dr. Tamer', W / 2, 62);
    x.fillStyle = '#000'; for (i = 0; i < n; i++) { for (j = 0; j < n; j++) { if (q.isDark(i, j)) { x.fillRect(x0 + j * s, 144 + i * s, s, s); } } }
    x.font = '700 42px Arial'; x.fillText(r.nm, W / 2, size + 214, W - 60); x.fillStyle = '#444'; x.font = '28px Arial'; x.fillText('Scan to sign in · valid until ' + G.fmtDate(r.to), W / 2, size + 260); x.fillText('Personal pass. Please do not share it.', W / 2, size + 300);
    var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'IELTS pass - ' + r.nm.replace(/[\\\/:*?"<>|]/g, '') + '.png'; a.click();
  }
  function printCards(rows) {
    var d = document.createElement('div'); d.id = 'passprint';
    d.innerHTML = rows.map(function (r) { return '<div class="pcard"><div class="q">' + G.qrSvg(link(r), 4) + '</div><div><small>IELTS with Dr. Tamer</small><b>' + E(r.nm) + '</b><span>Scan with your phone camera to sign in</span><span>Valid ' + G.fmtDate(r.from) + ' to ' + G.fmtDate(r.to) + '</span><span>Personal pass. Please do not share it.</span></div></div>'; }).join('');
    document.body.appendChild(d); document.body.classList.add('print-passes');
    var done = function () { d.remove(); document.body.classList.remove('print-passes'); w.removeEventListener('afterprint', done); };
    w.addEventListener('afterprint', done); w.print();
  }

  /* ---- the tab ---- */
  P.tab = function (b) {
    if (!w.indexedDB || !w.crypto || !crypto.subtle) { b.innerHTML = '<div class="notice bad">This browser cannot create passes. Open the site in Chrome or Edge.</div>'; return; }
    b.innerHTML = '<div id="psync"></div><div id="pform"></div><div id="pout"></div><div id="plist"></div><div id="ptools"></div>';
    var open = null, key = null;
    P.getKey().then(function (k) { key = k || null; if ($('#pform')) { form(); tools(); } });
    loadLive().then(function () { if ($('#plist')) { list(); sync(); } }); list();

    function keyPanel() {
      $('#pform').innerHTML = '<div class="panel" style="border:2px solid #0a3a9c"><h3>🔑 Turn on student passes on this device</h3><p style="margin-top:0">Only you can create passes, because each one is signed with your private key. Do this once on each computer you teach from.</p><ol style="margin:0 0 14px 18px;padding:0;line-height:1.6"><li>Click <b>Choose my key file</b>.</li><li>Open your private folder and choose <b>owner-key.json</b>.</li></ol><label class="btn primary" for="pkf">Choose my key file</label><input type="file" id="pkf" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"><div id="pkm"></div><p class="muted" style="font-size:13px;margin-bottom:0">The key stays in this browser. It is not uploaded. Do not add it on a computer that students or colleagues use.</p></div>';
      $('#pkf').onchange = function () {
        var f = this.files[0]; if (!f) { return; } $('#pkm').innerHTML = '<div class="notice">Checking the key…</div>';
        f.text().then(P.addKey).then(P.getKey).then(function (k) { key = k; U.toast('Ready. You can create passes now.'); form(); tools(); }).catch(function (e) { if ($('#pkm')) { $('#pkm').innerHTML = '<div class="notice bad">' + E(e.message || 'The key could not be saved in this browser.') + '</div>'; $('#pkf').value = ''; } });
      };
    }
    function form() {
      if (!key) { keyPanel(); return; }
      $('#pform').innerHTML = '<div class="panel"><h3>🔑 Create student passes</h3><p class="muted" style="margin-top:0">Each student gets a personal QR code and link. Scanning it signs them in to the IELTS Practice Room until the last day. Then it stops by itself.</p>' +
        '<div class="row"><label for="pgl">Class / group</label><input id="pgl" maxlength="60" placeholder="optional, e.g. IELTS Group B"></div>' +
        '<div class="row"><label for="pgs">First day</label><input type="date" id="pgs" value="' + G.omanNowParts().d + '"></div>' +
        '<div class="row"><label for="pgd">Valid for (days)</label><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="number" id="pgd" min="1" max="365" value="30" style="width:110px">' + [[3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '1 month'], [90, '3 months']].map(function (x) { return '<button type="button" class="btn small" data-d="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</span></div>' +
        '<div class="row"><label for="pgn">Student names</label><textarea id="pgn" rows="6" placeholder="One student per line&#10;Fatma Al Balushi&#10;Salim Al Mashani"></textarea></div><button class="btn primary" id="pgmk">Create student passes</button><div id="pgerr"></div></div>';
      $$('#pform [data-d]').forEach(function (x) { x.onclick = function () { $('#pgd').value = x.getAttribute('data-d'); }; });
      $('#pgmk').onclick = function () {
        var names = $('#pgn').value.split(/\r?\n/).map(function (l) { return l.replace(/[,;\t].*$/, '').trim().slice(0, 60); }).filter(Boolean), days = Math.round(+$('#pgd').value), ds = $('#pgs').value, er = $('#pgerr'), btn = this;
        function bad(t) { er.innerHTML = '<div class="notice bad">' + t + '</div>'; }
        if (!names.length) { bad('Type your student names first, one per line.'); return; }
        if (names.length > 300) { bad('Please create at most 300 passes at a time.'); return; }
        if (!ds || !(days >= 1 && days <= 365)) { bad('Choose the first day and 1 to 365 days.'); return; }
        var from = G.omanMs(ds, '00:00'), to = from + days * DAY - 1000, bt = Date.now(), grp = $('#pgl').value.trim();
        if (to < Date.now()) { bad('These dates are already over. Choose a later first day.'); return; }
        btn.disabled = true; er.innerHTML = '';
        Promise.all(names.map(function (n) { return P.make(key, from, to).then(function (c) { return { id: c.id, nm: n, grp: grp, b: bt, from: from, to: to, to0: to, off: false, code: c.code }; }); })).then(function (rows) {
          save(rows.concat(all())); btn.disabled = false; $('#pgn').value = ''; show(bt); list(); $('#pout').scrollIntoView({ behavior: 'smooth' });
        }).catch(function () { btn.disabled = false; bad('The passes could not be created. Reload the page and try again.'); });
      };
    }
    function rowsOf(bt) { return all().filter(function (r) { return r.b === bt; }); }
    function edit(ids, fn) { var a = all(); a.forEach(function (r) { if (ids.indexOf(r.id) >= 0) { fn(r); r.p = 1; } }); save(a); show(open); list(); sync(); }
    function show(bt) {
      open = bt; var rs = rowsOf(bt), o = $('#pout'); if (!rs.length) { open = null; o.innerHTML = ''; return; }
      o.innerHTML = '<div class="panel" style="border:2px solid #d4112b"><span class="eyebrow">Student passes</span><h3>' + (rs[0].grp ? E(rs[0].grp) + ' · ' : '') + rs.length + ' student' + (rs.length === 1 ? '' : 's') + '</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn primary" id="ppr">🖨 Print QR cards</button><button class="btn" id="pca">Copy all names + links</button><button class="btn" id="pcd">Change last day for all</button><button class="btn ghost" id="pcl">Close</button></div><div class="tw"><table class="t"><thead><tr><th>Student</th><th>Valid (Oman time)</th><th>Status</th><th></th></tr></thead><tbody>' +
        rs.map(function (r) { var s = status(r); return '<tr><td><b>' + E(r.nm) + '</b></td><td>' + G.fmtDate(r.from) + ' → ' + G.fmtDate(r.to) + '</td><td>' + chip(r) + '</td><td><div style="display:flex;gap:6px;flex-wrap:wrap;min-width:260px">' + (s === 'off' ? '' : '<button class="btn small primary" data-q="' + r.id + '">QR code</button><a class="btn small" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(invite(r)) + '">WhatsApp</a><button class="btn small" data-c="' + r.id + '">Copy link</button><button class="btn small" data-e="' + r.id + '">Change last day</button>') + (s === 'off' ? '<button class="btn small" data-r="' + r.id + '">Give access back</button>' : '<button class="btn small danger" data-k="' + r.id + '">Cancel access</button>') + '</div></td></tr>'; }).join('') + '</tbody></table></div></div>';
      function by(el, at) { var id = el.getAttribute(at); return rs.filter(function (r) { return r.id === id; })[0]; }
      function on(at, fn) { $$('[' + at + ']', o).forEach(function (x) { x.onclick = function () { fn(by(x, at)); }; }); }
      var usable = rs.filter(function (r) { return !r.off && r.to > Date.now(); });
      $('#ppr').onclick = function () { if (usable.length) { printCards(usable); } else { U.toast('No active passes in this group'); } };
      $('#pca').onclick = function () { U.copy(usable.map(function (r) { return r.nm + '\n' + link(r); }).join('\n\n'), 'Names and links copied'); };
      $('#pcd').onclick = function () { period(rs.filter(function (r) { return !r.off; })); };
      $('#pcl').onclick = function () { open = null; o.innerHTML = ''; };
      on('data-q', qr); on('data-c', function (r) { U.copy(link(r), 'Link copied'); }); on('data-e', function (r) { period([r]); });
      on('data-k', function (r) { U.confirm('Cancel access for ' + r.nm + '?', 'Their pass stops working after you publish the change (one short step at the top of this page).', 'Cancel access', function () { edit([r.id], function (x) { x.off = true; }); $('#psync').scrollIntoView({ behavior: 'smooth' }); }, true); });
      on('data-r', function (r) { edit([r.id], function (x) { x.off = false; }); });
    }
    function qr(r) {
      var m = U.modal('<h3>' + E(r.nm) + '</h3><p class="muted" style="margin:0">Scan with the phone camera to sign in. Valid until ' + G.fmtDate(r.to) + '.</p><div style="width:min(340px,100%);margin:10px auto">' + G.qrSvg(link(r), 6) + '</div><div class="acts"><button class="btn" data-close>Close</button><button class="btn" id="pq1">Copy link</button><button class="btn primary" id="pq2">Save as picture</button></div>');
      $('#pq1', m.el).onclick = function () { U.copy(link(r), 'Link copied'); }; $('#pq2', m.el).onclick = function () { picture(r); };
    }
    function period(rows) {
      if (!rows.length) { U.toast('No active passes in this group'); return; }
      var m = U.modal('<h3>Change the last day</h3><p class="muted" style="margin:0 0 10px">' + (rows.length === 1 ? E(rows[0].nm) : rows.length + ' students') + '. The QR codes they already have keep working for the new date. Nothing needs to be sent again.</p><div class="row"><label for="pld">Last day (included)</label><input type="date" id="pld" value="' + dstr(rows[0].to) + '"></div><div id="ple"></div><div class="acts"><button class="btn" data-close>Cancel</button><button class="btn primary" id="plg">Save</button></div>');
      $('#plg', m.el).onclick = function () {
        var v = $('#pld', m.el).value, t = v ? G.omanMs(v, '00:00') + DAY - 1000 : 0;
        if (!t || rows.some(function (r) { return t <= r.from; })) { $('#ple', m.el).innerHTML = '<div class="notice bad">The last day must be on or after the first day.</div>'; return; }
        m.close(); edit(rows.map(function (r) { return r.id; }), function (x) { x.to = t; }); $('#psync').scrollIntoView({ behavior: 'smooth' });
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
      if (!live) { el.innerHTML = liveErr && dirty ? '<div class="notice warn">Could not check which changes are live on the website. Connect to the internet and open this tab again.</div>' : ''; return; }
      var want = P.wanted(live); if (same(want, live)) { el.innerHTML = changed ? '<div class="notice ok">✅ All cancelled passes and changed dates are live on the website.</div>' : ''; return; }
      var m = /^https:\/\/([^.\/]+)\.github\.io\/([^\/#?]+)/.exec(U.mainUrl()), url = m ? 'https://github.com/' + m[1] + '/' + m[2] + '/edit/main/revoked.json' : 'https://github.com/';
      el.innerHTML = '<div class="panel" style="border:2px solid #ffc400"><h3>⚠️ Publish your changes</h3><p style="margin-top:0">You cancelled a pass or changed a last day. Students see it after this step:</p><ol style="margin:0 0 12px 18px;padding:0;line-height:1.6"><li>Click <b>Copy the new list</b>.</li><li>Click <b>Open the file on GitHub</b>. Select everything there, paste, and click <b>Commit changes</b>.</li><li>Wait about two minutes, then click <b>Check again</b>.</li></ol><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="psc">1. Copy the new list</button><a class="btn" target="_blank" rel="noopener" href="' + E(url) + '">2. Open the file on GitHub</a><button class="btn" id="psr">3. Check again</button></div></div>';
      $('#psc').onclick = function () { U.copy(JSON.stringify({ updated: new Date().toISOString(), revoked: want.revoked, until: want.until }, null, 1) + '\n', 'List copied'); };
      $('#psr').onclick = function () { loadLive().then(function () { if (!$('#psync')) { return; } if (open) { show(open); } list(); sync(); if ($('#psr')) { U.toast('Not live yet. Try again in a minute.'); } }); };
    }
    function tools() {
      $('#ptools').innerHTML = '<div class="panel" style="margin-top:20px"><h3>More</h3><p class="muted" style="margin-top:0">This list is kept in this browser. It is included in Settings &amp; backup → Create backup.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="ptn">Copy IDs + names for my progress sheet</button><label class="btn" for="pti">Add codes from my old admin page</label><input type="file" id="pti" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px">' + (key ? '<button class="btn danger" id="ptk">Remove my key from this device</button>' : '') + '</div></div>';
      $('#ptn').onclick = function () { U.copy(all().map(function (r) { return r.id + '\t' + r.nm; }).join('\n'), 'Copied. Paste it into the Names tab of your sheet.'); };
      $('#pti').onchange = function () { var f = this.files[0]; if (!f) { return; } f.text().then(function (t) { var n = P.merge(JSON.parse(t)); U.toast(n + ' code' + (n === 1 ? '' : 's') + ' added'); if (live) { adopt(); } list(); sync(); }).catch(function () { U.toast('That is not the codes backup file'); }); this.value = ''; };
      if ($('#ptk')) { $('#ptk').onclick = function () { U.confirm('Remove your key from this device?', 'Passes already given out keep working. To create new ones here, you choose the key file again.', 'Remove key', function () { P.dropKey().then(function () { key = null; form(); tools(); }); }, true); }; }
    }
  };
})(window);
