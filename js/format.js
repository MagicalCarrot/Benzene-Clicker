/* Number formatting for very large values (up to ~1.8e308). */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});

  var SMALL = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
  var UNITS = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'O', 'N'];
  var CJK = ['', '萬', '億', '兆', '京', '垓', '秭', '穰', '溝', '澗', '正', '載', '極'];
  var TENS = ['', 'Dc', 'Vg', 'Tg', 'Qag', 'Qig', 'Sxg', 'Spg', 'Ocg', 'Nog', 'Ce'];

  // Suffix for 10^(3k+3): k = 0 → K, 1 → M, … k is also the "-illion" index (M = 1).
  // Past No(nillion) we build Latin-style names: Dc, UDc, DDc … Vg … up to 10^300.
  function suffix(k) {
    if (k < SMALL.length - 1) return SMALL[k + 1];
    if (k >= 100) return null;
    return UNITS[k % 10] + TENS[Math.floor(k / 10)];
  }

  function trim(x, digits) {
    var s = x.toFixed(digits);
    if (s.indexOf('.') >= 0) s = s.replace(/\.?0+$/, '');
    return s;
  }

  BZ.fmt = function (x, opts) {
    opts = opts || {};
    var notation = opts.notation || (BZ.fmt.notation || 'short');
    if (x === Infinity) return '∞';
    if (typeof x !== 'number' || isNaN(x)) return '0';
    var neg = x < 0; if (neg) x = -x;
    var out;
    if (x < 1000) {
      out = x < 10 && opts.decimals !== 0 && x % 1 !== 0 ? trim(x, opts.small != null ? opts.small : 1) : String(Math.floor(x));
    } else if (x < 1e6 && !opts.compact) {
      out = Math.floor(x).toLocaleString('en-US');
    } else if (notation === 'sci') {
      var e = Math.floor(Math.log10(x));
      var m = x / Math.pow(10, e);
      if (m >= 9.995) { m /= 10; e += 1; }
      out = m.toFixed(2) + 'e' + e;
    } else if (notation === 'eng') { // [v4] engineering: exponent a multiple of 3
      var e3 = Math.floor(Math.log10(x) / 3) * 3, m3 = x / Math.pow(10, e3);
      if (m3 >= 999.995) { m3 /= 1000; e3 += 3; }
      out = (m3 < 10 ? m3.toFixed(2) : m3 < 100 ? m3.toFixed(1) : m3.toFixed(0)) + 'e' + e3;
    } else if (notation === 'cjk') { // [v4] myriads: 萬 10^4, 億 10^8, 兆 10^12 ... 極 10^48, then scientific
      var e4 = Math.floor(Math.log10(x) / 4), u = CJK[e4];
      if (!u) { var e5 = Math.floor(Math.log10(x)); out = (x / Math.pow(10, e5)).toFixed(2) + 'e' + e5; }
      else {
        var m4 = x / Math.pow(10, e4 * 4);
        if (m4 >= 9999.5 && CJK[e4 + 1]) { m4 /= 1e4; u = CJK[e4 + 1]; }
        out = (m4 < 10 ? m4.toFixed(2) : m4 < 100 ? m4.toFixed(1) : m4.toFixed(0)) + u;
      }
    } else {
      var k = Math.floor(Math.log10(x) / 3) - 1; // 1e3 → 0
      var sfx = suffix(k);
      if (sfx === null) {
        var e2 = Math.floor(Math.log10(x));
        out = (x / Math.pow(10, e2)).toFixed(2) + 'e' + e2;
      } else {
        var v = x / Math.pow(10, (k + 1) * 3);
        if (v >= 999.995) { k += 1; v /= 1000; sfx = suffix(k) || sfx; }
        out = (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + ' ' + sfx;
      }
    }
    return (neg ? '-' : '') + out;
  };

  BZ.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600),
        m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var U = BZ.I18N && BZ.I18N.units ? BZ.I18N.units() : ['d', 'h', 'm', 's', ' '];   // [v5.5] 1m 30s, 1分30秒, 1分30秒
    if (d) return d + U[0] + U[4] + h + U[1];
    if (h) return h + U[1] + U[4] + m + U[2];
    if (m) return m + U[2] + U[4] + s + U[3];
    return s + U[3];
  };

  BZ.fmtPct = function (x) { return BZ.fmt(x * 100, { small: 1 }) + '%'; };
})(typeof window !== 'undefined' ? window : globalThis);
