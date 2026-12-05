/* GE3 core: helpers, class-session codes, result codes, marking */
(function (w) {
  'use strict';
  var G = w.GE3 = {};
  G.EXAMS = (w.EXAMS || []).slice().sort(function (a, b) { return a.n - b.n; });
  G.exam = function (n) { return G.EXAMS.filter(function (e) { return e.n === n; })[0]; };

  /* ---------- small helpers ---------- */
  G.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  G.norm = function (s) { return String(s || '').toLowerCase().replace(/[.,;:!?'"()]/g, '').replace(/\s+/g, ' ').trim(); };
  G.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  G.mmss = function (sec) { sec = Math.max(0, Math.round(sec)); return G.pad(Math.floor(sec / 60)) + ':' + G.pad(sec % 60); };
  G.store = {
    get: function (k, d) { try { var v = localStorage.getItem('ieltsc.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ieltsc.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  G.hash = function (str, seed) { // cyrb53
    var h1 = 0xdeadbeef ^ (seed || 0), h2 = 0x41c6ce57 ^ (seed || 0);
    for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  };
  G.b64e = function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  G.b64d = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) { s += '='; } return decodeURIComponent(escape(atob(s))); };

  /* ---------- question helpers ---------- */
  G.TYPES = { mh: 'Matching headings', tfng: 'True / False / Not Given', fill: 'Sentence completion', mcq: 'Multiple choice', tf: 'True / False', sa: 'Short answer' };
  // Flat list of questions: key 'r' (reading) or 'l' (listening)
  G.qlist = function (exam, key) {
    var out = [], n = 0;
    if (key === 'r') {
      exam.reading.sections.forEach(function (g, gi) { g.items.forEach(function (it) { n++; out.push({ n: n, id: 'r' + n, type: g.type, item: it, g: gi, sec: g.p || 0 }); }); });
    } else {
      exam.listening.sections.forEach(function (s, si) { s.qs.forEach(function (g, gi) { g.items.forEach(function (it) { n++; out.push({ n: n, id: 'l' + n, type: g.type, item: it, g: gi, sec: si }); }); }); });
    }
    return out;
  };
  G.isRight = function (type, given, item) {
    if (given == null || given === '') { return false; }
    if (type === 'mh') { return String(given) === String(item.a); }
    if (type === 'tfng' || type === 'tf' || type === 'mcq') { return given === item.a; }
    var g = G.norm(given);
    return item.a.some(function (a) { return G.norm(a) === g; });
  };
  G.keyText = function (q) {
    var it = q.item;
    if (q.type === 'mh') { return 'Heading ' + it.a; }
    if (q.type === 'tfng' || q.type === 'tf') { return { T: 'TRUE', F: 'FALSE', NG: 'NOT GIVEN' }[it.a]; }
    if (q.type === 'mcq') { return it.a + '. ' + it.o['ABCD'.indexOf(it.a)]; }
    return it.a[0].toUpperCase();
  };
  G.levelOf = function (pct) {
    if (pct >= 80) { return { label: 'Excellent', cls: 'lv4' }; }
    if (pct >= 60) { return { label: 'Good', cls: 'lv3' }; }
    if (pct >= 40) { return { label: 'Developing', cls: 'lv2' }; }
    return { label: 'Needs more practice', cls: 'lv1' };
  };

  /* ---------- Oman time (UTC+4) ---------- */
  G.OFFSET = 4 * 3600e3;
  G.fmtTime = function (ms) { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Muscat', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms)); };
  G.fmtDate = function (ms) { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Muscat', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms)); };
  G.fmtDT = function (ms) { return G.fmtDate(ms) + ', ' + G.fmtTime(ms); };
  // date 'YYYY-MM-DD' + time 'HH:MM' entered as Oman time -> epoch ms
  G.omanMs = function (d, t) {
    var a = d.split('-').map(Number), b = t.split(':').map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2], b[0], b[1]) - G.OFFSET;
  };
  G.omanNowParts = function () {
    var n = new Date(Date.now() + G.OFFSET), p = G.pad;
    return { d: n.getUTCFullYear() + '-' + p(n.getUTCMonth() + 1) + '-' + p(n.getUTCDate()), t: p(n.getUTCHours()) + ':' + p(n.getUTCMinutes()) };
  };

  /* ---------- class session code (8 characters, XXXX-XXXX) ---------- */
  var ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  var KEY = 0x5A3C9E17B2n;
  var EPOCH = Date.UTC(2026, 0, 1) - G.OFFSET;
  function chk(b) { return Number((b * 31n + (b >> 11n) * 17n + KEY) % 64n); }
  G.makeCode = function (o) {
    var diff = o.startMs - EPOCH, day = Math.floor(diff / 86400000), slot = Math.floor((diff % 86400000) / 300000), dur = Math.round(o.durMin / 5);
    if (day < 0 || day > 1023 || dur < 1 || dur > 63) { return null; }
    var b = BigInt(o.skill === 'ls' ? 1 : 0);
    b = (b << 4n) | BigInt(o.exam - 1); b = (b << 2n) | BigInt(o.parts); b = (b << 10n) | BigInt(day);
    b = (b << 9n) | BigInt(slot); b = (b << 6n) | BigInt(dur); b = (b << 1n) | BigInt(o.showAns ? 1 : 0); b = (b << 1n) | BigInt(o.ind ? 1 : 0);
    var v = ((b << 6n) | BigInt(chk(b))) ^ KEY, s = '';
    for (var i = 7; i >= 0; i--) { s += ALPHA[Number((v >> BigInt(i * 5)) & 31n)]; }
    return s.slice(0, 4) + '-' + s.slice(4);
  };
  G.parseCode = function (str) {
    var s = String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length !== 8) { return null; }
    var v = 0n;
    for (var i = 0; i < 8; i++) { var k = ALPHA.indexOf(s[i]); if (k < 0) { return null; } v = (v << 5n) | BigInt(k); }
    v ^= KEY;
    var c = Number(v & 63n), b = v >> 6n;
    if (c !== chk(b)) { return null; }
    var ind = Number(b & 1n); b >>= 1n;
    var showAns = Number(b & 1n); b >>= 1n;
    var dur = Number(b & 63n); b >>= 6n;
    var slot = Number(b & 511n); b >>= 9n;
    var day = Number(b & 1023n); b >>= 10n;
    var parts = Number(b & 3n); b >>= 2n;
    var exam = Number(b & 15n) + 1; b >>= 4n;
    var skill = Number(b & 1n) ? 'ls' : 'rw';
    var startMs = EPOCH + day * 86400000 + slot * 300000;
    if (parts === 0) { // class activity: id is spread over the exam, showAns, ind and skill bits
      var aid = (skill === 'ls' ? 64 : 0) + (ind ? 32 : 0) + (showAns ? 16 : 0) + exam;
      var tIdx = dur >> 4; dur = dur & 15;
      if (dur < 1 || slot > 287 || !(w.ACTS && w.ACTS.some(function (x) { return x.n === aid; }))) { return null; }
      return { code: s.slice(0, 4) + '-' + s.slice(4), skill: 'rw', exam: 0, parts: 0, showAns: true, ind: false, act: aid, startMs: startMs, endMs: startMs + dur * 300000, durMin: dur * 5, tsec: [0, 15, 30, 60][tIdx] };
    }
    if (exam < 1 || exam > 10 || parts > 3 || dur < 1 || slot > 287) { return null; }
    return { code: s.slice(0, 4) + '-' + s.slice(4), skill: skill, exam: exam, parts: parts, showAns: !!showAns, ind: !!ind, act: 0, startMs: startMs, endMs: startMs + dur * 300000, durMin: dur * 5 };
  };
  /* personal student codes: session code + 4 characters (seat 1-1023 + check) */
  function seatPart(base, seat) {
    var ck = parseInt(G.hash(base + '#' + seat, 3), 36) % 1024, v = (seat << 10) | ck, o = '';
    for (var i = 3; i >= 0; i--) { o += ALPHA[(v >> (i * 5)) & 31]; }
    return o;
  }
  G.seatCode = function (code, seat) { return code + '-' + seatPart(code.replace('-', ''), seat); };
  // accepts 8 chars (class code) or 12 chars (personal code) -> {c, seat} | null
  G.parseStudent = function (str) {
    var s = String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length === 8) { var c = G.parseCode(s); return c ? { c: c, seat: 0 } : null; }
    if (s.length !== 12) { return null; }
    var c2 = G.parseCode(s.slice(0, 8)); if (!c2) { return null; }
    var v = 0; for (var i = 8; i < 12; i++) { var k = ALPHA.indexOf(s[i]); if (k < 0) { return null; } v = (v << 5) | k; }
    var seat = v >> 10; if (seat < 1 || s.slice(8) !== seatPart(s.slice(0, 8), seat)) { return null; }
    return { c: c2, seat: seat };
  };
  G.makeActCode = function (id, startMs, durMin, tIdx) {
    var k = id - 1, d = Math.round(durMin / 5); if (d < 1 || d > 15) { return null; } return G.makeCode({ skill: (k >> 6) & 1 ? 'ls' : 'rw', exam: (k & 15) + 1, parts: 0, showAns: !!(k & 16), ind: !!(k & 32), startMs: startMs, durMin: (d + 16 * (tIdx || 0)) * 5 });
  };
  G.partNames = function (skill, parts) {
    var a = skill === 'rw' ? ['Reading', 'Writing'] : ['Listening', 'Speaking'];
    return parts === 3 ? a[0] + ' + ' + a[1] : parts === 1 ? a[0] + ' only' : a[1] + ' only';
  };

  /* ---------- result codes (student -> teacher) ---------- */
  var SECRET = 'ielts-class-dr-tamer-2026';
  G.packResult = function (r) {
    var o = JSON.parse(JSON.stringify(r)); delete o.k;
    var js = JSON.stringify(o); o.k = G.hash(js + SECRET);
    return 'CLASS-' + G.b64e(JSON.stringify(o));
  };
  G.unpackResult = function (code) {
    try {
      var o = JSON.parse(G.b64d(String(code).replace(/^CLASS-/, ''))), k = o.k; delete o.k;
      if (!o || o.v !== 1 || !o.sk || !o.ex) { return null; }
      o.tampered = (k !== G.hash(JSON.stringify(o) + SECRET));
      return o;
    } catch (e) { return null; }
  };
  G.extractCodes = function (text) { return String(text || '').match(/CLASS-[A-Za-z0-9_-]{16,}/g) || []; };
  G.resultId = function (r) { return G.hash([r.nm, r.id, r.sk, r.ex, r.t0].join('|')); };

  /* ---------- QR ---------- */
  G.qrSvg = function (text, cell) {
    try { var q = w.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: cell || 6, margin: 2, scalable: true }); }
    catch (e) { return '<div class="muted">QR code unavailable</div>'; }
  };

  /* ---------- progress history on this device ---------- */
  G.addHist = function (h) { var a = G.store.get('hist', []); a.push(h); G.store.set('hist', a.slice(-300)); };
  G.typeStats = function (items) { // items: [{exam, sk, rd:{b}, ls:{b}}] -> {type:{ok,n}}
    var st = {};
    items.forEach(function (it) {
      var e = G.exam(it.ex); if (!e) { return; }
      [['r', it.rd], ['l', it.ls]].forEach(function (p) {
        if (!p[1] || !p[1].b) { return; }
        G.qlist(e, p[0]).forEach(function (q, i) { var s = st[q.type] || (st[q.type] = { ok: 0, n: 0 }); s.n++; if (p[1].b[i] === '1') { s.ok++; } });
      });
    });
    return st;
  };
})(window);
