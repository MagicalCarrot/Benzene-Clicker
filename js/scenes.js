/* Benzene Clicker — building scenes [v3]. Every building piles up its own way:
 * cursors orbit a ring, T-shirts hang on rails, iPads stack, blocks become a build,
 * integrals fill blackboards, formulas grow a honeycomb, and so on. No numbers in the picture.
 * Scenes grow a step (another orbit, another rail, another board) as you pass each star.
 * Scenes draw at most CAP pictures: past 30 copies the count keeps growing but more slowly (shown(n)),
 * and each star gives the pictures a richer colour (tier-1..5), so a big scene stays readable and light.
 * Pure string building, no DOM, so it can be tested in Node. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  var W = 240, H = 96, CAP = 60;

  function f1(x) { return Math.round(x * 10) / 10; }
  // pictures drawn for n copies: n up to 30, then 60 - 900/n (smooth, never above CAP)
  function shown(n) { return n <= 30 ? n : Math.min(CAP, Math.round(CAP - 900 / n)); }
  // cursor shells: [radius, glyph scale]; each holds as many as fit around it at ~11 px per full-size glyph
  var SHELLS = [[19, 0.8], [27, 0.66], [34, 0.55], [40, 0.46], [45, 0.38]];
  function shellCap(j) { return Math.floor(2 * Math.PI * SHELLS[j][0] / (11 * SHELLS[j][1])); }
  var CURSOR_CAP = SHELLS.reduce(function (a, _, j) { return a + shellCap(j); }, 0);
  // cursors: every copy up to 60, then CAP_C - (CAP_C - 60) * 60 / n (smooth, never above CAP_C)
  function shownCursor(n) { return n <= 60 ? n : Math.min(CURSOR_CAP, Math.round(CURSOR_CAP - (CURSOR_CAP - 60) * 60 / n)); }
  function shownFor(id, n) { return id === 'cursor' ? shownCursor(n) : shown(n); }
  // inner shell's turn time in seconds: quick with a few cursors, slower as they pile up
  function orbitSec(n) { return Math.round(6 * Math.sqrt(1 + n / 25)); }
  function stars(n) { var C = BZ.CONFIG, k = 0; for (var i = 0; i < C.stars.length; i++) if (n >= C.stars[i]) k++; return k; }

  // small glyphs, drawn around (0,0) at scale 1 ≈ 12 px
  var G = {
    cursor: '<path class="sf" d="M0 0v11l3-2.7 2.1 4.5 2-.9-2.1-4.4h4.2z"/>',
    shirt: '<path class="sf" d="M-3.5 1-7 3.2l1.4 2.9 1.8-.8V13h7.6V5.3l1.8.8L7 3.2 3.5 1c-.5 1.2-1.9 1.8-3.5 1.8S-3 2.2-3.5 1z"/>',
    block: '<path class="sg" d="M0-6.5 6.5-3 0 .5-6.5-3z"/><path class="sd" d="M-6.5-3 0 .5V7l-6.5-3.5z"/><path class="sb" d="M6.5-3 0 .5V7l6.5-3.5z"/>',
    hood: '<path class="sf" d="M-6 7V-6.5h12V7"/><path d="M-6-1h12M-3.5-1l.8-3.5h5.4l.8 3.5"/><path class="sa" d="M-3 2h6v3h-6z"/>',
    crack: '<path class="sf" d="M-6 7V-1l2.5-1.5V7M-1 7V-6h3.5V7M4 7V1h2v6"/><path d="M-7 7h14"/>',
    tank: '<path class="sf" d="M-6-3v8.5c0 1 2.7 1.8 6 1.8s6-.8 6-1.8V-3"/><ellipse class="sa" cx="0" cy="-3" rx="6" ry="1.8"/>'
  };
  function put(g, x, y, s, rot) {
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')' + (rot ? ' rotate(' + Math.round(rot) + ')' : '') + (s !== 1 ? ' scale(' + f1(s * 100) / 100 + ')' : '') + '">' + G[g] + '</g>';
  }
  function hex(cx, cy, r, cls) {
    var p = [];
    for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; p.push(f1(cx + r * Math.cos(a)) + ',' + f1(cy + r * Math.sin(a))); }
    return '<polygon class="' + (cls || 'sh') + '" points="' + p.join(' ') + '"/>';
  }
  // rows × cols grid that fits n cells of aspect a (w/h) into the box
  function grid(n, bw, bh, a, maxRows) {
    var best = null;
    for (var r = 1; r <= (maxRows || 6); r++) {
      var c = Math.ceil(n / r), sz = Math.min(bh / r, bw / (c * a));
      if (!best || sz > best.sz) best = { r: r, c: c, sz: sz };
    }
    return best;
  }

  var L = {
    cursor: function (n) { // flat shells around a small ring; outer shells hold smaller cursors, so more fit
      var cx = W / 2, cy = H / 2, o = [hex(cx, cy, 10, 'sring'), '<circle class="sline" cx="' + cx + '" cy="' + cy + '" r="5.5" fill="none"/>'];
      if (BZ.season === 'kekule') { // [v5] December: the inner orbit is Kekulé's snake biting its own tail
        var r0 = SHELLS[0][0], hx = cx + r0, hy = cy;
        o.push('<g class="orb orb0 snake"><circle cx="' + cx + '" cy="' + cy + '" r="' + r0 + '" fill="none" class="snake-body" stroke-dasharray="' + (2 * Math.PI * r0 - 9).toFixed(1) + ' 9" transform="rotate(4 ' + cx + ' ' + cy + ')"/>' +
          '<ellipse class="snake-head" cx="' + hx + '" cy="' + (hy - 3) + '" rx="3.6" ry="4.6"/><circle class="snake-eye" cx="' + (hx + 1.2) + '" cy="' + (hy - 4.5) + '" r=".9"/></g>');
      }
      var placed = 0;
      for (var j = 0; j < SHELLS.length && placed < n; j++) {
        var sh = SHELLS[j], k = Math.min(shellCap(j), n - placed), g = [];
        for (var i = 0; i < k; i++) {
          var t = 2 * Math.PI * i / k + j * 0.4, x = cx + sh[0] * Math.cos(t), y = cy + sh[0] * Math.sin(t);
          g.push(put('cursor', x, y, sh[1], t * 180 / Math.PI + 180 - 115));
        }
        o.push('<g class="orb orb' + j + '">' + g.join('') + '</g>');
        placed += k;
      }
      return o.join('');
    },
    tshirt: function (n, st) { // rails of shirts; one more rail per star (max 4)
      var rails = Math.min(4, Math.max(1, Math.ceil(n / 16), Math.min(st + 1, 4))), per = Math.ceil(n / rails), o = [];
      var gap = H / rails, s = Math.min(1.3, (gap - 5) / 14, (W - 24) / (per * 13)), step = (W - 24) / Math.max(1, per);
      for (var r = 0; r < rails; r++) {
        var y = 3 + r * gap, cnt = Math.min(per, n - r * per);
        o.push('<path class="sline" d="M8 ' + f1(y) + 'H' + (W - 8) + '"/>');
        for (var i = 0; i < cnt; i++) o.push(put('shirt', 16 + i * step + step / 2 - 6, y, s));
      }
      return o.join('');
    },
    ipad: function (n, st) { // stacks of tablets; stacks get taller with each star
      var cap = 6 + Math.min(st, 3), stacks = Math.ceil(n / cap), o = [];
      var sw = Math.min(30, (W - 16) / stacks - 3), sh = Math.min(8, 74 / cap);
      for (var k = 0; k < stacks; k++) {
        var x = 8 + k * ((W - 16) / stacks) + ((W - 16) / stacks - sw) / 2, cnt = Math.min(cap, n - k * cap);
        for (var i = 0; i < cnt; i++) o.push('<rect class="' + (i % 2 ? 'sf' : 'sf2') + '" x="' + f1(x) + '" y="' + f1(H - 6 - (i + 1) * sh) + '" width="' + f1(sw) + '" height="' + f1(sh * 0.86) + '" rx="1"/>');
      }
      return o.join('') + '<path class="sline" d="M6 ' + (H - 5) + 'H' + (W - 6) + '"/>';
    },
    minecraft: function (n) { // a stepped build
      var rows = Math.min(6, Math.max(1, Math.ceil(Math.sqrt(n / 3)))), base = Math.ceil((n + rows * (rows - 1)) / rows);
      var sz = Math.min(13, (H - 10) / (rows * 0.82), (W - 20) / base), o = [], left = n;
      for (var r = 0; r < rows && left > 0; r++) {
        var w = Math.min(base - 2 * r, left), x0 = W / 2 - (base - 2 * r) * sz / 2 + sz / 2;
        for (var i = 0; i < w; i++) o.push(put('block', x0 + i * sz, H - 9 - r * sz * 0.82, sz / 13));
        left -= w;
      }
      return o.join('');
    },
    dirole: function (n) { // blackboards of integrals
      var per = 12, boards = Math.ceil(n / per), bw = Math.min(80, (W - 12) / boards - 4), bh = H - 12, o = [];
      var fs = Math.min(15, bw / 4.6), cols = 4, rowsB = 3;
      for (var b = 0; b < boards; b++) {
        var x = 6 + b * (bw + 4) + ((W - 12) - boards * (bw + 4)) / 2, cnt = Math.min(per, n - b * per);
        o.push('<rect class="sboard" x="' + f1(x) + '" y="6" width="' + f1(bw) + '" height="' + bh + '" rx="2"/>');
        for (var i = 0; i < cnt; i++) {
          var cx = x + (i % cols + 0.5) * bw / cols, cy = 6 + (Math.floor(i / cols) + 0.75) * bh / rowsB;
          o.push('<text class="schalk" x="' + f1(cx) + '" y="' + f1(cy) + '" font-size="' + f1(fs) + '">∫</text>');
        }
      }
      return o.join('');
    },
    formula: function (n) { // a honeycomb growing outward
      var r = Math.max(4, Math.min(11, Math.sqrt(W * H * 0.45 / (n * 2.6)))), d = r * Math.sqrt(3), cells = [];
      var R = Math.ceil(Math.max(W, H) / d) + 1;
      for (var q = -R; q <= R; q++) for (var rr = -R; rr <= R; rr++) {
        var x = W / 2 + d * (q + rr / 2), y = H / 2 + 1.5 * r * rr;
        if (x < r || x > W - r || y < r - 1 || y > H - r + 1) continue;
        cells.push([Math.pow((x - W / 2) / 1.6, 2) + Math.pow(y - H / 2, 2), x, y]);
      }
      cells.sort(function (a, b) { return a[0] - b[0]; });
      return cells.slice(0, n).map(function (c) { return hex(c[1], c[2], r - 0.6); }).join('');
    },
    hood: function (n) { return gridOf('hood', n, 1, 4); },
    cracking: function (n) { return gridOf('crack', n, 1, 4); },
    refinery: function (n) { return gridOf('tank', n, 1, 4); },
    column: function (n, st) { // a skyline of columns, taller with each star
      var cap = 4 + Math.min(st, 3), cols = Math.ceil(n / cap), o = [];
      var cw = Math.min(16, (W - 16) / cols - 3), seg = Math.min(12, (H - 12) / cap);
      for (var k = 0; k < cols; k++) {
        var x = 8 + k * ((W - 16) / cols) + ((W - 16) / cols - cw) / 2, cnt = Math.min(cap, n - k * cap), h = cnt * seg;
        o.push('<rect class="sf" x="' + f1(x) + '" y="' + f1(H - 6 - h) + '" width="' + f1(cw) + '" height="' + f1(h) + '" rx="' + f1(cw / 2) + '"/>');
        for (var i = 1; i < cnt; i++) o.push('<path class="sline" d="M' + f1(x) + ' ' + f1(H - 6 - i * seg) + 'h' + f1(cw) + '"/>');
      }
      return o.join('') + '<path class="sline" d="M6 ' + (H - 5) + 'H' + (W - 6) + '"/>';
    }
  };
  function gridOf(g, n, a, maxRows) {
    var gr = grid(n, W - 16, H - 8, a, maxRows), s = Math.min(1.6, gr.sz / 15), o = [];
    var cw = (W - 16) / gr.c, rh = (H - 8) / gr.r;
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / gr.c), c = i % gr.c;
      o.push(put(g, 8 + c * cw + cw / 2, 4 + (gr.r - 1 - r) * rh + rh / 2, s));
    }
    return o.join('');
  }

  // Returns the inner markup of a 320×64 scene for `n` copies of building `id`.
  function scene(id, n) {
    n = Math.max(0, Math.floor(n || 0));
    if (!n || !L[id]) return '';
    return L[id](shownFor(id, n), stars(n));
  }
  function svg(id, n) {
    var inner = scene(id, n);
    return inner ? '<svg class="scene-svg tier-' + stars(Math.floor(n || 0)) + '"' + (id === 'cursor' ? ' style="--orb:' + orbitSec(n) + 's"' : '') + ' viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + inner + '</svg>' : '';
  }
    // what a scene depends on: redraw only when this changes
  function key(id, n) { return shownFor(id, n) + '|' + stars(n) + (id === 'cursor' ? '|' + orbitSec(n) + '|' + (BZ.season || '') : ''); }
  BZ.Scenes = { scene: scene, svg: svg, shown: shown, shownFor: shownFor, orbitSec: orbitSec, key: key, W: W, H: H, CAP: CAP, CURSOR_CAP: CURSOR_CAP };
})(typeof window !== 'undefined' ? window : globalThis);
