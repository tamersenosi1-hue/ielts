/* GE3 UI helpers: modal, toast, copy, charts, intervals */
(function (w) {
  'use strict';
  var G = w.GE3, E = G.esc;
  var U = G.ui = {};
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- timers that are cleared on every page change ---- */
  var ticks = [];
  U.every = function (fn, ms) { fn(); var id = setInterval(fn, ms); ticks.push(id); return id; };
  U.clearTicks = function () { ticks.forEach(clearInterval); ticks = []; };

  /* ---- toast ---- */
  U.toast = function (msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) { t.parentNode.removeChild(t); } }, 2600);
  };

  /* ---- modal (in-page; no alert/confirm) ---- */
  U.modal = function (html, opt) {
    opt = opt || {};
    var back = document.createElement('div'); back.className = 'mback'; back.style.zIndex = opt.z || 250;
    back.innerHTML = '<div class="modal' + (opt.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(back);
    var api = { el: back.firstChild, close: function () { if (back.parentNode) { back.parentNode.removeChild(back); } document.removeEventListener('keydown', esc); if (opt.onClose) { opt.onClose(); } } };
    function esc(e) { if (e.key === 'Escape' && !opt.noEsc) { api.close(); } }
    document.addEventListener('keydown', esc);
    if (!opt.noBackdrop) { back.addEventListener('mousedown', function (e) { if (e.target === back) { api.close(); } }); }
    U.$$('[data-close]', back).forEach(function (b) { b.addEventListener('click', api.close); });
    return api;
  };
  U.confirm = function (title, text, okLabel, onOk, danger) {
    var m = U.modal('<h3>' + E(title) + '</h3><p>' + text + '</p><div class="acts"><button class="btn" data-close>Cancel</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" id="cok">' + E(okLabel || 'OK') + '</button></div>');
    U.$('#cok', m.el).addEventListener('click', function () { m.close(); onOk(); });
    return m;
  };

  /* ---- copy to clipboard (write only) ---- */
  U.copy = function (text, msg) {
    function fb() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      U.toast(ok ? (msg || 'Copied') : 'Press Ctrl+C to copy the selected text');
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { U.toast(msg || 'Copied'); }, fb); } else { fb(); } } catch (e) { fb(); }
  };

  /* ---- time ---- */
  U.dur = function (ms) { // 'h:mm:ss' or 'mm:ss'
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60, p = G.pad;
    var d = Math.floor(h / 24);
    if (d >= 1) { return d + ' day' + (d > 1 ? 's' : '') + ' ' + (h % 24) + ' h'; }
    return h ? h + ':' + p(m) + ':' + p(x) : p(m) + ':' + p(x);
  };
  U.wc = function (t) { t = String(t || '').trim(); return t ? t.split(/\s+/).length : 0; };
  U.pct = function (s, n) { return n ? Math.round(s / n * 100) : 0; };
  U.DEFAULT_SITE = 'https://tamersenosi1-hue.github.io/ielts/class/';
  U.siteUrl = function () { var s = G.store.get('site', ''); if (s) { return s.replace(/#.*$/, ''); } var h = location.href.split('#')[0].split('?')[0]; if (/^(file:|about:|blob:)/.test(h) || /localhost|127\.0\.0\.1|^http:\/\/192\.168\.|^http:\/\/10\./.test(h)) { return U.DEFAULT_SITE; } return h; };
  U.mainUrl = function () { return U.siteUrl().replace(/(class\/)?(index\.html)?$/, ''); }; // the practice site, one folder up
  U.isLocal = function () { return /^(file:|about:|blob:)/.test(U.siteUrl()) || /localhost|127\.0\.0\.1/.test(U.siteUrl()); };

  /* ---- SVG chart: line or bar, multi-series ---- */
  var COLORS = ['#0a3a9c', '#ffc107', '#c8102e', '#c8102e', '#5b84d6'];
  function niceTop(max) {
    var raw = Math.max(max, 1) * 1.05 / 5, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / mag;
    var nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10; return { step: nice * mag, top: nice * mag * 5 };
  }
  U.svgChart = function (c, W, H) {
    W = W || 640; H = H || 330;
    var m = { l: 52, r: 16, t: 40, b: 62 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    var all = [].concat.apply([], c.series.map(function (s) { return s.data; }));
    var nt = niceTop(Math.max.apply(null, all)), top = c.fixedMax || nt.top, step = c.fixedMax ? c.fixedMax / 5 : nt.step;
    var L = c.labels.length, o = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + E(c.title) + '" style="width:100%;height:auto;font-family:Arial,Helvetica,sans-serif;background:#fff">';
    o += '<text x="' + (W / 2) + '" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="#222">' + E(c.title) + '</text>';
    o += '<text x="6" y="34" font-size="11" fill="#555" text-anchor="start">' + E(c.unit || '') + '</text>';
    for (var i = 0; i <= 5; i++) {
      var y = m.t + ph - ph * i / 5, v = step * i;
      o += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y + '" y2="' + y + '" stroke="#ddd"/><text x="' + (m.l - 6) + '" y="' + (y + 4) + '" font-size="11" text-anchor="end" fill="#444">' + (Math.round(v * 100) / 100) + '</text>';
    }
    o += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (m.t + ph) + '" y2="' + (m.t + ph) + '" stroke="#333"/>';
    var bw = pw / L;
    c.labels.forEach(function (lb, i) { o += '<text x="' + (m.l + bw * i + bw / 2) + '" y="' + (m.t + ph + 16) + '" font-size="11" text-anchor="middle" fill="#333">' + E(lb) + '</text>'; });
    if (c.kind === 'bar') {
      var gw = bw * 0.72, sw = gw / c.series.length;
      c.series.forEach(function (s, si) {
        s.data.forEach(function (v, i) {
          var h = ph * v / top, x = m.l + bw * i + (bw - gw) / 2 + sw * si;
          o += '<rect x="' + x + '" y="' + (m.t + ph - h) + '" width="' + (sw - 2) + '" height="' + h + '" fill="' + COLORS[si % 5] + '"/>';
          if (L * c.series.length <= 12) { o += '<text x="' + (x + sw / 2 - 1) + '" y="' + (m.t + ph - h - 4) + '" font-size="10" text-anchor="middle" fill="#333">' + v + '</text>'; }
        });
      });
    } else {
      c.series.forEach(function (s, si) {
        var pts = s.data.map(function (v, i) { return [m.l + bw * i + bw / 2, m.t + ph - ph * v / top]; });
        o += '<polyline fill="none" stroke="' + COLORS[si % 5] + '" stroke-width="2.5" points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>';
        pts.forEach(function (p, i) { o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="' + COLORS[si % 5] + '"/>'; if (L <= 9) { o += '<text x="' + p[0] + '" y="' + (p[1] - 8) + '" font-size="10" text-anchor="middle" fill="#333">' + s.data[i] + '</text>'; } });
      });
    }
    var lx = m.l;
    c.series.forEach(function (s, si) {
      o += '<rect x="' + lx + '" y="' + (H - 22) + '" width="12" height="12" fill="' + COLORS[si % 5] + '"/><text x="' + (lx + 17) + '" y="' + (H - 12) + '" font-size="12" fill="#222">' + E(s.name) + '</text>';
      lx += 30 + s.name.length * 7;
    });
    return o + '</svg>';
  };

  /* ---- small badge helpers ---- */
  U.ring = function (p, label) { return '<div class="ring" style="--p:' + p + '"><b>' + E(label == null ? p + '%' : label) + '</b></div>'; };
  U.bar = function (p, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>'; };
  U.typeBars = function (st) {
    var keys = Object.keys(st); if (!keys.length) { return '<p class="muted">No scored answers yet.</p>'; }
    return keys.map(function (k) {
      var s = st[k], p = U.pct(s.ok, s.n);
      return '<div class="type-row"><span>' + E(G.TYPES[k] || k) + '</span>' + U.bar(p, p >= 70 ? 'ok' : p < 40 ? 'bad' : '') + '<b>' + s.ok + '/' + s.n + '</b></div>';
    }).join('');
  };
  U.recPct = function (r) { var x = r.rd || r.ls; return x ? U.pct(x.s, x.n) : null; };
})(window);
