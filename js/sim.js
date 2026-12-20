/* Benzene Clicker — balance simulator [v4].
 * A bot player for one ascension, used by debug.html's Balance lab and by the tests.
 * It clicks, catches about half the golden benzene, smart-buys every second, prestiges as soon as it can,
 * spends eyes cheapest-first, and fuses rings along the default route. No DOM access.
 * [v5] opts.ascensions > 1 keeps going: after each ascend it buys Lattice nodes and pandas cheapest first
 * and fuses the outer ring, and it records each ascension's length plus the crystals and rings left unspent. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  var C = BZ.CONFIG, E = BZ.Engine;

  function rng(seed) { var x = seed || 1; return function () { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }

  function spendEyes(s) {
    for (var k = 0; k < 400; k++) {
      var pick = null, pc = Infinity;
      C.daniel.forEach(function (dd) {
        if ((s.daniel[dd.id] || 0) >= dd.max) return;
        if (dd.boosts && !(s.items[dd.boosts] || s.prestigeAsc > 0)) return;
        var c = E.danielCost(s, dd.id);
        if (c <= s.eyes && c < pc) { pc = c; pick = dd.id; }
      });
      if (!pick || !E.buyDaniel(s, pick)) break;
    }
  }
  function fuseRoute(s) {
    for (var i = 0; i < C.defaultRoute.length; i++) {
      var step = C.defaultRoute[i].filter(function (x) { return s.fusion.slots.indexOf(x) < 0; });
      if (!step.length) continue;
      if (!E.fuse(s, step)) return;
    }
    // [v5] outer ring: one hexagon at a time, or a pair when a single one would leave a radical
    for (var g = 0; g < 40 && E.outerOpen(s); g++) {
      var did = false, q, a, b, top = E.outer2Open(s) ? 36 : 18;
      for (q = 7; q <= top && !did; q++) if (s.fusion.slots.indexOf(q) < 0 && E.fuse(s, [q])) did = true;
      for (a = 7; a <= top && !did; a++) for (b = a + 1; b <= top && !did; b++)
        if (s.fusion.slots.indexOf(a) < 0 && s.fusion.slots.indexOf(b) < 0 && E.fuse(s, [a, b])) did = true;
      if (!did) break;
    }
  }
  function spendCrystals(s) {
    for (var k = 0; k < 50; k++) {
      var best = null;
      // one-off nodes first, cheapest first (it saves up for them); Annealing only once nothing else is left to buy
      var bc = Infinity, open = C.lattice.filter(function (n) { return !n.repeat && !s.lattice[n.id] && !n.future && (n.tier !== 2 || E.tier2Open(s)); });
      (open.length ? open : C.lattice.filter(function (n) { return n.repeat; })).forEach(function (n) { var c = E.nodeCost(s, n.id); if (c < bc) { bc = c; best = n; } });
      if (!best || bc > s.crystals || !E.buyNode(s, best.id)) break;
    }
  }
  function spendBamboo(s) {
    for (var k = 0; k < 50; k++) {
      var pick = null, pc = Infinity;
      ['redPanda', 'torch', 'heated', 'snack', 'oreo'].forEach(function (id) { var c = E.pandaCost(s, id); if (c <= s.bamboo && c < pc) { pc = c; pick = id; } });
      if (!pick || !E.buyPanda(s, pick)) break;
    }
  }

  // opts: { cps: clicks per second, dt: seconds per step, maxSec: give up after, seed, state }
  function Sim(opts) {
    opts = opts || {};
    this.cps = opts.cps == null ? 5 : opts.cps;
    this.dt = opts.dt || 1;
    this.maxSec = opts.maxSec || 8 * 3600;
    this.ascensions = opts.ascensions || 1;
    this.ascs = []; this.ascStart = 0;
    this.r = rng(opts.seed || 7);
    this.s = opts.state || E.newState();
    this.t0 = this.s.time;
    this.runs = []; this.snaps = []; this.firstBuy = {}; this.done = false; this.ascendedAt = 0;
    this.runStart = this.s.time;
  }
  Sim.prototype.snap = function (label) {
    var d = E.derive(this.s), parts = E.breakdown(d), items = [];
    C.items.forEach(function (it) { if (d.itemBps[it.id] > 0) items.push({ id: it.id, name: it.name, share: d.itemBps[it.id] / d.baseBps }); });
    items.sort(function (a, b) { return b.share - a.share; });
    this.snaps.push({ label: label, t: this.s.time - this.t0, bps: d.bps, parts: parts, items: items });
  };
  Sim.prototype.step = function (n) {
    var s = this.s, me = this;
    for (var k = 0; k < n && !this.done; k++) {
      var d = E.derive(s);
      var clicks = Math.round(this.cps * this.dt);
      for (var c = 0; c < clicks; c++) E.click(s, d);
      if (this.r() < E.goldenChance(s, this.dt, d) * 0.5) {
        var g = E.clickGolden(s, this.r);
        if (g.type === 5) for (var j = 0; j < 10; j++) E.stormHit(s);
      }
      E.tick(s, this.dt);
      if (s.takeover.active && s.time - s.takeover.start > 10) E.destroyMachines(s);
      E.smartBuy(s, 200);
      C.items.forEach(function (it) { if (s.items[it.id] && !(it.id in me.firstBuy)) me.firstBuy[it.id] = s.time - me.t0; });
      if (E.bulkCount(s) >= 2) { this.runs.push(s.time - this.runStart); E.bulkPrestige(s); this.runStart = s.time; spendEyes(s); fuseRoute(s); }
      if (E.canPrestige(s)) {
        if (!this.ascs.length) {
          if (s.prestigeAsc === 0) this.snap('Prestige 1');
          if (s.prestigeAsc === 9) this.snap('Prestige 10');
          if (s.prestigeAsc === C.ascendPrestiges - 1) this.snap('Ascend');
        }
        this.runs.push(s.time - this.runStart);
        E.prestige(s); this.runStart = s.time;
        spendEyes(s); fuseRoute(s);
      }
      if (E.canTile(s)) { // [v5] lay a graphene tile as soon as the 37-hexagon flake is done
        this.tilesAt = (this.tilesAt || []).concat([s.time - this.t0]); E.layTile(s); spendEyes(s); fuseRoute(s); this.runStart = s.time;
      }
      if (E.canAscend(s)) {
        if (!this.ascendedAt) this.ascendedAt = s.time - this.t0;
        this.ascs.push({ sec: s.time - this.t0 - this.ascStart, crystals: s.crystals, rings: s.rings, slots: s.fusion.slots.length, runs: this.runs.length });
        if (this.ascs.length >= this.ascensions) this.done = true;
        else {
          E.ascend(s, ''); this.ascStart = s.time - this.t0;
          spendCrystals(s); spendBamboo(s); fuseRoute(s); this.runStart = s.time;
        }
      }
      if (s.time - this.t0 >= this.maxSec) this.done = true;
    }
    return this.done;
  };
  Sim.prototype.result = function () {
    var flags = [];
    this.snaps.forEach(function (sn) {
      sn.parts.forEach(function (p) { if (p.share > 0.5 && p.name !== 'Boosts') flags.push(sn.label + ': ' + p.name + ' is ' + Math.round(p.share * 100) + '% of the multiplier'); });
      if (sn.items[0] && sn.items[0].share > 0.5) flags.push(sn.label + ': ' + sn.items[0].name + ' makes ' + Math.round(sn.items[0].share * 100) + '% of base bps');
    });
    return { runs: this.runs, firstBuy: this.firstBuy, snaps: this.snaps, ascendedAt: this.ascendedAt, ascs: this.ascs, tilesAt: this.tilesAt || [], flags: flags, elapsed: this.s.time - this.t0 };
  };
  Sim.run = function (opts) { var sim = new Sim(opts); while (!sim.step(500)); return sim.result(); };

  BZ.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
