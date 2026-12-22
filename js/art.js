/* Benzene Clicker — drawn art: a 24px line icon set and molecule drawings (Kekulé structures).
 * No emoji. Icons use currentColor so each layer can tint them. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});

  /* ---------------- icons (24×24, stroke 1.7, round caps) ---------------- */
  var HEX = 'M12 3.5 19.4 7.75v8.5L12 20.5l-7.4-4.25v-8.5z';
  var P = {
    cursor: '<path d="M6 3v15l4-3.6 2.8 6 2.6-1.2-2.8-5.8H18z"/>',
    tshirt: '<path d="M8.5 3.5 4 6.2l1.8 3.8 2.4-1V20.5h7.6V9l2.4 1L20 6.2l-4.5-2.7c-.6 1.6-1.9 2.4-3.5 2.4s-2.9-.8-3.5-2.4z"/>',
    ipad: '<rect x="5.5" y="2.5" width="13" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
    minecraft: '<path d="M5 20 15.5 9.5"/><path d="M8.5 4.5c4-1.6 8.6-.6 11 3.6-1.3-.2-2.7.1-3.9.9L12 5.4c-1-.6-2.2-.9-3.5-.9z"/>',
    dirole: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M14.5 6.5c-1.6-.4-2.4.4-2.5 2l-.3 7c-.1 1.7-.9 2.4-2.6 2"/>',
    formula: '<path d="' + HEX + '"/><path d="M12 6.6 17 9.5M17 14.5 12 17.4M7 14.5V9.5"/>',
    goggles: '<path d="M3 10.5c0-1.4 1.1-2.5 2.5-2.5h13c1.4 0 2.5 1.1 2.5 2.5v2c0 1.9-1.6 3.5-3.5 3.5h-1.7c-1.1 0-2-.6-2.5-1.5l-.3-.6c-.4-.7-1.6-.7-2 0l-.3.6c-.5.9-1.4 1.5-2.5 1.5H6.5C4.6 16 3 14.4 3 12.5z"/><path d="M3 11H1.5M21 11h1.5"/>',
    condenser: '<rect x="9" y="2.5" width="6" height="19" rx="3"/><path d="M12 5v14M9 8.5 6 7.5M15 15.5l3 1"/><path d="M10.5 9.5c1 .8 2 .8 3 0M10.5 13c1 .8 2 .8 3 0"/>',
    zeolite: '<path d="M12 3 19.8 7.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="9" r="1.6"/><circle cx="8.6" cy="14" r="1.6"/><circle cx="15.4" cy="14" r="1.6"/>',
    pipeline: '<path d="M2.5 9h7a3 3 0 0 1 3 3v0a3 3 0 0 0 3 3h6"/><path d="M2.5 13h7M12.5 15.5V12M21.5 11h-6"/><path d="M5 7.5v7M18.5 9.5v7"/>',
    hood: '<path d="M4 21V4.5c0-.8.7-1.5 1.5-1.5h13c.8 0 1.5.7 1.5 1.5V21"/><path d="M4 11h16M7.5 11l1-4h7l1 4M9 15.5h6"/>',
    column: '<rect x="8.5" y="2.5" width="7" height="19" rx="3.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h7M15.5 5H19v5"/>',
    cracking: '<path d="M3 21h18M5 21V10l3-2v13M11 21V5h4v16M17 21v-8h2.5v8"/><path d="M13 5c0-1.5 1-2.5 2.6-2.5"/>',
    refinery: '<ellipse cx="8.5" cy="9" rx="5" ry="2"/><path d="M3.5 9v10c0 1.1 2.2 2 5 2s5-.9 5-2V9"/><ellipse cx="17" cy="13" rx="3.5" ry="1.5"/><path d="M13.5 13v6c0 .8 1.6 1.5 3.5 1.5s3.5-.7 3.5-1.5v-6"/>',
    cola: '<path d="M10 2.5h4M10.4 2.5v3.2c0 1-2.4 2.3-2.4 4.6V20c0 .8.7 1.5 1.5 1.5h5c.8 0 1.5-.7 1.5-1.5v-9.7c0-2.3-2.4-3.6-2.4-4.6V2.5"/><path d="M8 12.5h8"/>',
    eye: '<path d="M2.5 12c2.6-4.5 6-6.5 9.5-6.5s6.9 2 9.5 6.5c-2.6 4.5-6 6.5-9.5 6.5S5.1 16.5 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    bamboo: '<path d="M10 21V3M8.6 9h2.8M8.6 15h2.8"/><path d="M10 9c2.5-2.6 5.5-3.3 9-2.6-1.4 2.8-4.6 3.9-9 2.6z"/>',
    ring: '<path d="M12 4 18.9 8v8L12 20l-6.9-4V8z"/><path d="M12 8.2 15.6 10.3v3.4L12 15.8l-3.6-2.1v-3.4z"/>',
    robot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.5M9.5 13h0M14.5 13h0M9.5 16.5h5"/><circle cx="12" cy="4" r="1"/>',
    notebook: '<rect x="5.5" y="3" width="14" height="18" rx="2"/><path d="M3.5 7h3M3.5 12h3M3.5 17h3M10 8h6M10 12h4"/>',
    flask: '<path d="M9.5 3h5M10.3 3v6L5.2 18.5c-.6 1.2.2 2.5 1.6 2.5h10.4c1.4 0 2.2-1.3 1.6-2.5L13.7 9V3"/><path d="M7.4 14.5h9.2"/>',
    golden: '<path d="' + HEX + '"/><circle cx="12" cy="12" r="3.6"/>',
    store: '<path d="M4 9.5h16l-1.2 10a1.6 1.6 0 0 1-1.6 1.5H6.8a1.6 1.6 0 0 1-1.6-1.5z"/><path d="M8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5"/>',
    panda: '<circle cx="12" cy="13" r="7"/><circle cx="6" cy="6.5" r="2.2"/><circle cx="18" cy="6.5" r="2.2"/><path d="M9 12.5h0M15 12.5h0M10.8 16h2.4"/>',
    lab: '<path d="M8 4 12 6.3v4.6L8 13.2 4 10.9V6.3z"/><path d="M16 10.8l4 2.3v4.6l-4 2.3-4-2.3v-4.6z"/><path d="M12 10.9v2.2"/>',
    exam: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 15.5h6M9.5 19h3"/>',
    trophy: '<circle cx="12" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="12" cy="19" r="2"/><path d="M12 7v10M10.4 6.2 7.4 10.6M13.6 6.2l3 4.4"/>',
    stats: '<path d="M4 20V4M4 20h16"/><path d="M7.5 15.5 11 11l3 2.5 5-6.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>',
    keyboard: '<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M6 10.5h0M9 10.5h0M12 10.5h0M15 10.5h0M18 10.5h0M7.5 14h9"/>',
    coat: '<path d="M9 3.5 12 6l3-2.5 4.5 2.5L18 21H6L4.5 6z"/><path d="M12 6v15M9 3.5 10.5 10 12 6M15 3.5 13.5 10 12 6"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 18.5h19"/>',
    dsrole: '<path d="M4 20V5l15 15z"/><path d="M8 16v-4l4 4z"/>',
    miner4d: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
    machine: '<circle cx="9" cy="10" r="4"/><circle cx="17" cy="16" r="3"/><path d="M9 4v2M9 14v2M3 10h2M13 10h2M17 11.5v1M17 19.5v1"/>',
    mock: '<path d="M6 3h12v18H6z"/><path d="M9 14.5 11.2 8l2.3 6.5M9.8 12.5h2.9M15 9v3M13.5 10.5h3"/>',
    chemlab: '<path d="M8 3v7l-4 8.5c-.5 1.2.3 2.5 1.6 2.5h6.8"/><path d="M6.5 3H10"/><circle cx="17" cy="16" r="4"/><path d="M17 12V9"/>',
    eyepp: '<path d="M2.5 12c2.2-3.8 5.1-5.5 8-5.5 2.4 0 4.8 1.1 7 3.4M2.5 12c2.2 3.8 5.1 5.5 8 5.5"/><circle cx="10.5" cy="12" r="2.5"/><path d="M18.5 13v6M15.5 16h6"/>',
    catalyst: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/><circle cx="12" cy="12" r="2.2"/>',
    snack: '<path d="M12 8c-1-2.5-3-3-3-3M12 8c4-2.5 8 0 8 5 0 4-3 7-5 7-1 0-2-.6-3-.6S10 20 9 20c-2 0-5-3-5-7 0-5 4-7.5 8-5z"/>',
    oreo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><path d="M12 7v10M7 12h10"/>',
    torch: '<path d="M9 10h6l-1 11h-4z"/><path d="M8 10h8l1-4H7z"/><path d="M12 2.5v1.5M7.5 3.5l1 1M16.5 3.5l-1 1"/>',
    heated: '<path d="M5 3v13l3.5-3 2.5 5.5 2.3-1-2.5-5.3H15z"/><path d="M18 21c-1.8 0-3-1.3-3-3 0-2 2-2.5 2-4.5 1.5 1 3.5 2.7 3.5 4.8 0 1.5-1.1 2.7-2.5 2.7z"/>',
    crystal: '<path d="M12 2.5 19 7v10l-7 4.5L5 17V7z"/><path d="M5 7l7 4.5L19 7M12 11.5v10"/>',
    warn: '<path d="M12 3.5 21.5 20h-19z"/><path d="M12 9.5v5M12 17.5h0"/>',
    bolt: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
    spark: '<path d="M12 3c.6 4.8 2.2 6.4 7 7-4.8.6-6.4 2.2-7 7-.6-4.8-2.2-6.4-7-7 4.8-.6 6.4-2.2 7-7z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
    more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.7 7.7 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    folder: '<path d="M3.5 6.5h6l2 2h9v10h-17z"/><path d="M12 11v5M9.5 13.5h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.6M12 16.8h0"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.ring) + '</svg>';
  }

  /* ---------------- molecule geometry ---------------- */
  var S3 = Math.sqrt(3);
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]; // board slots 1..6
  // [v4] slots 7..18: the outer ring of the 19-hexagon board (circumcoronene), corner and edge positions in turn
  var OUTER = [];
  for (var di = 0; di < 6; di++) {
    var d0 = DIRS[di], d1 = DIRS[(di + 1) % 6];
    OUTER.push([2 * d0[0], 2 * d0[1]], [d0[0] + d1[0], d0[1] + d1[1]]);
  }
  // [v5] slots 19..36: the third ring (circumcircumcoronene, 37 hexagons): for each direction the corner, then the two edge cells
  for (var dj = 0; dj < 6; dj++) {
    var e0 = DIRS[dj], e1 = DIRS[(dj + 1) % 6];
    OUTER.push([3 * e0[0], 3 * e0[1]], [2 * e0[0] + e1[0], 2 * e0[1] + e1[1]], [e0[0] + 2 * e1[0], e0[1] + 2 * e1[1]]);
  }
  function slotHex(i) { return i === 0 ? [0, 0] : i <= 6 ? DIRS[i - 1] : OUTER[i - 7]; }
  function center(h, R) { return [R * S3 * (h[0] + h[1] / 2), R * 1.5 * h[1]]; }
  function hexVerts(h, R) {
    var c = center(h, R), out = [];
    for (var k = 0; k < 6; k++) { var a = (-90 + 60 * k) * Math.PI / 180; out.push([c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]); }
    return out;
  }
  function key(p) { return Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100); }

  var cache = {};
  // Atoms, bonds and up to two Kekulé structures (perfect matchings) for a set of board slots.
  function geometry(slots, R) {
    var ck = slots.slice().sort().join() + '|' + R;
    if (cache[ck]) return cache[ck];
    var V = {}, pos = {}, E = {}, hexes = slots.map(slotHex);
    hexes.forEach(function (h) {
      var vs = hexVerts(h, R), ks = vs.map(key);
      ks.forEach(function (k, i) { if (!V[k]) { V[k] = {}; pos[k] = vs[i]; } });
      for (var i = 0; i < 6; i++) {
        var a = ks[i], b = ks[(i + 1) % 6], ek = a < b ? a + '|' + b : b + '|' + a;
        (E[ek] = E[ek] || []).push(center(h, R));
        V[a][b] = V[b][a] = true;
      }
    });
    // Kekulé structures: one perfect matching (augmenting paths, fast for any size), and a second one made by
    // flipping a ring whose three double bonds alternate (the other resonance structure)
    var verts = Object.keys(V).sort(), res = [];
    var mt = perfectMatching(V, verts);
    if (mt) {
      var m1 = {}; verts.forEach(function (v) { var w = mt[v]; if (v < w) m1[v + '|' + w] = true; });
      res.push(Object.keys(m1).sort());
      var ringsK = hexes.map(function (h) { return hexVerts(h, R).map(key); });
      for (var ri = 0; ri < ringsK.length; ri++) {
        var rk = ringsK[ri], e = []; for (var q = 0; q < 6; q++) { var a1 = rk[q], b1 = rk[(q + 1) % 6]; e.push(a1 < b1 ? a1 + '|' + b1 : b1 + '|' + a1); }
        var par = [0, 1].filter(function (o) { return m1[e[o]] && m1[e[o + 2]] && m1[e[o + 4]]; });
        if (par.length) {
          var m2 = Object.assign({}, m1), o2 = par[0];
          [0, 2, 4].forEach(function (z) { delete m2[e[o2 + z]]; m2[e[(o2 + z + 1) % 6]] = true; });
          res.push(Object.keys(m2).sort()); break;
        }
      }
    }
    var H = {};
    verts.forEach(function (v) {
      var nb = Object.keys(V[v]);
      if (nb.length !== 2) return;
      var p = pos[v], nx = (pos[nb[0]][0] + pos[nb[1]][0]) / 2, ny = (pos[nb[0]][1] + pos[nb[1]][1]) / 2;
      var dx = p[0] - nx, dy = p[1] - ny, L = Math.hypot(dx, dy);
      H[v] = [p[0] + dx / L * R * 0.95, p[1] + dy / L * R * 0.95];
    });
    return (cache[ck] = { V: V, pos: pos, E: E, H: H, kekule: res, R: R });
  }

  // perfect matching of a benzenoid graph (always bipartite): Kuhn's augmenting paths. Returns partner map or null.
  function perfectMatching(V, verts, skip) {
    var col = {}, left = [];
    verts.forEach(function (s0) {
      if (skip && skip[s0] || s0 in col) return;
      col[s0] = 0; var st = [s0];
      while (st.length) { var v = st.pop(); for (var w in V[v]) if (!(skip && skip[w]) && !(w in col)) { col[w] = 1 - col[v]; st.push(w); } }
    });
    var free = verts.filter(function (v) { return !(skip && skip[v]); });
    if (free.length % 2) return null;
    free.forEach(function (v) { if (col[v] === 0) left.push(v); });
    if (left.length * 2 !== free.length) return null;
    var mate = {};
    function aug(v, seen) {
      for (var w in V[v]) {
        if (skip && skip[w] || seen[w]) continue;
        seen[w] = true;
        if (!(w in mate) || aug(mate[w], seen)) { mate[w] = v; mate[v] = w; return true; }
      }
      return false;
    }
    for (var i = 0; i < left.length; i++) if (!aug(left[i], {})) return null;
    return mate;
  }
  // [v4] Clar sextets: the most rings you can circle (no two sharing a carbon) so that the carbons left over
  // still pair up into double bonds (a perfect matching). Returns { count, slots } for the best choice.
  var clarCache = {};
  function clar(slots) {
    var ck = slots.slice().sort().join();
    if (clarCache[ck]) return clarCache[ck];
    var g = geometry(slots, 30), verts = Object.keys(g.V), n = slots.length;
    var ringV = slots.map(function (sl) { return hexVerts(slotHex(sl), 30).map(key); });
    var best = { count: 0, slots: [] }, used = {}, pick = [];
    (function rec(i) {
      if (pick.length + (n - i) <= best.count) return;            // cannot beat the best any more
      if (i === n) { if (pick.length > best.count && perfectMatching(g.V, verts, used)) best = { count: pick.length, slots: pick.slice() }; return; }
      if (ringV[i].every(function (v) { return !used[v]; })) {    // circle ring i
        ringV[i].forEach(function (v) { used[v] = true; }); pick.push(slots[i]);
        if (perfectMatching(g.V, verts, used)) rec(i + 1);          // only if the rest can still pair up
        pick.pop(); ringV[i].forEach(function (v) { delete used[v]; });
      }
      rec(i + 1);
    })(0);
    return (clarCache[ck] = best);
  }

  // smallest enclosing circle [x, y, r] of a point list (incremental, exact; fine for a few dozen points)
  function minCircle(P) {
    function c2(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2]; }
    function c3(a, b, c) {
      var d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
      if (Math.abs(d) < 1e-12) return null;
      var a2 = a[0] * a[0] + a[1] * a[1], b2 = b[0] * b[0] + b[1] * b[1], c2s = c[0] * c[0] + c[1] * c[1];
      var x = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2s * (a[1] - b[1])) / d, y = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2s * (b[0] - a[0])) / d;
      return [x, y, Math.hypot(a[0] - x, a[1] - y)];
    }
    function inside(c, p) { return c && Math.hypot(p[0] - c[0], p[1] - c[1]) <= c[2] + 1e-7; }
    var c = null;
    for (var i = 0; i < P.length; i++) {
      if (inside(c, P[i])) continue;
      c = [P[i][0], P[i][1], 0];
      for (var j = 0; j < i; j++) {
        if (inside(c, P[j])) continue;
        c = c2(P[i], P[j]);
        for (var k = 0; k < j; k++) if (!inside(c, P[k])) c = c3(P[i], P[j], P[k]) || c;
      }
    }
    return c || [0, 0, 0];
  }

  function f1(x) { return Math.round(x * 10) / 10; }
  function shrink(a, b, t) { return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]]; }
  function line(a, b, cls) { return '<line' + (cls ? ' class="' + cls + '"' : '') + ' x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '"/>'; }

  // Returns { svg, inner, dbl: [[x1,y1,x2,y2],...] (double bonds, for hit tests; one list per structure with opts.both), box }
  function molecule(slots, opts) {
    opts = opts || {};
    var R = opts.R || 30, labels = !!opts.labels, g = geometry(slots, R);
    // [v5] opts.aza: corners [slot, k] where N takes the place of CH (drawn as N, with no H)
    var NK = {}; (opts.aza || []).forEach(function (a) { var p = hexVerts(slotHex(a[0]), R)[a[1]]; if (p) NK[key(p)] = true; });
    // opts.both: draw both Kekulé structures (classes k0 / k1) so CSS can crossfade between them
    var sets = (opts.both ? [0, 1] : [opts.res || 0]).map(function (r) {
      var mm = g.kekule[r % Math.max(1, g.kekule.length)] || [], o = {};
      mm.forEach(function (e) { o[e] = true; });
      return o;
    });
    var pts = Object.keys(g.pos).map(function (k) { return g.pos[k]; });
    if (labels) for (var hk in g.H) if (!NK[hk]) pts.push(g.H[hk]);
    var pad = opts.pad != null ? opts.pad : (labels ? R * 0.55 : R * 0.35);
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    var out = [], dbl = [[], []], hl = opts.highlight || [];
    hl.forEach(function (i) {
      out.push('<polygon class="mol-hl" points="' + hexVerts(slotHex(i), R).map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' ') + '"/>');
    });
    var lt = labels ? 0.22 : 0;
    for (var ek in g.E) {
      var ab = ek.split('|'), a = g.pos[ab[0]], b = g.pos[ab[1]];
      var s1 = labels ? shrink(a, b, lt) : [a, b];
      out.push(line(s1[0], s1[1], 'b1'));
      for (var si = 0; si < sets.length; si++) {
        if (!sets[si][ek]) continue;
        var c = g.E[ek][0], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        var dx = c[0] - mx, dy = c[1] - my, L = Math.hypot(dx, dy), off = R * (labels ? 0.17 : 0.2);
        var s2 = shrink(a, b, labels ? 0.3 : 0.2);
        var p1 = [s2[0][0] + dx / L * off, s2[0][1] + dy / L * off], p2 = [s2[1][0] + dx / L * off, s2[1][1] + dy / L * off];
        out.push(line(p1, p2, 'b2' + (opts.both ? ' k' + si : '')));
        dbl[si].push([a[0], a[1], b[0], b[1]]);
      }
    }
    if (labels) {
      for (var vk in g.H) { if (NK[vk]) continue; var sh = shrink(g.pos[vk], g.H[vk], 0.27); out.push(line(sh[0], sh[1], 'ch')); }
      for (var ck in g.pos) out.push('<text class="' + (NK[ck] ? 'atom-n' : 'atom-c') + '" x="' + f1(g.pos[ck][0]) + '" y="' + f1(g.pos[ck][1]) + '">' + (NK[ck] ? 'N' : 'C') + '</text>');
      for (var hk2 in g.H) if (!NK[hk2]) out.push('<text class="atom-h" x="' + f1(g.H[hk2][0]) + '" y="' + f1(g.H[hk2][1]) + '">H</text>');
    } else for (var nk in NK) if (g.pos[nk]) out.push('<circle class="atom-n-bg" cx="' + f1(g.pos[nk][0]) + '" cy="' + f1(g.pos[nk][1]) + '" r="' + f1(R * 0.3) + '"/><text class="atom-n" x="' + f1(g.pos[nk][0]) + '" y="' + f1(g.pos[nk][1]) + '">N</text>');
    // centre of the carbon skeleton and its in-plane rotation symmetry (the smallest angle that maps it onto itself)
    var C0 = Object.keys(g.pos).map(function (k) { return g.pos[k]; }), cx = 0, cy = 0;
    C0.forEach(function (p) { cx += p[0] / C0.length; cy += p[1] / C0.length; });
    var symStep = 360;
    for (var kk = 1; kk < 6; kk++) {
      if (6 % kk) continue;
      var a = kk * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a);
      var fits = C0.every(function (p) {
        var x = cx + (p[0] - cx) * ca - (p[1] - cy) * sa, y = cy + (p[0] - cx) * sa + (p[1] - cy) * ca;
        return C0.some(function (q) { return Math.abs(q[0] - x) < R * 0.05 && Math.abs(q[1] - y) < R * 0.05; });
      });
      if (fits) { symStep = kk * 60; break; }
    }
    // [v4] A molecule with no rotation symmetry (phenanthrene, benzo[e]pyrene C20H12, benzo[ghi]perylene, the outer-ring
    // molecules) has no symmetric centre, and the atom average sits visibly to one side. Spin it about the centre of its
    // central hexagon: the ring nearest the middle of the smallest circle around everything drawn.
    if (symStep === 360) {
      var mc = minCircle(pts), bd = Infinity;
      slots.forEach(function (k) { var c = center(slotHex(k), R), d = Math.hypot(c[0] - mc[0], c[1] - mc[1]); if (d < bd - 1e-9) { bd = d; cx = c[0]; cy = c[1]; } });
    }
    if (opts.centered) { // a square box around the centre, big enough for any rotation
      var rr = 0;
      pts.forEach(function (p) { rr = Math.max(rr, Math.hypot(p[0] - cx, p[1] - cy)); });
      rr += pad; x0 = cx - rr; y0 = cy - rr; x1 = cx + rr; y1 = cy + rr;
    }
    var vb = [f1(x0), f1(y0), f1(x1 - x0), f1(y1 - y0)];
    return {
      centre: [cx, cy], symStep: symStep,
      svg: '<svg class="mol ' + (opts.cls || '') + '" viewBox="' + vb.join(' ') + '" aria-hidden="true">' + out.join('') + '</svg>',
      inner: out.join(''), dbl: opts.both ? dbl : dbl[0], box: vb, kekuleCount: g.kekule.length
    };
  }

  // The fusion board: seven hexagon slots, filled ones drawn as the molecule.
  function boardCells(R, n) {
    var out = [];
    for (var i = 0; i < (n || 7); i++) out.push({ slot: i, c: center(slotHex(i), R), pts: hexVerts(slotHex(i), R) });
    return out;
  }

  BZ.Art = { icon: icon, molecule: molecule, geometry: geometry, clar: clar, minCircle: minCircle, boardCells: boardCells, slotHex: slotHex, hexVerts: hexVerts, center: center };
})(typeof window !== 'undefined' ? window : globalThis);
