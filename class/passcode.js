/* Student pass codes: XXXX-XXXX. The code itself carries the first day, the number of days and a pass number.
   Used by the practice site (../index.html, sign-in) and by the Class Room (passes.js, to create them), so both always agree.
   Changing anything in here makes every code already given out stop working. */
(function (w) {
  'use strict';
  var AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', DAY = 86400000, OMAN = 4 * 3600000, BASE = Date.UTC(2026, 0, 1), M = 1048576, KEYS = [0x3D91B7, 0x71C24F, 0x1A6E83, 0x5F0DA9, 0x2C8B35, 0x64F71B];
  function mix(x, k) { var h = Math.imul(x ^ k, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16; return (h >>> 0) % M; }
  function scramble(v) { var a = Math.floor(v / M), b = v % M, i, t; for (i = 0; i < 6; i++) { t = a ^ mix(b, KEYS[i]); a = b; b = t; } return a * M + b; }
  function unscramble(v) { var a = Math.floor(v / M), b = v % M, i, t; for (i = 5; i >= 0; i--) { t = b ^ mix(a, KEYS[i]); b = a; a = t; } return a * M + b; }
  function chk(n) { return mix(n % M, 0x4B1D) % 512 ^ mix(Math.floor(n / M), 0x7733) % 512; }
  function startOf(day) { return BASE + day * DAY - OMAN; }
  w.PassCode = {
    // first day (ms, any time on that day in Oman), 1-365 days, pass number 1-1023
    make: function (fromMs, days, num) {
      var day = Math.floor((fromMs + OMAN - BASE) / DAY), n, v, s = '', i;
      if (!(day >= 0 && day < 4096 && days >= 1 && days <= 365 && num >= 1 && num <= 1023)) { return ''; }
      n = (day * 512 + days) * 1024 + num; v = scramble(n * 512 + chk(n));
      for (i = 0; i < 8; i++) { s = AL[v % 32] + s; v = Math.floor(v / 32); }
      return s.slice(0, 4) + '-' + s.slice(4);
    },
    parse: function (txt) {
      var s = String(txt || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), v = 0, i, k, n, days;
      if (s.length !== 8) { return null; }
      for (i = 0; i < 8; i++) { k = AL.indexOf(s[i]); if (k < 0) { return null; } v = v * 32 + k; }
      v = unscramble(v); n = Math.floor(v / 512); if (v % 512 !== chk(n)) { return null; }
      days = Math.floor(n / 1024) % 512; if (days < 1 || days > 365 || n % 1024 < 1) { return null; }
      var from = startOf(Math.floor(n / 524288));
      return { code: s.slice(0, 4) + '-' + s.slice(4), id: n.toString(16).padStart(8, '0'), from: from, to: from + days * DAY - 1000, days: days };
    }
  };
})(window);
