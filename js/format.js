/* Number formatting for very large values (up to ~1.8e308). */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});

  var SMALL = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
  var UNITS = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'O', 'N'];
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
    if (d) return d + 'd ' + h + 'h';
    if (h) return h + 'h ' + m + 'm';
    if (m) return m + 'm ' + s + 's';
    return s + 's';
  };

  BZ.fmtPct = function (x) { return BZ.fmt(x * 100, { small: 1 }) + '%'; };
})(typeof window !== 'undefined' ? window : globalThis);
