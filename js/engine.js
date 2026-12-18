/* Benzene Clicker — game logic. No DOM access here, so it can be tested in Node. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  var C = BZ.CONFIG;
  var MAXN = Number.MAX_VALUE;

  function num(x, d) { return (typeof x === 'number' && isFinite(x)) ? x : (d || 0); }

  function newState() {
    var now = Date.now();
    return {
      v: 1,
      benzene: 0, runEarned: 0, totalEarned: 0,
      items: {}, cola: 0,
      daniel: {}, eyes: 0, eyesTotal: 0,
      prestigeAsc: 0, prestigeTotal: 0,
      bamboo: 0, bambooTotal: 0, ascends: 0,
      panda: { redPanda: 0, torch: 0, heated: 0, snack: 0, oreo: 0 },
      heatedOn: true,
      ach: {},
      buffs: { sugar: 0, gold1: 0, gold1Share: 0, gold2: 0 },
      takeover: { active: false, stolen: 0, start: 0, last: -1e12 },
      takeovers: 0,
      clicks: 0, clickEarned: 0, goldenClicks: 0, highestBps: 0,
      time: 0, runTime: 0,
      created: now, lastSeen: now,
      runBought: false, ascBought: false,
      flags: {},
      settings: { buyAmt: 1, notation: 'short', particles: true, sound: false,
        reduceMotion: !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches), confirmReset: true }
    };
  }

  /* ---------------- derived values ---------------- */
  function itemDef(id) {
    for (var i = 0; i < C.items.length; i++) if (C.items[i].id === id) return C.items[i];
    return null;
  }
  function danielDef(id) {
    for (var i = 0; i < C.daniel.length; i++) if (C.daniel[i].id === id) return C.daniel[i];
    return null;
  }
  var BOOSTER = {};
  C.daniel.forEach(function (d) { if (d.boosts) BOOSTER[d.boosts] = d.id; });

  function tierMult(tier) {
    if (C.danielTierMode === 'exp') return Math.pow(C.danielTierMult, tier);
    if (C.danielTierMode === 'pow') return 1 + Math.pow(tier, C.danielTierPow);
    return 1 + (C.danielTierMult - 1) * tier;
  }
  function milestoneMult(n) { return Math.pow(C.milestoneMult, Math.floor(n / C.milestoneEvery)); }

  function pandaBase(s) {
    var p = s.panda;
    if (p.redPanda < 1) return 0;
    return 1 + C.panda.extraPandaBase * Math.max(0, p.redPanda - 4) + C.panda.snackBase * p.snack;
  }

  function rawItemCost(s, def) { return def.cost * Math.pow(C.costGrowth, s.items[def.id] || 0); }

  function mostExpensiveId(s) {
    var best = null, bv = -1;
    for (var i = 0; i < C.items.length; i++) {
      var v = rawItemCost(s, C.items[i]);
      if (v > bv) { bv = v; best = C.items[i].id; }
    }
    return best;
  }

  function discount(s, id, mostExp) {
    var d = 1 - C.mockCut * (s.daniel.mock || 0);
    if ((s.daniel.coat || 0) >= 1 && id === (mostExp || mostExpensiveId(s))) {
      d *= 1 - Math.min(C.tshirtCutCap, C.tshirtCut * (s.items.tshirt || 0));
    }
    return Math.max(0, d);
  }

  function countAch(s) {
    var n = 0, sec = 0;
    for (var k in s.ach) if (s.ach[k]) { if (+k >= 48) sec++; else n++; }
    return { normal: n, secret: sec };
  }

  function derive(s) {
    var P = C.panda, p = s.panda, t = s.time;
    var itemBps = {}, base = 0;
    for (var i = 0; i < C.items.length; i++) {
      var def = C.items[i], n = s.items[def.id] || 0;
      var tier = BOOSTER[def.id] ? (s.daniel[BOOSTER[def.id]] || 0) : 0;
      var v = def.bps * n * milestoneMult(n) * tierMult(tier);
      itemBps[def.id] = v; base += v;
    }
    if (p.redPanda >= 3) base += P.up2FlatBps * p.snack;

    var danielMult = 1 + C.robotBps * (s.daniel.robot || 0);
    if ((s.daniel.laptop || 0) >= 1) danielMult += C.cpuHeatPerIpad * (s.items.ipad || 0);

    var pb = pandaBase(s);
    var pandaBps = pb * P.ferocityBps + p.snack * P.snackBps + p.oreo * P.oreoBps + s.bamboo * P.passiveBps;
    if (p.redPanda >= 2) pandaBps += P.up1PerBamboo * s.bambooTotal;
    if (p.redPanda >= 4) pandaBps += P.up3BpsPerSnack * p.snack;
    var torchMult = Math.pow(P.torchBpsMult, p.torch);

    var ac = countAch(s);
    var achMult = (1 + C.achNormalBps * ac.normal) * (1 + C.achSecretBps * ac.secret);

    var permBps = base * danielMult * (1 + pandaBps) * torchMult * achMult;
    var buffAdd = 0;
    var sugar = s.buffs.sugar > t, gold1 = s.buffs.gold1 > t, gold2 = s.buffs.gold2 > t;
    if (sugar) buffAdd += C.cola.buffBps;
    if (gold2) buffAdd += C.golden.bpsBoost;
    var bps = Math.min(MAXN, permBps * (1 + buffAdd));
    if (!isFinite(bps)) bps = MAXN;

    var bpcMult = 1 + pb * P.ferocityBpc + p.snack * P.snackBpc + s.bamboo * P.passiveBpc;
    if (p.redPanda >= 2) bpcMult += P.up1PerBamboo * s.bambooTotal;
    var buffer = 0;
    if ((s.daniel.keyboard || 0) >= 1) buffer = Math.floor((s.items.cursor || 0) / 10) * C.cursorBufferPer10 * bps;
    var bpcNoGold = Math.min(MAXN, C.baseBpc * bpcMult + buffer);
    var bpc = bpcNoGold + (gold1 ? s.buffs.gold1Share * bps : 0);
    if (!isFinite(bpc)) bpc = MAXN;

    return {
      itemBps: itemBps, baseBps: base, danielMult: danielMult, pandaMult: 1 + pandaBps,
      torchMult: torchMult, achMult: achMult, achNormal: ac.normal, achSecret: ac.secret,
      permBps: Math.min(MAXN, permBps), bps: bps, bpc: bpc, bpcNoGold: bpcNoGold, buffer: buffer,
      pandaBase: pb, sugar: sugar, gold1: gold1, gold2: gold2,
      goldPerMin: C.golden.basePerMin + C.machineGoldPerMin * (s.daniel.machine || 0),
      mostExpensive: mostExpensiveId(s)
    };
  }

  /* ---------------- currency ---------------- */
  function addBenzene(s, x) {
    if (!(x > 0)) return;
    s.benzene = Math.min(MAXN, s.benzene + x);
    s.runEarned = Math.min(MAXN, s.runEarned + x);
    s.totalEarned = Math.min(MAXN, s.totalEarned + x);
  }

  /* ---------------- normal store ---------------- */
  function itemCost(s, id, qty, mostExp) {
    var def = itemDef(id); if (!def) return Infinity;
    qty = qty || 1;
    var g = C.costGrowth, n = s.items[id] || 0;
    var first = def.cost * Math.pow(g, n) * discount(s, id, mostExp);
    if (qty === 1) return first;
    return first * (Math.pow(g, qty) - 1) / (g - 1);
  }

  function maxAffordable(s, id, mostExp) {
    var def = itemDef(id); if (!def) return 0;
    var g = C.costGrowth, first = itemCost(s, id, 1, mostExp);
    if (!(first > 0) || s.benzene < first) return 0;
    var q = Math.floor(Math.log(1 + s.benzene * (g - 1) / first) / Math.log(g));
    while (q > 0 && itemCost(s, id, q, mostExp) > s.benzene) q--;
    return Math.max(0, q);
  }

  function buyItem(s, id, qty) {
    if (qty === 'max') qty = maxAffordable(s, id);
    qty = Math.floor(qty || 1);
    if (qty < 1) return 0;
    var cost = itemCost(s, id, qty);
    if (!(cost <= s.benzene)) return 0;
    s.benzene -= cost;
    s.items[id] = (s.items[id] || 0) + qty;
    s.runBought = s.ascBought = true;
    return qty;
  }

  function colaCost(s) { return C.cola.cost * (1 - C.mockCut * (s.daniel.mock || 0)); }
  function buyCola(s) {
    if (s.cola >= 1) return false;
    var c = colaCost(s);
    if (s.benzene < c) return false;
    s.benzene -= c; s.cola = 1;
    s.runBought = s.ascBought = true;
    return true;
  }

  /* ---------------- Daniel store ---------------- */
  function buyDaniel(s, id) {
    var def = danielDef(id); if (!def) return false;
    var tier = s.daniel[id] || 0;
    if (tier >= def.max || s.eyes < def.cost) return false;
    s.eyes -= def.cost;
    s.daniel[id] = tier + 1;
    s.runBought = s.ascBought = true;
    return true;
  }

  /* ---------------- Red panda store ---------------- */
  function pandaCost(s, id) {
    var P = C.panda, p = s.panda;
    switch (id) {
      case 'redPanda': return p.redPanda < P.pandaCosts.length ? P.pandaCosts[p.redPanda] : P.pandaCostAfter;
      case 'torch': return P.torchCost;
      case 'heated': return p.heated ? Infinity : (p.torch >= 1 ? P.heatedCost : Infinity);
      case 'snack': return p.redPanda >= 1 ? P.snackCost : Infinity;
      case 'oreo': return p.redPanda >= 1 ? P.oreoCost : Infinity;
    }
    return Infinity;
  }
  function buyPanda(s, id) {
    var c = pandaCost(s, id);
    if (!(c <= s.bamboo)) return false;
    s.bamboo -= c;
    s.panda[id] = (s.panda[id] || 0) + 1;
    return true;
  }

  /* ---------------- clicking & buffs ---------------- */
  function click(s, d) {
    d = d || derive(s);
    var gain = d.bpc;
    addBenzene(s, gain);
    s.clicks++; s.clickEarned = Math.min(MAXN, s.clickEarned + gain);
    if (s.cola >= 1) s.buffs.sugar = s.time + C.cola.buffSeconds;
    return gain;
  }

  function goldenChance(s, dt, d) {
    var rate = (d || derive(s)).goldPerMin;
    return 1 - Math.exp(-rate / 60 * dt);
  }

  function clickGolden(s, rng) {
    var G = C.golden;
    var r = (rng || Math.random)();
    s.goldenClicks++;
    if (r < G.effect1Chance) {
      var oreo = s.panda.oreo >= 1;
      var dur = oreo ? G.oreoClickSec : G.clickSec;
      s.buffs.gold1 = s.time + dur;
      s.buffs.gold1Share = oreo ? G.oreoClickBpsShare : G.clickBpsShare;
      return { type: 1, share: s.buffs.gold1Share, sec: dur };
    }
    s.buffs.gold2 = s.time + G.bpsSec;
    return { type: 2, boost: G.bpsBoost, sec: G.bpsSec };
  }

  /* ---------------- machinery takeover ---------------- */
  function takeoverReturn(s) {
    var T = C.takeover, el = s.time - s.takeover.start;
    var base = el <= T.fastSec ? T.returnFast : el <= T.midSec ? T.returnMid : T.returnSlow;
    return base + C.panda.oreoTakeover * s.panda.oreo;
  }
  function maybeTakeover(s) {
    var T = C.takeover, to = s.takeover;
    if (to.active || s.panda.torch < 1 || s.benzene < T.threshold) return false;
    if (s.time - to.last < T.cooldownSec) return false;
    var grab = s.benzene * T.instantSteal;
    s.benzene -= grab;
    to.active = true; to.stolen = grab; to.start = s.time;
    s.takeovers++;
    return true;
  }
  function destroyMachines(s) {
    var to = s.takeover;
    if (!to.active) return 0;
    var back = to.stolen * takeoverReturn(s);
    s.benzene = Math.min(MAXN, s.benzene + back);
    var extra = back - to.stolen;
    if (extra > 0) { s.runEarned = Math.min(MAXN, s.runEarned + extra); s.totalEarned = Math.min(MAXN, s.totalEarned + extra); }
    to.active = false; to.stolen = 0; to.last = s.time;
    return back;
  }

  /* ---------------- heated cursor ---------------- */
  function heatedBuy(s) {
    if (!s.panda.heated || !s.heatedOn) return 0;
    var bought = 0;
    for (var k = 0; k < 20; k++) {
      var me = mostExpensiveId(s), best = null, bc = -1;
      for (var i = 0; i < C.items.length; i++) {
        var id = C.items[i].id, c = itemCost(s, id, 1, me);
        if (c <= s.benzene && c > bc) { bc = c; best = id; }
      }
      if (!best) break;
      s.benzene -= bc; s.items[best] = (s.items[best] || 0) + 1;
      s.runBought = s.ascBought = true;
      bought++;
    }
    return bought;
  }

  /* ---------------- tick ---------------- */
  function tick(s, dt) {
    var d = derive(s);
    var prod = d.bps * dt;
    if (s.takeover.active) {
      var st = prod * C.takeover.bpsSteal;
      s.takeover.stolen = Math.min(MAXN, s.takeover.stolen + st);
      // stolen benzene still counts as earned (the machines made it)
      s.runEarned = Math.min(MAXN, s.runEarned + st);
      s.totalEarned = Math.min(MAXN, s.totalEarned + st);
      prod -= st;
    }
    addBenzene(s, prod);
    s.time += dt; s.runTime += dt;
    if (d.bps > s.highestBps) s.highestBps = d.bps;
    var events = { takeover: maybeTakeover(s), heated: heatedBuy(s) };
    return events;
  }

  /* ---------------- prestige & ascend ---------------- */
  function prestigeReq(s) { return C.prestigeBase * Math.pow(C.prestigeGrowth, s.prestigeAsc); }
  function canPrestige(s) { return s.runEarned >= prestigeReq(s); }
  function eyesOnPrestige(s) { return C.eyesPerPrestige + (s.daniel.eyepp || 0); }

  function resetRun(s) {
    s.benzene = 0; s.runEarned = 0; s.items = {}; s.cola = 0;
    s.buffs = { sugar: 0, gold1: 0, gold1Share: 0, gold2: 0 };
    s.takeover = { active: false, stolen: 0, start: 0, last: -1e12 };
    s.runBought = false; s.runTime = 0;
    if (s.panda.redPanda >= 1) addBenzene(s, C.panda.luckBenzene * pandaBase(s));
  }

  function prestige(s) {
    if (!canPrestige(s)) return 0;
    var gain = eyesOnPrestige(s);
    if (!s.runBought) s.flags.selfReliance = true;
    s.eyes += gain; s.eyesTotal += gain;
    s.prestigeAsc++; s.prestigeTotal++;
    resetRun(s);
    return gain;
  }

  function canAscend(s) { return s.prestigeAsc >= C.ascendPrestiges; }
  function bambooOnAscend(s) {
    var p = Math.min(s.prestigeAsc, C.bambooBonusCap);
    return C.bambooPerAscend + Math.max(0, Math.floor((p - C.ascendPrestiges) / C.bambooBonusEvery));
  }
  function ascend(s) {
    if (!canAscend(s)) return 0;
    var gain = bambooOnAscend(s);
    if (!s.ascBought) s.flags.hardcore = true;
    s.bamboo += gain; s.bambooTotal += gain; s.ascends++;
    s.eyes = 0; s.daniel = {}; s.prestigeAsc = 0; s.ascBought = false;
    resetRun(s);
    return gain;
  }

  /* ---------------- achievements ---------------- */
  function checkAchievements(s, d) {
    d = d || derive(s);
    var got = [];
    for (var i = 0; i < BZ.ACHIEVEMENTS.length; i++) {
      var a = BZ.ACHIEVEMENTS[i];
      if (s.ach[a.id]) continue;
      var ok = false;
      try { ok = !!a.test(s, d); } catch (e) { ok = false; }
      if (ok) { s.ach[a.id] = true; got.push(a); }
    }
    return got;
  }

  /* ---------------- offline ---------------- */
  function offlineGain(s, seconds) {
    var sec = Math.min(Math.max(0, seconds), C.offlineCapHours * 3600);
    if (sec < 1) return { sec: 0, gain: 0 };
    // Temporary buffs are paused while away, so only permanent bps counts.
    var d = derive(s);
    var gain = Math.min(MAXN, d.permBps * C.offlineEfficiency * sec);
    if (s.takeover.active) {
      var st = gain * C.takeover.bpsSteal;
      s.takeover.stolen = Math.min(MAXN, s.takeover.stolen + st);
      s.runEarned = Math.min(MAXN, s.runEarned + st);
      s.totalEarned = Math.min(MAXN, s.totalEarned + st);
      gain -= st;
    }
    addBenzene(s, gain);
    return { sec: sec, gain: gain };
  }

  /* ---------------- save / load ---------------- */
  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    for (var k in base) {
      if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
      var b = base[k], v = src[k];
      if (b && typeof b === 'object' && !Array.isArray(b)) {
        if (k === 'items' || k === 'daniel' || k === 'ach' || k === 'flags') {
          var o = {};
          if (v && typeof v === 'object') for (var kk in v) {
            if (k === 'ach' || k === 'flags') { if (v[kk]) o[kk] = true; }
            else { var nv = Math.floor(num(v[kk])); if (nv > 0) o[kk] = nv; }
          }
          base[k] = o;
        } else base[k] = merge(b, v);
      } else if (typeof b === 'number') base[k] = num(v, b);
      else if (typeof b === 'boolean') base[k] = !!v;
      else if (typeof b === 'string') base[k] = typeof v === 'string' ? v : b;
    }
    return base;
  }
  function serialize(s) { s.lastSeen = Date.now(); return JSON.stringify(s); }
  function deserialize(str) {
    var obj = JSON.parse(str);
    if (!obj || typeof obj !== 'object' || typeof obj.benzene === 'undefined') throw new Error('Not a Benzene Clicker save');
    return merge(newState(), obj);
  }
  function toB64(str) { return root.btoa(unescape(encodeURIComponent(str))); }
  function fromB64(b) { return decodeURIComponent(escape(root.atob(b.trim()))); }
  function exportSave(s) { return toB64(serialize(s)); }
  function importSave(b64) { return deserialize(fromB64(b64)); }

  BZ.Engine = {
    newState: newState, derive: derive, itemDef: itemDef, danielDef: danielDef,
    itemCost: itemCost, maxAffordable: maxAffordable, buyItem: buyItem,
    colaCost: colaCost, buyCola: buyCola, buyDaniel: buyDaniel,
    pandaCost: pandaCost, buyPanda: buyPanda, pandaBase: pandaBase,
    click: click, goldenChance: goldenChance, clickGolden: clickGolden,
    takeoverReturn: takeoverReturn, destroyMachines: destroyMachines,
    tick: tick, prestigeReq: prestigeReq, canPrestige: canPrestige, eyesOnPrestige: eyesOnPrestige,
    prestige: prestige, canAscend: canAscend, bambooOnAscend: bambooOnAscend, ascend: ascend,
    checkAchievements: checkAchievements, offlineGain: offlineGain,
    serialize: serialize, deserialize: deserialize, exportSave: exportSave, importSave: importSave,
    milestoneMult: milestoneMult, tierMult: tierMult, addBenzene: addBenzene
  };
})(typeof window !== 'undefined' ? window : globalThis);
