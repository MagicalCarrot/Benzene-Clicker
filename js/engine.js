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
      buffs: { sugar: 0, gold1: 0, gold1Share: 0, gold2: 0, order: 0, sextet: 0, sextetIdx: 0, flip: 0, tea: 0, noodle: 0, bun: 0, anti: 0, dye: 0 },
      takeover: { active: false, stolen: 0, start: 0, last: -1e12, cut: 0 },
      takeovers: 0,
      clicks: 0, clickEarned: 0, goldenClicks: 0, highestBps: 0,
      time: 0, runTime: 0,
      created: now, lastSeen: now,
      runBought: false, ascBought: false,
      flags: {},
      // v2 systems
      rings: 0, ringsTotal: 0,
      fusion: { slots: [0], route: ['benzene'], steps: [], bepAt: -1, aza: [] },
      fusionLast: [], fusionTries: 0,
      crystals: 0, crystalsTotal: 0, lattice: {},
      story: {},
      bench: { slots: [], active: {} }, benchRuns: 0,
      paper: { id: '', start: 0, target: 0, saved: null }, papers: {},
      auto: { items: false, daniel: false, fuse: true, prestige: false, golden: true, destroy: true },
      hist: { bps: [], marks: [], runs: [], next: 0 },
      // v3 systems
      order: { id: '', kind: '', item: '', target: 0, base: 0, until: 0, reward: '', from: '', extra: 0 },
      orderNext: C.orders.firstAt, ordersDone: 0, ordersMissed: 0, shards: 0, resHits: 0,
      // v4
      upg: {}, numTier: 0, smartBuys: 0, stormBest: 0,
      // v4 batch 2
      snacks: {}, huckel: {}, huckelNext: 0, huckelTries: 0, di: { name: '', until: 0, v: 0, major: false }, disubRuns: 0,
      synth: { id: '', start: 0, end: 0 }, synthDone: {}, cards: {}, guides: {}, guidesInit: true, loadouts: [{}, {}], refundUsed: false,
      streak: 0, streakBest: 0, streakT: -1e9, sparks: 0, ascTime: 0, rec: { fastPrestige: 0, fastAscend: 0, session: 0 },
      // v4 batch 3
      mod: '', modsDone: 0, nmr: { fam: '', ans: -1 }, nmrNext: 0, nmrSolved: 0, choice: '',
      // v5 batch 2
      plants: { nh3: 1, hno3: 1, so3: 1, cl2: 1 }, reag: { nh3: C.plantStart, hno3: C.plantStart, so3: C.plantStart, cl2: C.plantStart }, reagT: { nh3: 0, hno3: 0, so3: 0, cl2: 0 },
      gallery: {}, dyes: {}, diazo: 0, dyesMade: 0, anneal: 0, calorim: false, azaPlaced: 0,
      // v5 batch 3: ascensions since the last graphene tile (prestige goals use this), tiles laid, bulk prestiges
      ascLayer: 0, ascCarry: 0, tiles: 0, bulkPrestiges: 0,
      settings: { buyAmt: 1, notation: 'short', particles: true, sound: false, skeletal: false, spin: false, compact: false, theme: 'lab', orbit: false,
        reduceMotion: !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches), confirmReset: true, autoLite: true, haptics: false, colorSafe: false,
        labSub: 'fusion', miniLeft: false, dye: '', season: 'auto', lang: 'en', snd: soundDefaults(), whatNext: true, simple: false }  // [v5] Lab section shown, phone clicker button on the left
    };
  }

  // [v6] sound settings: every group and event key is there from the start, so merge() keeps them from a save
  function soundDefaults() {
    var K = C.sound, o = { all: K.all, g: {}, v: {}, src: {}, p: {}, ts: {}, te: {}, music: K.music, musicOn: false };
    K.groups.forEach(function (g) { o.g[g.id] = g.vol; });
    K.events.forEach(function (e) { o.v[e.id] = 1; o.src[e.id] = e.def || 'built'; o.p[e.id] = 0; o.ts[e.id] = 0; o.te[e.id] = 0; });
    return o;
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


  /* ---------------- v2 helpers ---------------- */
  var MOLS = C.mols, MOLKEY = {};
  // the 12 symmetries of the hexagon board, acting on outer slots 1..6
  function symImage(set, rot, flip) {
    return set.map(function (i) {
      if (i === 0) return 0;
      var j = i - 1; if (flip) j = (6 - j) % 6;
      return (j + rot) % 6 + 1;
    }).sort(function (a, b) { return a - b; }).join(',');
  }
  MOLS.forEach(function (m) {
    for (var r = 0; r < 6; r++) for (var f = 0; f < 2; f++) MOLKEY[symImage(m.rings, r, f)] = m;
  });
  function molOf(slots) {
    var k = slots.slice().sort(function (a, b) { return a - b; });
    if (k.length <= 7) return MOLKEY[k.join(',')] || null;
    return outerMol(k);
  }
  // [v4] past coronene (all of slots 0..6 plus outer slots 7..18): real only if it still has a Kekulé structure
  var OUTER_CACHE = {};
  function outerMol(k) {
    var key = k.join(','); if (key in OUTER_CACHE) return OUTER_CACHE[key];
    var ring2 = k.some(function (x) { return x > 18; });   // [v5] the third ring needs the whole of circumcoronene first
    var ok = [0, 1, 2, 3, 4, 5, 6].every(function (x) { return k.indexOf(x) >= 0; }) && k.every(function (x) { return x === (x | 0) && x >= 0 && x <= 36; }) &&
      (!ring2 || k.filter(function (x) { return x <= 18; }).length === 19) && !!BZ.Art;
    var m = null;
    if (ok) {
      var g = BZ.Art.geometry(k, 30);
      if (g.kekule.length) {
        var Cn = Object.keys(g.V).length, Hn = Object.keys(g.V).filter(function (v) { return Object.keys(g.V[v]).length === 2; }).length;
        var L = k.length;
        m = L === 37 ? { id: 'circumcircumcoronene', name: 'Circumcircumcoronene', rings: k, C: Cn, H: Hn, perk: 'Ready to lay down as a graphene tile.', outer: true }
          : L > 19 ? { id: 'outer' + (L - 7), name: 'Circumcoronene + ' + (L - 19) + ' ring' + (L === 20 ? '' : 's'), rings: k, C: Cn, H: Hn, perk: '', outer: true }
          : { id: L === 19 ? 'circumcoronene' : 'outer' + (L - 7), name: L === 19 ? 'Circumcoronene' : 'Coronene + ' + (L - 7) + ' ring' + (L === 8 ? '' : 's'),
          rings: k, C: Cn, H: Hn, perk: L === 19 ? 'Your next ascend gives ' + C.circum.crystals + ' extra crystals.' : '', outer: true };
      }
    }
    return (OUTER_CACHE[key] = m);
  }
  function molById(id) { for (var i = 0; i < MOLS.length; i++) if (MOLS[i].id === id) return MOLS[i]; return null; }
  function curMol(s) { return molOf(s.fusion.slots) || MOLS[0]; }
  function inPaper(s, id) { return s.paper.id === id; }
  function hasPerk(s, id) { return !inPaper(s, 'p5') && s.fusion.route.indexOf(id) >= 0; }
  function dtier(s, id) { return inPaper(s, 'p2') ? 0 : (s.daniel[id] || 0); }
  function rewardShare(s, id) { var g = s.papers[id] || 0; return g >= 4 ? 1 : g > 0 ? 0.5 : 0; }
  function growth(s) {
    if (inPaper(s, 'p3')) return C.p3Growth;
    return (s.mod === 'inflation' ? C.modGrowth : C.costGrowth) - 0.01 * rewardShare(s, 'p3');
  }
  var AUTO_UNLOCK = {
    items: function (s) { return (s.papers.p2 || 0) > 0; },
    destroy: function (s) { return (s.papers.p4 || 0) > 0; },
    golden: function (s) { return (s.papers.p6 || 0) > 0; },
    prestige: function (s) { return (s.papers.p7 || 0) > 0; },
    fuse: function (s) { return !!s.lattice.autofuse; },
    daniel: function (s) { return !!s.lattice.heated && s.panda.heated >= 1; }
  };
  function autoUnlocked(s, k) { return !!(AUTO_UNLOCK[k] && AUTO_UNLOCK[k](s)); }
  function autoOn(s, k) { return autoUnlocked(s, k) && !!s.auto[k]; }
  function machineLoad(s) {
    var L = (s.panda.heated >= 1 && s.heatedOn) ? 1 : 0;
    for (var k in AUTO_UNLOCK) if (autoOn(s, k)) L++;
    return L;
  }
  function rxDef(id) { var R = C.bench.reactions; for (var i = 0; i < R.length; i++) if (R[i].id === id) return R[i]; return null; }
  function rxByProduct(p) { var R = C.bench.reactions; for (var i = 0; i < R.length; i++) if (R[i].product === p) return R[i]; return null; }
  function productBoost(s, prod) {
    var a = s.bench.active[prod];
    if (!a || !(a.until > s.time)) return 0;
    return rxByProduct(prod).value * a.y / C.bench.yRef;
  }
  function chaptersDone(s) {
    var n = 0, st = BZ.STORY || [];
    for (var i = 0; i < st.length; i++) {
      if (!st[i].bonus) continue;
      var all = true;
      for (var j = 0; j < st[i].pages.length; j++) if (!s.story[st[i].pages[j].id]) { all = false; break; }
      if (all) n++;
    }
    return n;
  }
  var BRANCH = null;
  function branchKids() {
    if (BRANCH) return BRANCH;
    BRANCH = {};
    var T = BZ.ACH_TREE; if (!T) return BRANCH;
    var trunk = {}; T.trunk.forEach(function (id) { trunk[id] = 1; });
    for (var k in T.parent) {
      var root = +T.parent[k];
      while (!trunk[root] && T.parent[root]) root = +T.parent[root];
      (BRANCH[root] = BRANCH[root] || []).push(+k);
    }
    return BRANCH;
  }
  function branchesDone(s) {
    var B = branchKids(), n = 0;
    for (var r in B) {
      if (!s.ach[r]) continue;
      if (B[r].every(function (id) { return s.ach[id]; })) n++;
    }
    return n;
  }

  function tierMult(tier) {
    if (C.danielTierMode === 'exp') return Math.pow(C.danielTierMult, tier);
    if (C.danielTierMode === 'pow') return 1 + Math.pow(tier, C.danielTierPow);
    return 1 + (C.danielTierMult - 1) * tier;
  }
  // fusion bonus: (C/6)^2 up to coronene (x16), then 16 x (C / 24) beyond it (circumcoronene x36). Thin ring mod: C/6.
  function fusionBonus(Cn, thin) {
    if (thin) return Cn / 6;
    return Cn <= 24 ? Math.pow(Cn / 6, C.fusionBonusPow) : Math.pow(4, C.fusionBonusPow) * Cn / 24;
  }
  function modDef(id) { for (var i = 0; i < C.mods.length; i++) if (C.mods[i].id === id) return C.mods[i]; return null; }
  function countTrue(m) { var n = 0; for (var k in m) if (m[k]) n++; return n; }
  // [v4] synergy: every 10 copies of a partner building add +1% to this one
  function synergyMult(s, id) {
    var m = 1;
    for (var i = 0; i < C.synergies.length; i++) { var sy = C.synergies[i]; if (sy.to === id) m *= 1 + C.synergyPer10 * Math.floor((s.items[sy.from] || 0) / 10); }
    return m;
  }
  function clarCount(s) { return inPaper(s, 'p5') || !BZ.Art || !BZ.Art.clar ? 0 : BZ.Art.clar(s.fusion.slots).count; }
  function snackDef(id) { for (var i = 0; i < C.snacks.length; i++) if (C.snacks[i].id === id) return C.snacks[i]; return null; }
  function upgMult(s, id) { var k = s.upg ? (s.upg[id] || 0) : 0; return k ? Math.pow(C.upgrades.mult, k) : 1; }
  function danielTierEff(s, tier) { var m = tierMult(tier); return s.mod === 'closed' ? 1 + (m - 1) * C.modDaniel : m; }
  function milestoneMult(n) { return Math.pow(C.milestoneMult, Math.floor(n / C.milestoneEvery)); }
  function starsOf(n) { var k = 0; for (var i = 0; i < C.stars.length; i++) if (n >= C.stars[i]) k++; return k; }
  function nextStar(n) { for (var i = 0; i < C.stars.length; i++) if (n < C.stars[i]) return C.stars[i]; return 0; }

  function pandaBase(s) {
    var p = s.panda;
    if (p.redPanda < 1) return 0;
    return 1 + C.panda.extraPandaBase * Math.max(0, p.redPanda - 4) + C.panda.snackBase * p.snack;
  }

  function rawItemCost(s, def) { return def.cost * Math.pow(growth(s), s.items[def.id] || 0); }

  function mostExpensiveId(s) {
    var best = null, bv = -1;
    for (var i = 0; i < C.items.length; i++) {
      var v = rawItemCost(s, C.items[i]);
      if (v > bv) { bv = v; best = C.items[i].id; }
    }
    return best;
  }

  function discount(s, id, mostExp) {
    var d = (1 - C.mockCut * dtier(s, 'mock')) * (1 - productBoost(s, 'sulfonic'));
    if (dtier(s, 'coat') >= 1 && id === (mostExp || mostExpensiveId(s))) {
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
    var ph = hasPerk(s, 'phenanthrene') ? C.perks.phenDaniel : 1;
    var itemBps = {}, base = 0;
    for (var i = 0; i < C.items.length; i++) {
      var def = C.items[i], n = s.items[def.id] || 0;
      var tier = BOOSTER[def.id] ? dtier(s, BOOSTER[def.id]) : 0;
      var v = def.bps * n * milestoneMult(n) * Math.pow(C.starMult, starsOf(n)) * (tier ? danielTierEff(s, tier) * ph : 1) * upgMult(s, def.id);
      itemBps[def.id] = v;
    }
    for (var si = 0; si < C.items.length; si++) { // [v4] building synergies
      var sid = C.items[si].id; itemBps[sid] *= synergyMult(s, sid); base += itemBps[sid];
    }
    if (p.redPanda >= 3) base += P.up2FlatBps * p.snack;

    var danielAdd = C.robotBps * dtier(s, 'robot');
    if (dtier(s, 'laptop') >= 1) danielAdd += C.cpuHeatPerIpad * (s.items.ipad || 0);
    var danielMult = 1 + danielAdd * ph * (s.mod === 'closed' ? C.modDaniel : 1);

    var pb = pandaBase(s);
    var pandaBps = pb * P.ferocityBps + p.snack * P.snackBps + p.oreo * P.oreoBps + s.bamboo * P.passiveBps;
    if (p.redPanda >= 2) pandaBps += P.up1PerBamboo * s.bambooTotal;
    if (p.redPanda >= 4) pandaBps += P.up3BpsPerSnack * p.snack;
    var torchMult = Math.pow(P.torchBpsMult, p.torch);

    var ac = countAch(s), br = branchesDone(s);
    var achMult = (1 + C.achNormalBps * ac.normal) * (1 + C.achSecretBps * ac.secret);
    var branchMult = 1 + C.branchBps * br;
    var mol = curMol(s);
    var fusionMult = inPaper(s, 'p5') ? 1 : fusionBonus(mol.C, s.mod === 'thin');
    var ch = chaptersDone(s), storyMult = 1 + C.chapterBps * ch;
    var examMult = 1 + 0.10 * rewardShare(s, 'p1');
    var latticeMult = (s.lattice.stacking ? Math.pow(C.stackingMult, stackExp(s.crystalsTotal)) : 1) * (1 + C.annealBps * (s.anneal || 0));
    var tileMult = Math.pow(C.tile.mult, s.tiles || 0);   // [v5] graphene tiles
    var p7 = inPaper(s, 'p7');
    var ringMult = 1 + C.prestigeAscBps * s.prestigeAsc;   // [v4] +2% bps per prestige this ascension
    // [v4 batch 2] Clar sextets, Hückel finds, chemist cards and finished syntheses (all permanent)
    var clarN = clarCount(s), chemMult = (1 + C.clarBps * Math.max(0, clarN - 1)) * (1 + C.huckel.foundBps * countTrue(s.huckel)) * (1 + C.cardBps * countTrue(s.cards)) *
      (s.synthDone.ferrocene ? 1.03 : 1) * (s.synthDone.graphene ? 1.05 : 1);
    ringMult *= chemMult;
    // [v5] ring bank: spare rings on a full board (coronene, or circumcoronene once its node is bought) give +1% bps each
    var bankRings = ringBankRings(s), bankMult = 1 + C.ringBank.per * bankRings;
    ringMult *= bankMult;
    // [v5 batch 2] N in the ring (until ascend), azo dyes and the resonance-energy measurement (forever)
    var az = azaInfo(s), azaMult = inPaper(s, 'p5') ? 1 : 1 + az.n * (s.lattice.doping ? C.aza.doped : C.aza.per);
    var dyeMult = (1 + C.dyeBps * countTrue(s.dyes)) * (s.calorim ? 1 + C.calor.bps : 1);
    ringMult *= azaMult * dyeMult;

    var globalMult = danielMult * (1 + pandaBps) * torchMult * achMult * branchMult * fusionMult * storyMult * examMult * latticeMult * ringMult * tileMult * (p7 ? C.p7Bps : 1);
    var permBps = base * danielMult * (1 + pandaBps) * torchMult * achMult * branchMult * fusionMult * storyMult * examMult * latticeMult * ringMult * tileMult;
    if (p7) permBps *= C.p7Bps;
    var buffAdd = 0;
    var sugar = s.buffs.sugar > t, gold1 = s.buffs.gold1 > t, gold2 = s.buffs.gold2 > t;
    if (sugar) buffAdd += hasPerk(s, 'perylene') ? C.perks.peryBuff : C.cola.buffBps;
    if (gold2) buffAdd += C.golden.bpsBoost;
    var orderRush = s.buffs.order > t;
    if (orderRush) buffAdd += C.orders.rushMult - 1;
    var snackOn = {}; C.snacks.forEach(function (sn) { snackOn[sn.id] = (s.snacks[sn.id] || 0) >= 1 && (!sn.sec || s.buffs[sn.id] > t); });
    if (snackOn.tea) buffAdd += snackDef('tea').value;
    if (s.buffs.dye > t) buffAdd += C.dyeBuff;
    var diOn = s.di.until > t && s.di.v > 0;
    if (diOn) buffAdd += s.di.v;
    // [v4] Sextet golden benzene: one building gives x(1 + 0.1 n) while it lasts (counted as a boost, not in offline bps)
    var sextet = s.buffs.sextet > t, sextetDef = C.items[s.buffs.sextetIdx | 0];
    if (sextet && sextetDef && base > 0) buffAdd += C.goldenRare.sextetPer * (s.items[sextetDef.id] || 0) * itemBps[sextetDef.id] / base;
    var benchBps = (1 + productBoost(s, 'toluene')) * (1 + productBoost(s, 'aniline'));
    var antiOn = s.buffs.anti > t;
    var bps = Math.min(MAXN, permBps * (1 + buffAdd) * benchBps * (antiOn ? 1 - C.huckel.antiCut : 1));
    if (!isFinite(bps)) bps = MAXN;

    var bpcMult = 1 + pb * P.ferocityBpc + p.snack * P.snackBpc + s.bamboo * P.passiveBpc;
    if (p.redPanda >= 2) bpcMult += P.up1PerBamboo * s.bambooTotal;
    var benchBpc = (1 + productBoost(s, 'nitro')) * (1 + 3 * productBoost(s, 'aniline'));
    var buffer = 0;
    if (dtier(s, 'keyboard') >= 1) buffer = Math.floor((s.items.cursor || 0) / 10) * C.cursorBufferPer10 * bps;
    if (hasPerk(s, 'anthracene')) buffer += C.perks.anthClick * bps;
    var bpcNoGold = Math.min(MAXN, (C.baseBpc * bpcMult * benchBpc + buffer) * (p7 ? C.p7Bpc : 1) * (snackOn.noodle ? 1 + snackDef('noodle').value : 1) * (s.synthDone.aspirin ? 1.05 : 1) * (s.mod === 'quiet' ? C.modClicks : 1));
    var bpc = bpcNoGold + (gold1 ? s.buffs.gold1Share * bps : 0);
    if (!isFinite(bpc)) bpc = MAXN;

    var goldPerMin = (C.golden.basePerMin + C.machineGoldPerMin * dtier(s, 'machine')) * (1 + productBoost(s, 'chloro'));
    if (snackOn.bun) goldPerMin *= 1 + snackDef('bun').value;
    if (s.synthDone.nylon) goldPerMin *= 1.05;
    if (inPaper(s, 'p6') || s.mod === 'practical') goldPerMin = 0;

    return {
      itemBps: itemBps, baseBps: base, danielMult: danielMult, pandaMult: 1 + pandaBps,
      torchMult: torchMult, achMult: achMult, achNormal: ac.normal, achSecret: ac.secret,
      branchMult: branchMult, branches: br, fusionMult: fusionMult, mol: mol,
      storyMult: storyMult, chapters: ch, tileMult: tileMult, bankRings: bankRings, bankMult: bankMult, aza: az, azaMult: azaMult, dyeMult: dyeMult, examMult: examMult, latticeMult: latticeMult, ringMult: ringMult, globalMult: globalMult,
      sextet: sextet, sextetId: sextet && sextetDef ? sextetDef.id : '',
      clar: clarN, chemMult: chemMult, snackOn: snackOn, diOn: diOn, antiOn: antiOn,
      buffMult: (1 + buffAdd) * benchBps * (p7 ? C.p7Bps : 1),
      permBps: Math.min(MAXN, permBps), bps: bps, bpc: bpc, bpcNoGold: bpcNoGold, buffer: buffer,
      pandaBase: pb, sugar: sugar, gold1: gold1, gold2: gold2, orderRush: orderRush,
      goldPerMin: goldPerMin, load: machineLoad(s),
      mostExpensive: mostExpensiveId(s)
    };
  }

  // Shares of each multiplier in the total, for the stats dashboard: share_i = log m_i / sum log m_j
  function breakdown(d) {
    var parts = [['Daniel', d.danielMult], ['Red pandas', d.pandaMult], ['Torches', d.torchMult],
      ['Achievements', d.achMult * d.branchMult], ['Ring fusion', d.fusionMult], ['Notebook', d.storyMult],
      ['Exams', d.examMult], ['Lattice', d.latticeMult], ['Graphene tiles', d.tileMult || 1], ['Prestiges and chemistry', d.ringMult || 1], ['Boosts', d.buffMult]];
    var tot = 0;
    parts.forEach(function (x) { if (x[1] > 1) tot += Math.log(x[1]); });
    return parts.filter(function (x) { return x[1] > 1; })
      .map(function (x) { return { name: x[0], mult: x[1], share: tot > 0 ? Math.log(x[1]) / tot : 0 }; })
      .sort(function (a, b) { return b.share - a.share; });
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
    var g = growth(s), n = s.items[id] || 0;
    var first = def.cost * Math.pow(g, n) * discount(s, id, mostExp);
    if (qty === 1) return first;
    return first * (Math.pow(g, qty) - 1) / (g - 1);
  }

  function maxAffordable(s, id, mostExp) {
    var def = itemDef(id); if (!def) return 0;
    var g = growth(s), first = itemCost(s, id, 1, mostExp);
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

  /* ---------------- building upgrades & smart buy [v4] ---------------- */
  function upgTier(s, id) { return s.upg[id] || 0; }
  function upgCount(s) { var n = 0; for (var k in s.upg) n += s.upg[k]; return n; }
  function upgName(id, t) { var a = C.upgrades.names[id]; return a ? a[t] : ''; }
  function upgCost(s, id) {
    var def = itemDef(id), t = upgTier(s, id), U = C.upgrades;
    if (!def || t >= U.need.length) return Infinity;
    return def.cost * U.costMult[t] * (1 - C.mockCut * dtier(s, 'mock')) * (1 - productBoost(s, 'sulfonic'));
  }
  function upgUnlocked(s, id) { var t = upgTier(s, id); return t < C.upgrades.need.length && (s.items[id] || 0) >= C.upgrades.need[t]; }
  // upgrades you could buy now or once you have the benzene: next tier of each building whose copy count is high enough
  function availableUpgrades(s) {
    var out = [];
    C.items.forEach(function (def) { if (upgUnlocked(s, def.id)) out.push({ id: def.id, tier: upgTier(s, def.id), name: upgName(def.id, upgTier(s, def.id)), cost: upgCost(s, def.id) }); });
    return out.sort(function (a, b) { return a.cost - b.cost; });
  }
  function buyUpgrade(s, id) {
    if (!upgUnlocked(s, id)) return false;
    var c = upgCost(s, id);
    if (!(c <= s.benzene)) return false;
    s.benzene -= c; s.upg[id] = upgTier(s, id) + 1;
    s.runBought = s.ascBought = true;
    return true;
  }
  function itemBpsAt(s, def, n, upg) {
    var tier = BOOSTER[def.id] ? dtier(s, BOOSTER[def.id]) : 0, ph = hasPerk(s, 'phenanthrene') ? C.perks.phenDaniel : 1;
    return def.bps * n * milestoneMult(n) * Math.pow(C.starMult, starsOf(n)) * (tier ? danielTierEff(s, tier) * ph : 1) * (upg ? Math.pow(C.upgrades.mult, upg) : 1) * synergyMult(s, def.id);
  }
  // permanent bps that one more copy (or the next upgrade) adds
  function itemGain(s, d, id) {
    var def = itemDef(id), n = s.items[id] || 0, u = upgTier(s, id);
    return (itemBpsAt(s, def, n + 1, u) - itemBpsAt(s, def, n, u)) * d.globalMult;
  }
  function upgGain(s, d, id) {
    var def = itemDef(id), n = s.items[id] || 0, u = upgTier(s, id);
    return (itemBpsAt(s, def, n, u + 1) - itemBpsAt(s, def, n, u)) * d.globalMult;
  }
  // seconds of permanent bps the next purchase needs to pay for itself: cost / gain
  function payback(s, d, id, upgrade) {
    var g = upgrade ? upgGain(s, d, id) : itemGain(s, d, id), c = upgrade ? upgCost(s, id) : itemCost(s, id, 1, d.mostExpensive);
    return g > 0 ? c / g : Infinity;
  }
  // the purchase with the lowest payback, among everything (affordable only if onlyAffordable)
  function bestBuy(s, d, onlyAffordable) {
    var best = null;
    C.items.forEach(function (def) {
      var c = itemCost(s, def.id, 1, d.mostExpensive);
      if (onlyAffordable && c > s.benzene) return;
      var pb = payback(s, d, def.id, false);
      if (!best || pb < best.payback) best = { id: def.id, upgrade: false, payback: pb, cost: c };
    });
    availableUpgrades(s).forEach(function (u) {
      if (onlyAffordable && u.cost > s.benzene) return;
      var pb = payback(s, d, u.id, true);
      if (!best || pb < best.payback) best = { id: u.id, upgrade: true, payback: pb, cost: u.cost };
    });
    return best;
  }
  // keep buying the lowest-payback thing you can afford
  function smartBuy(s, max) {
    var n = 0, lim = max || C.smartBuyMax;
    while (n < lim) {
      var d = derive(s), b = bestBuy(s, d, true);
      if (!b) break;
      var okb = b.upgrade ? buyUpgrade(s, b.id) : buyItem(s, b.id, 1) === 1;
      if (!okb) break;
      n++;
    }
    if (n) s.smartBuys++;
    return n;
  }

  function colaCost(s) { return C.cola.cost * (1 - C.mockCut * dtier(s, 'mock')) * (1 - productBoost(s, 'sulfonic')); }
  function buyCola(s) {
    if (s.cola >= 1) return false;
    var c = colaCost(s);
    if (s.benzene < c) return false;
    s.benzene -= c; s.cola = 1;
    s.runBought = s.ascBought = true;
    return true;
  }

  /* ---------------- Daniel store ---------------- */
  // [v3.2] the next tier costs (tier + 1) x the listed price
  function danielCost(s, id) { var def = danielDef(id); return def ? def.cost * ((s.daniel[id] || 0) + 1) : Infinity; }
  function buyDaniel(s, id) {
    var def = danielDef(id); if (!def) return false;
    var tier = s.daniel[id] || 0;
    var c = danielCost(s, id);
    if (inPaper(s, 'p2') || tier >= def.max || s.eyes < c) return false;
    s.eyes -= c;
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
  function click(s, d, opt) {
    if (inPaper(s, 'p1')) return 0;
    d = d || derive(s);
    var sm = streakStep(s, !!(opt && opt.resonance), opt && opt.t);
    var gain = Math.min(MAXN, d.bpc * (opt && opt.resonance ? C.resonanceMult : 1) * sm);
    addBenzene(s, gain);
    C.snacks.forEach(function (sn) { if (sn.sec && (s.snacks[sn.id] || 0) >= 1) s.buffs[sn.id] = s.time + sn.sec; });
    s.clicks++; s.clickEarned = Math.min(MAXN, s.clickEarned + gain);
    if (opt && opt.resonance) s.resHits++;
    if (s.cola >= 1) s.buffs.sugar = s.time + (hasPerk(s, 'perylene') ? C.perks.perySec : C.cola.buffSeconds);
    return gain;
  }
  // [v4] resonance streak: resonance hits that land on a 0.5 s beat (one or two beats after the last) build a streak.
  // t is the click time in seconds (any clock); without it the streak is left alone. Returns the click multiplier.
  function streakStep(s, res, t) {
    var K = C.streak;
    if (t == null) return 1 + K.per * Math.min(s.streak, K.max);
    if (!res) { s.streak = 0; return 1; }
    var dt = t - s.streakT, k = Math.round(dt / K.beat);
    s.streak = s.streak > 0 && k >= 1 && k <= 2 && Math.abs(dt - k * K.beat) <= K.window ? s.streak + 1 : 1;
    s.streakT = t;
    if (s.streak > s.streakBest) s.streakBest = s.streak;
    return 1 + K.per * Math.min(s.streak, K.max);
  }
  function goldenLife(s) { return hasPerk(s, 'naphthalene') ? C.perks.naphLife : C.golden.lifeSec; }
  function goldenPair(s) { return hasPerk(s, 'pyrene') ? C.perks.pyrenePair : 0; }

  function goldenChance(s, dt, d) {
    var rate = (d || derive(s)).goldPerMin;
    return 1 - Math.exp(-rate / 60 * dt);
  }

  function clickGolden(s, rng) {
    var G = C.golden, X = C.goldenRare, rand = rng || Math.random;
    var r = rand();
    s.goldenClicks++;
    if (r >= X.sextetAt && !inPaper(s, 'p6')) { // [v4] rare kinds
      if (r >= X.stormAt) return { type: 5, rings: X.stormRings, sec: X.stormSec };
      if (r >= X.flipAt) { s.buffs.flip = 1; return { type: 4 }; }
      var own = ownedItems(s);
      if (own.length) {
        var it = own[Math.floor(rand() * own.length) % own.length];
        s.buffs.sextet = s.time + X.sextetSec; s.buffs.sextetIdx = C.items.indexOf(it);
        return { type: 3, item: it.id, mult: 1 + X.sextetPer * (s.items[it.id] || 0), sec: X.sextetSec };
      }
    }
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

  // [v4] one small ring of a Ring storm: 3 s of permanent bps
  function stormHit(s, d) {
    var g = Math.min(MAXN, (d || derive(s)).permBps * C.goldenRare.stormBpsSec);
    addBenzene(s, g);
    return g;
  }

  /* ---------------- machinery takeover ---------------- */
  function takeoverReturn(s) {
    var T = C.takeover, el = s.time - s.takeover.start;
    var base = el <= T.fastSec ? T.returnFast : el <= T.midSec ? T.returnMid : T.returnSlow;
    return base + C.panda.oreoTakeover * s.panda.oreo + (hasPerk(s, 'triphenylene') ? C.perks.triReturn : 0);
  }
  function maybeTakeover(s) {
    var T = C.takeover, to = s.takeover;
    var p4 = inPaper(s, 'p4') || s.mod === 'machines';
    if (to.active || (!p4 && (s.panda.torch < 1 || s.benzene < T.threshold)) || !(s.benzene > 0)) return false;
    if (s.time - to.last < takeoverCooldown(s)) return false;
    var grab = hasPerk(s, 'triphenylene') ? 0 : s.benzene * T.instantSteal * (s.synthDone.kevlar ? 0.9 : 1);
    to.cut = 0;
    s.benzene -= grab;
    to.active = true; to.stolen = grab; to.start = s.time;
    s.takeovers++;
    return true;
  }
  // [v4] share of bps the machines divert: 50%, minus 10 points per spark you tapped, 10% less with Kevlar
  function stealShare(s) { return C.takeover.bpsSteal * Math.max(0, 1 - C.sparkCut * (s.takeover.cut || 0)) * (s.synthDone.kevlar ? 0.9 : 1); }
  function sparkHit(s) {
    if (!s.takeover.active || (s.takeover.cut || 0) >= C.sparkMax) return false;
    s.takeover.cut = (s.takeover.cut || 0) + 1; s.sparks++;
    return true;
  }
  function takeoverCooldown(s) {
    return inPaper(s, 'p4') ? C.p4Cooldown : s.mod === 'machines' ? C.modTakeoverSec : C.takeover.cooldownSec / (1 + C.machineLoad * machineLoad(s));
  }
  function destroyMachines(s) {
    var to = s.takeover;
    if (!to.active) return 0;
    var back = to.stolen * takeoverReturn(s);
    s.benzene = Math.min(MAXN, s.benzene + back);
    var extra = back - to.stolen;
    if (extra > 0) { s.runEarned = Math.min(MAXN, s.runEarned + extra); s.totalEarned = Math.min(MAXN, s.totalEarned + extra); }
    to.active = false; to.stolen = 0; to.last = s.time; to.cut = 0;
    return back;
  }

  /* ---------------- heated cursor & robots ---------------- */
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
    if (autoOn(s, 'daniel')) { // Heated lattice: also buy the cheapest Daniel upgrade, repeatedly
      for (var j = 0; j < 20; j++) {
        var pick = null;
        for (var q = 0; q < C.daniel.length; q++) {
          var dd = C.daniel[q];
          var dc = danielCost(s, dd.id);
          if ((s.daniel[dd.id] || 0) < dd.max && dc <= s.eyes && (!pick || dc < danielCost(s, pick.id))) pick = dd;
        }
        if (!pick || !buyDaniel(s, pick.id)) break;
        bought++;
      }
    }
    return bought;
  }
  // [v5.5] the Paper 2 robot buys building upgrades (cheapest first). Buying buildings is the Heated Cursor's job,
  // so the two never do the same thing.
  function autoBuyItems(s) {
    if (!autoOn(s, 'items')) return 0;
    var n = 0;
    for (var k = 0; k < C.autoBuyPerTick; k++) {
      var ups = availableUpgrades(s), u = ups[0];
      if (!u || !(u.cost <= s.benzene) || !buyUpgrade(s, u.id)) break;
      n++;
    }
    return n;
  }
  // [v5.5] Smart buy opens with your first prestige, so the early game is played by hand
  function smartBuyUnlocked(s) { return s.prestigeTotal >= 1 || s.ascends >= 1 || (s.tiles || 0) >= 1; }

  /* ---------------- ring fusion ---------------- */
  // [v4] the outer ring opens with the Lattice node, once the molecule is coronene
  function boardFull(s) { return s.fusion.slots.length >= (s.lattice.circum2 ? 37 : s.lattice.circum ? 19 : 7); }
  function ringBankRings(s) { return boardFull(s) ? Math.min(Math.max(0, s.rings | 0), C.ringBank.cap) : 0; }
  function outerOpen(s) { return !!s.lattice.circum && s.fusion.slots.length >= 7; }
  function outer2Open(s) { return !!s.lattice.circum2 && outerOpen(s) && s.fusion.slots.length >= 19; }
  function fusionCost(s, count) {
    var n = s.fusion.slots.length, c = 0;
    if (n >= 7) return count * C.circum.ringCost;
    for (var j = 0; j < count; j++) c += n + j;     // the k-th fusion costs k rings
    if (n === 1 && rewardShare(s, 'p5') > 0) c -= 1; // Paper 5: first fusion is free
    return c;
  }
  function fusePreview(s, adds) {
    var maxSlot = outer2Open(s) ? 36 : outerOpen(s) ? 18 : 6;
    adds = (adds || []).filter(function (x, i, a) { return x >= 1 && x <= maxSlot && a.indexOf(x) === i && s.fusion.slots.indexOf(x) < 0; });
    if (adds.some(function (x) { return x > 6; }) && s.fusion.slots.length < 7) return { ok: false, reason: 'radical', cost: fusionCost(s, adds.length), adds: adds };
    if (!adds.length) return { ok: false, reason: 'empty' };
    if (inPaper(s, 'p5')) return { ok: false, reason: 'paper' };
    var mol = molOf(s.fusion.slots.concat(adds));
    var cost = fusionCost(s, adds.length);
    if (!mol) return { ok: false, reason: 'radical', cost: cost, adds: adds };
    return { ok: s.rings >= cost, reason: s.rings >= cost ? '' : 'rings', mol: mol, cost: cost, adds: adds };
  }
  function fuse(s, adds) {
    var pv = fusePreview(s, adds);
    if (!pv.ok) { if (pv.reason === 'radical') s.fusionTries++; return null; }
    s.rings -= pv.cost;
    s.fusion.slots = s.fusion.slots.concat(pv.adds);
    s.fusion.steps.push(pv.adds.slice());
    if (!pv.mol.outer && s.fusion.route.indexOf(pv.mol.id) < 0) s.fusion.route.push(pv.mol.id); // outer molecules have no perk of their own
    if (pv.mol.id === 'bep' && s.fusion.bepAt < 0) s.fusion.bepAt = s.prestigeAsc;
    if (!s.gallery[pv.mol.id]) s.gallery[pv.mol.id] = Date.now();
    s.fusion.aza = (s.fusion.aza || []).filter(function (a) { return isAzaSite(s, a[0], a[1]); }); // an N on a new fusion carbon is lost
    return pv.mol;
  }
  function autoFuse(s) {
    if (!autoOn(s, 'fuse') || inPaper(s, 'p5')) return null;
    var plan = s.fusionLast.length ? s.fusionLast : C.defaultRoute, done = null;
    for (var i = 0; i < plan.length; i++) {
      var step = plan[i].filter(function (x) { return s.fusion.slots.indexOf(x) < 0; });
      if (!step.length) continue;
      var pv = fusePreview(s, step);
      if (pv.reason === 'rings') break;
      if (pv.ok) { done = fuse(s, step); continue; }
    }
    return done;
  }
  // A recorded fusion route is a list of steps (slot lists). Its size is how many rings it fuses (0..6).
  function routeSize(steps) {
    var seen = {};
    (steps || []).forEach(function (st) { st.forEach(function (x) { if (x >= 1 && x <= 6) seen[x] = 1; }); });
    return Object.keys(seen).length;
  }
  function routeMol(steps) {
    var sl = [0];
    (steps || []).forEach(function (st) { st.forEach(function (x) { if (sl.indexOf(x) < 0) sl.push(x); }); });
    return molOf(sl);
  }
  function routeComplete(steps) { return routeSize(steps) === 6; }
  // Ascend keeps a completed route: a route only replaces the saved one when it reaches coronene,
  // or when the saved one is unfinished and the new one goes further.
  function recordRoute(s) {
    var st = s.fusion.steps;
    if (!st.length) return false;
    var done = routeComplete(st), old = s.fusionLast;
    if (done || (!routeComplete(old) && routeSize(st) > routeSize(old))) {
      s.fusionLast = st.map(function (x) { return x.slice(); });
      return true;
    }
    return false;
  }
  function clearRoute(s) { s.fusionLast = []; }
  function freshFusion(s) {
    var f = { slots: [0], route: ['benzene'], steps: [], bepAt: -1, aza: [] };
    if (s.lattice.circum2) { // [v5] start at coronene along your last route (or the standard one); its perks come with it
      var plan = s.fusionLast && routeComplete(s.fusionLast) ? s.fusionLast : C.defaultRoute;
      plan.forEach(function (st) { var add = st.filter(function (x) { return x <= 6 && f.slots.indexOf(x) < 0; }); if (!add.length) return;
        var m = molOf(f.slots.concat(add)); if (!m) return; f.slots = f.slots.concat(add); f.steps.push(add.slice()); if (!m.outer && f.route.indexOf(m.id) < 0) f.route.push(m.id); }); // outer molecules have no perk, so no route step
      if (f.route.indexOf('bep') >= 0) f.bepAt = 0;
      if (f.slots.length === 7) {
        for (var rep = 0; rep < 12 && f.slots.length < 19; rep++) {
          var got = false;
          for (var q = 7; q <= 18 && !got; q++) if (f.slots.indexOf(q) < 0 && molOf(f.slots.concat([q]))) { f.slots.push(q); f.steps.push([q]); got = true; }
          for (var a2 = 7; a2 <= 18 && !got; a2++) for (var b2 = a2 + 1; b2 <= 18 && !got; b2++)
            if (f.slots.indexOf(a2) < 0 && f.slots.indexOf(b2) < 0 && molOf(f.slots.concat([a2, b2]))) { f.slots.push(a2, b2); f.steps.push([a2, b2]); got = true; }
          if (!got) break;
        }
        return f;
      }
      f = { slots: [0], route: ['benzene'], steps: [], bepAt: -1, aza: [] };
    }
    if (s.lattice.nucleation) { f.slots = [0, 1]; f.route.push('naphthalene'); f.steps.push([1]); }
    return f;
  }

  /* ---------------- reaction bench ---------------- */
  function benchUnlocked(s) { return s.prestigeTotal >= 1 || s.ascends >= 1; }
  function benchSlots(s) { return 1 + (hasPerk(s, 'pyrene') ? 1 : 0) + (s.lattice.bench ? 1 : 0); }
  function yieldRange(s) {
    var B = C.bench;
    return [Math.min(B.yMax, B.yMin + B.catalystStep * dtier(s, 'catalyst')), B.yMax];
  }
  function reactionCost(s) { return s.benzene * C.bench.costShare; }
  function canReact(s, id) {
    var rx = rxDef(id);
    if (!rx || !benchUnlocked(s) || s.bench.slots.length >= benchSlots(s)) return false;
    if (rx.needs && !productBoost(s, rx.needs)) return false;
    for (var i = 0; i < s.bench.slots.length; i++) if (s.bench.slots[i].rx === id) return false;
    return hasReagent(s, id);
  }
  // heat (0..1, optional): share of the heating game spent in the window; without it the yield is random
  function startReaction(s, id, rng, heat) {
    if (!canReact(s, id)) return false;
    var rx = rxDef(id), yr = yieldRange(s);
    if (rx.needs) delete s.bench.active[rx.needs];
    useReagent(s, id);
    s.bench.slots.push({ rx: id, start: s.time, y: heat != null ? heatYield(s, heat) : yr[0] + (yr[1] - yr[0]) * (rng || Math.random)() });
    s.benchRuns++;
    return true;
  }
  function processBench(s) {
    var done = [], keep = [];
    s.bench.slots.forEach(function (sl) {
      if (s.time - sl.start >= C.bench.sec) {
        var rx = rxDef(sl.rx);
        s.bench.active[rx.product] = { until: s.time + C.bench.dur, y: sl.y };
        done.push({ rx: rx, y: sl.y });
      } else keep.push(sl);
    });
    s.bench.slots = keep;
    for (var k in s.bench.active) if (!(s.bench.active[k].until > s.time)) delete s.bench.active[k];
    return done;
  }

  /* ---------------- exam papers ---------------- */
  var RUN_KEYS = ['benzene', 'runEarned', 'items', 'upg', 'snacks', 'cola', 'buffs', 'takeover', 'runBought', 'runTime', 'bench', 'order', 'orderNext'];
  function paperDef(id) { for (var i = 0; i < C.papers.length; i++) if (C.papers[i].id === id) return C.papers[i]; return null; }
  function papersUnlocked(s) { return s.ascends >= 1 || s.tiles >= 1; }
  function gradeFor(def, t) {
    var st = C.gradeSteps;
    for (var i = 0; i < st.length; i++) if (t <= def.T * st[i]) return 7 - i;
    return 1;
  }
  function gradeName(g) { return ['', '1', '2', '3', '4', '5', '5*', '5**'][g] || '—'; }
  function startPaper(s, id) {
    var def = paperDef(id);
    if (!def || s.paper.id || !papersUnlocked(s)) return false;
    var saved = {};
    RUN_KEYS.forEach(function (k) { saved[k] = JSON.parse(JSON.stringify(s[k])); });
    var target = prestigeReq(s) * (id === 'p8' ? C.p8Target : 1);
    resetRun(s);
    s.bench = { slots: [], active: {} };        // the bench is put aside too: a paper starts with no reaction boosts
    if (id === 'p1') s.benzene = Math.max(s.benzene, itemCost(s, 'cursor', 1)); // no clicks: enough for one Cursor
    saved.counts = { resHits: s.resHits, goldenClicks: s.goldenClicks, benchRuns: s.benchRuns }; // [v4] lifetime counters the paused order reads
    s.paper = { id: id, start: s.time, target: target, saved: saved };
    return true;
  }
  function endPaper(s) {
    var sv = s.paper.saved, away = s.time - s.paper.start;
    if (sv) RUN_KEYS.forEach(function (k) { if (k in sv) s[k] = sv[k]; });
    if (sv && sv.bench && away > 0) { // the put-aside bench was paused during the paper
      s.bench.slots.forEach(function (sl) { sl.start += away; });
      for (var k in s.bench.active) s.bench.active[k].until += away;
    }
    if (sv && away > 0) { // [v3.4] a lab order open when the paper started was paused too
      if (s.order.kind) s.order.until += away;
      s.orderNext += away;
    }
    // [v4] hits, golden benzene and reactions made inside the paper don't count toward the paused order
    var cnt = sv && sv.counts, ok2 = { hits: 'resHits', golden: 'goldenClicks', bench: 'benchRuns' }[s.order.kind];
    if (cnt && ok2 && ok2 in cnt) s.order.base += s[ok2] - cnt[ok2];
    s.paper = { id: '', start: 0, target: 0, saved: null };
  }
  function abandonPaper(s) { if (!s.paper.id) return false; endPaper(s); return true; }
  function checkPaper(s) {
    var id = s.paper.id;
    if (!id || s.runEarned < s.paper.target) return null;
    var def = paperDef(id), t = s.time - s.paper.start, g = gradeFor(def, t);
    s.papers[id] = Math.max(s.papers[id] || 0, g);
    endPaper(s);
    return { id: id, def: def, grade: g, time: t };
  }

  /* ---------------- tick ---------------- */
  function tick(s, dt) {
    var d = derive(s);
    var prod = d.bps * dt;
    if (s.takeover.active) {
      var st = prod * stealShare(s);
      s.takeover.stolen = Math.min(MAXN, s.takeover.stolen + st);
      // stolen benzene still counts as earned (the machines made it)
      s.runEarned = Math.min(MAXN, s.runEarned + st);
      s.totalEarned = Math.min(MAXN, s.totalEarned + st);
      prod -= st;
    }
    addBenzene(s, prod);
    s.time += dt; s.runTime += dt; s.ascTime += dt;
    if (d.bps > s.highestBps) s.highestBps = d.bps;
    processPlants(s, dt);
    var events = { takeover: maybeTakeover(s), heated: heatedBuy(s) + autoBuyItems(s), bench: processBench(s) };
    if (s.takeover.active && autoOn(s, 'destroy') && s.time - s.takeover.start >= 1) {
      events.destroyed = { pct: takeoverReturn(s), back: destroyMachines(s) };
    }
    events.paper = checkPaper(s);
    events.order = tickOrder(s, d);
    if (autoOn(s, 'prestige') && canPrestige(s)) events.prestiged = prestige(s);
    events.fused = autoFuse(s);
    events.autoGolden = autoOn(s, 'golden');
    if (s.time >= s.hist.next) {
      s.hist.bps.push([Math.round(s.time), Math.log(Math.max(1, d.bps)) / Math.LN10]);
      if (s.hist.bps.length > 240) s.hist.bps = s.hist.bps.filter(function (_, i) { return i % 2 === 0; });
      s.hist.next = s.time + C.historyEvery;
    }
    return events;
  }

  /* ---------------- lab orders [v3] ---------------- */
  var ORDER_FROM = ['Billy', 'Daniel', 'The red pandas'];
  function emptyOrder() { return { id: '', kind: '', item: '', target: 0, base: 0, until: 0, reward: '', from: '', extra: 0 }; }
  function buyCount(s) { var n = upgCount(s); for (var k in s.items) n += s.items[k]; return n; }
  function ownedItems(s) { return C.items.filter(function (it) { return (s.items[it.id] || 0) > 0; }); }
  function orderProgress(s) {
    var o = s.order; if (!o.kind) return 0;
    var have = o.kind === 'make' ? s.runEarned : o.kind === 'buy' ? (s.items[o.item] || 0)
      : o.kind === 'hits' ? s.resHits : o.kind === 'nobuy' ? s.runEarned : o.kind === 'upgrade' ? upgCount(s)
      : o.kind === 'bench' ? s.benchRuns : s.goldenClicks;
    return Math.max(0, Math.min(1, (have - o.base) / o.target));
  }
  function newOrder(s, d, rng) {
    var r = rng || Math.random, O = C.orders, kinds = ['make', 'buy', 'hits'];
    if (d.goldPerMin >= 0.5) kinds.push('golden');
    if (inPaper(s, 'p1')) kinds = ['make', 'buy'];
    var own = ownedItems(s);
    if (!own.length) kinds = kinds.filter(function (k) { return k !== 'buy'; });
    // [v4] extra kinds, picked on a separate roll
    var extras = [];
    if (!inPaper(s, 'p1')) {
      if (own.length) extras.push('nobuy');
      if (availableUpgrades(s).length) extras.push('upgrade');
      if (benchUnlocked(s) && s.bench.slots.length < benchSlots(s)) extras.push('bench');
      if (d.goldPerMin >= 1) extras.push('golden2');
    }
    var kind = extras.length && r() < C.ordersExtraChance ? extras[Math.floor(r() * extras.length) % extras.length] : kinds[Math.floor(r() * kinds.length)], o = emptyOrder();
    o.kind = kind; o.from = ORDER_FROM[Math.floor(r() * ORDER_FROM.length)];
    var first = s.ordersDone + s.ordersMissed === 0;
    o.until = s.time + O.life + (kind === 'hits' ? O.hitsExtra : 0) + (first ? O.firstExtra : 0); o.id = 'o' + (s.ordersDone + s.ordersMissed + 1);
    if (kind === 'make') { o.base = s.runEarned; o.target = Math.max(100, d.permBps * O.makeSec); o.reward = 'shard'; }
    else if (kind === 'buy') { o.item = own[Math.floor(r() * own.length)].id; o.base = s.items[o.item]; o.target = O.buyN; o.reward = 'shard'; }
    else if (kind === 'hits') { o.base = s.resHits; o.target = O.hits; o.reward = 'rush'; }
    else if (kind === 'nobuy') { o.base = s.runEarned; o.target = Math.max(100, d.permBps * C.noBuySec); o.extra = buyCount(s); o.reward = 'shard'; }
    else if (kind === 'upgrade') { o.base = upgCount(s); o.target = 1; o.reward = 'rush'; }
    else if (kind === 'bench') { o.base = s.benchRuns; o.target = 1; o.reward = 'shard'; }
    else if (kind === 'golden2') { o.kind = 'golden'; o.base = s.goldenClicks; o.target = 2; o.reward = 'shard'; }
    else { o.base = s.goldenClicks; o.target = 1; o.reward = 'rush'; }
    return o;
  }
  function tickOrder(s, d, rng) {
    var O = C.orders, o = s.order;
    if (s.paper.id && s.paper.id !== 'p1') { if (o.kind) s.order = emptyOrder(); return null; }
    if (o.kind) {
      if (orderProgress(s) >= 1) {
        s.ordersDone++;
        var got = { done: true, order: o, ring: false };
        if (o.reward === 'rush') s.buffs.order = s.time + O.rushSec;
        else {
          var sh = s.buffs.flip ? 2 : 1; s.buffs.flip = 0; got.shards = sh;   // [v4] Kekulé flip doubles shards
          s.shards += sh;
          while (s.shards >= O.shardsPerRing) { s.shards -= O.shardsPerRing; s.rings++; s.ringsTotal++; got.ring = true; }
        }
        s.order = emptyOrder(); s.orderNext = s.time + O.every + (rng || Math.random)() * O.jitter;
        return got;
      }
      if (s.time >= o.until || (o.kind === 'nobuy' && buyCount(s) !== o.extra)) {
        s.ordersMissed++; s.order = emptyOrder();
        s.orderNext = s.time + O.every + (rng || Math.random)() * O.jitter;
        return { missed: true, order: o };
      }
      return null;
    }
    if (s.time >= s.orderNext && (s.runEarned > 0 || s.prestigeTotal > 0)) {
      s.order = newOrder(s, d, rng);
      return { started: true, order: s.order };
    }
    return null;
  }

  /* ---------------- prestige & ascend ---------------- */
  // [v5] x6 per ascension for the first ascendReqSoftAt ascensions, then x3: R_a = R_0 * 6^min(a,6) * 3^max(0,a-6)
  function ascMult(s) { var a = (s.ascLayer || 0) + (s.ascCarry || 0), k = C.ascendReqSoftAt; return Math.pow(C.ascendReqMult, Math.min(a, k)) * Math.pow(C.ascendReqLate, Math.max(0, a - k)); }
  function prestigeReq(s) {
    var n = s.prestigeAsc, at = s.fusion.bepAt;
    if (at >= 0 && at <= n && hasPerk(s, 'bep')) return C.prestigeBase * ascMult(s) * Math.pow(C.prestigeGrowth, at) * Math.pow(C.perks.bepGrowth, n - at);
    return C.prestigeBase * ascMult(s) * Math.pow(C.prestigeGrowth, n);
  }
  function nextPrestigeGrowth(s) { return hasPerk(s, 'bep') && s.fusion.bepAt >= 0 ? C.perks.bepGrowth : C.prestigeGrowth; }
  function canPrestige(s) { return !s.paper.id && s.runEarned >= prestigeReq(s); }
  // [v4] overflow eyes: +1 for every extra x1.8 (the prestige growth) past the goal
  function overflowEyes(s) {
    var R = prestigeReq(s);
    if (!(s.runEarned >= R) || !(R > 0)) return 0;
    return Math.max(0, Math.floor(Math.log(s.runEarned / R) / Math.log(C.prestigeGrowth) + 1e-9));
  }
  function nextEyeAt(s) { return prestigeReq(s) * Math.pow(C.prestigeGrowth, overflowEyes(s) + 1); }
  function eyesOnPrestige(s) { return C.eyesPerPrestige + dtier(s, 'eyepp') + (hasPerk(s, 'bghip') ? C.perks.bghipEyes : 0) + overflowEyes(s); }

  function resetRun(s) {
    s.benzene = 0; s.runEarned = 0; s.items = {}; s.cola = 0;
    s.buffs = { sugar: 0, gold1: 0, gold1Share: 0, gold2: 0, order: 0, sextet: 0, sextetIdx: 0, flip: 0, tea: 0, noodle: 0, bun: 0, anti: s.buffs.anti || 0, dye: 0 };
    s.order = emptyOrder(); s.orderNext = s.time + C.orders.firstAt; s.upg = {};
    s.takeover = { active: false, stolen: 0, start: 0, last: -1e12, cut: 0 }; s.snacks = {};
    s.runBought = false; s.runTime = 0;
    if (s.panda.redPanda >= 1) addBenzene(s, C.panda.luckBenzene * pandaBase(s));
  }

  function prestige(s) {
    if (!canPrestige(s)) return 0;
    var gain = eyesOnPrestige(s);
    if (!s.runBought) s.flags.selfReliance = true;
    s.eyes += gain; s.eyesTotal += gain;
    s.prestigeAsc++; s.prestigeTotal++;
    s.rings += C.ringsPerPrestige; s.ringsTotal += C.ringsPerPrestige;
    s.hist.marks.push(Math.round(s.time)); if (s.hist.marks.length > 100) s.hist.marks.shift();
    s.hist.runs.push(Math.round(s.runTime)); if (s.hist.runs.length > 30) s.hist.runs.shift();
    if (!s.paper.id && s.runTime > 0 && (!s.rec.fastPrestige || s.runTime < s.rec.fastPrestige)) s.rec.fastPrestige = s.runTime;
    resetRun(s);
    return gain;
  }

  function canAscend(s) { return !s.paper.id && s.prestigeAsc >= C.ascendPrestiges; }
  function bambooOnAscend(s) {
    var p = Math.min(s.prestigeAsc, C.bambooBonusCap);
    return C.bambooPerAscend + Math.max(0, Math.floor((p - C.ascendPrestiges) / C.bambooBonusEvery)) + (s.lattice.den ? 1 : 0) + (modDef(s.mod) ? modDef(s.mod).bamboo : 0);
  }
  function crystalsOnAscend(s) {
    if (s.fusion.slots.length < 7) return 0;
    var L = s.fusion.slots.length;
    return C.crystalBase + Math.floor(Math.max(0, s.prestigeAsc - 21) / C.crystalExtraEvery) + (L >= 19 ? C.circum.crystals : 0) + (L === 37 ? C.circum2.crystals : 0) + (s.lattice.twin ? 1 : 0);
  }
  // [v3.4] what ascending keeps: floor(10%) of every building
  function keptOnAscend(s) {
    var keep = {}, total = 0;
    for (var id in s.items) { var kn = Math.floor((s.items[id] || 0) * C.ascendKeep); if (kn > 0) { keep[id] = kn; total += kn; } }
    return { items: keep, total: total };
  }
  // [v4] three rule cards to choose from at this ascend (they rotate with the ascension count)
  function modChoices(s) { var i = (s.ascends || 0) % C.mods.length; return [i, i + 1, i + 3].map(function (k) { return C.mods[k % C.mods.length].id; }); }
  function ascend(s, nextMod) {
    if (!canAscend(s)) return 0;
    var gain = bambooOnAscend(s), cr = crystalsOnAscend(s), choices = modChoices(s);
    if (!s.ascBought) s.flags.hardcore = true;
    s.bamboo += gain; s.bambooTotal += gain; s.ascends++; s.ascLayer = (s.ascLayer || 0) + 1;
    s.crystals += cr; s.crystalsTotal += cr;
    if (s.ascTime > 0 && (!s.rec.fastAscend || s.ascTime < s.rec.fastAscend)) s.rec.fastAscend = s.ascTime;
    s.ascTime = 0; s.refundUsed = false;
    if (s.mod) s.modsDone++;
    s.mod = nextMod && choices.indexOf(nextMod) >= 0 ? nextMod : '';
    s.eyes = 0; s.daniel = {}; s.prestigeAsc = 0; s.ascBought = false;
    s.rings = (s.lattice.memory ? Math.min(1, s.rings) : 0) + (s.lattice.seed ? C.seedRings : 0);
    s.diazo = 0;
    recordRoute(s);
    s.fusion = freshFusion(s);
    s.bench.slots = [];
    var keep = keptOnAscend(s).items;
    resetRun(s);
    s.items = keep;
    return gain;
  }

  /* ================= v5 batch 2: reagent plants, N rings, azo dyes, calorimeter ================= */
  function plantDef(id) { for (var i = 0; i < C.plants.length; i++) if (C.plants[i].id === id) return C.plants[i]; return null; }
  function plantPeriod(s, id) { return C.plantSec / Math.max(1, s.plants[id] || 1) / (s.lattice.pressure ? C.pressureMult : 1); }
  function plantCap(s, id) { return C.plantStockBase + C.plantStockPer * (s.plants[id] || 1); }
  function plantCost(s, id) { var L = s.plants[id] || 1; return L >= C.plantMax ? Infinity : C.plantCost * prestigeReq(s) * Math.pow(C.plantGrowth, L - 1); }
  function buyPlant(s, id) {
    var c = plantCost(s, id);
    if (!plantDef(id) || !(s.benzene >= c)) return false;
    s.benzene -= c; s.plants[id] = (s.plants[id] || 1) + 1;
    return true;
  }
  // [v5.5] how many levels you can afford in a row right now, what they cost, and buying them in one tap
  function plantMaxLevels(s, id) {
    var L = s.plants[id] || 1, b = s.benzene, k = 0;
    while (L + k < C.plantMax) { var c = C.plantCost * prestigeReq(s) * Math.pow(C.plantGrowth, L + k - 1); if (!(c <= b)) break; b -= c; k++; }
    return k;
  }
  function plantMaxCost(s, id) {
    var L = s.plants[id] || 1, k = plantMaxLevels(s, id), c = 0;
    for (var j = 0; j < k; j++) c += C.plantCost * prestigeReq(s) * Math.pow(C.plantGrowth, L + j - 1);
    return c;
  }
  function buyPlantMax(s, id) { var n = 0; while (buyPlant(s, id)) n++; return n; }
  // plants make reagents in order, so NH3 made this tick can feed the Ostwald plant
  function processPlants(s, dt) {
    C.plants.forEach(function (pl) {
      var id = pl.id, per = plantPeriod(s, id), cap = plantCap(s, id);
      s.reagT[id] = (s.reagT[id] || 0) + dt;
      while (s.reagT[id] >= per) {
        if (s.reag[id] >= cap) { s.reagT[id] = 0; break; }
        if (pl.uses && !(s.reag[pl.uses] >= 1)) { s.reagT[id] = per; break; }
        if (pl.uses) s.reag[pl.uses] -= 1;
        s.reag[id] += 1; s.reagT[id] -= per;
      }
    });
  }
  function reagentOf(step) { return C.rxReagent[step] || ''; }
  function hasReagent(s, step) { var r = reagentOf(step); return !r || s.reag[r] >= 1; }
  function useReagent(s, step) { var r = reagentOf(step); if (r) s.reag[r] -= 1; }

  // N rings. A site is a corner [slot, k] of a fused hexagon; it must be a CH (only two ring neighbours).
  function siteKey(slot, k, R) { var p = BZ.Art.hexVerts(BZ.Art.slotHex(slot), R || 30)[k]; return Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100); }
  function isAzaSite(s, slot, k) {
    if (s.fusion.slots.indexOf(slot) < 0 || !(k >= 0 && k < 6) || !BZ.Art) return false;
    var g = BZ.Art.geometry(s.fusion.slots, 30), v = g.V[siteKey(slot, k)];
    return !!v && Object.keys(v).length === 2;
  }
  function normSite(s, slot, k) { // the same corner can belong to two hexagons: use the first fused one
    var key = siteKey(slot, k), sl = s.fusion.slots.slice().sort(function (a, b) { return a - b; });
    for (var i = 0; i < sl.length; i++) for (var j = 0; j < 6; j++) if (siteKey(sl[i], j) === key) return [sl[i], j];
    return [slot, k];
  }
  function azaSites(s) {
    var seen = {}, out = [];
    s.fusion.slots.forEach(function (sl) { for (var k = 0; k < 6; k++) { var key = siteKey(sl, k); if (!seen[key] && isAzaSite(s, sl, k)) { seen[key] = 1; out.push(normSite(s, sl, k)); } } });
    return out;
  }
  function azaInfo(s) {
    var list = (s.fusion.aza || []).filter(function (a) { return a && a.length === 2; }), mol = curMol(s), n = list.length;
    if (!n) return { n: 0, name: mol.name, C: mol.C, H: mol.H, N: 0, named: false };
    var keys = list.map(function (a) { return siteKey(a[0], a[1]); }).sort().join(';');
    var tab = (C.aza.names[mol.id] || {})[keys];
    var name = tab ? tab.charAt(0).toUpperCase() + tab.slice(1) :
      mol.outer ? mol.name + ' with ' + n + ' N' : (n === 1 ? 'Aza' : 'Diaza') + mol.name.charAt(0).toLowerCase() + mol.name.slice(1);
    return { n: n, name: name, C: mol.C - n, H: mol.H - n, N: n, named: !!tab };
  }
  function toggleAza(s, slot, k) {
    if (inPaper(s, 'p5')) return { ok: false, why: 'paper' };
    var a = normSite(s, slot, k), list = s.fusion.aza || (s.fusion.aza = []);
    for (var i = 0; i < list.length; i++) if (list[i][0] === a[0] && list[i][1] === a[1]) { list.splice(i, 1); return { ok: true, removed: true }; }
    if (!isAzaSite(s, a[0], a[1])) return { ok: false, why: 'site' };
    if (list.length >= C.aza.max) return { ok: false, why: 'max' };
    if (!hasReagent(s, 'aza')) return { ok: false, why: 'nh3' };
    useReagent(s, 'aza'); list.push(a); s.azaPlaced++;
    var info = azaInfo(s), first = false;
    if (info.named && !s.gallery['aza:' + info.name]) { s.gallery['aza:' + info.name] = Date.now(); first = true; }
    return { ok: true, info: info, first: first };
  }

  // azo dyes
  function diazoOn(s) { return s.diazo > s.time; }
  function canDiazo(s) { return benchUnlocked(s) && productBoost(s, 'aniline') > 0 && hasReagent(s, 'diazo') && !diazoOn(s); }
  function diazotise(s) { if (!canDiazo(s)) return false; useReagent(s, 'diazo'); s.diazo = s.time + C.diazoSec; return true; }
  function dyeDef(id) { for (var i = 0; i < C.dyes.length; i++) if (C.dyes[i].id === id) return C.dyes[i]; return null; }
  function couple(s, id) {
    var d = dyeDef(id); if (!d || !diazoOn(s)) return null;
    s.diazo = 0; s.dyesMade++;
    var first = !s.dyes[id];
    if (first) { s.dyes[id] = true; s.gallery['dye:' + id] = Date.now(); }
    else s.buffs.dye = s.time + C.dyeBuffSec;
    return { dye: d, first: first };
  }
  // calorimeter: benzene's resonance energy, measured once you have shown benzene is aromatic
  function canCalor(s) { return !s.calorim && !!s.huckel['6,0']; }
  function measureCalor(s) { if (!canCalor(s)) return false; s.calorim = true; return true; }

  /* ================= v5 batch 3: graphene sheet and bulk prestige ================= */
  // [v5] π-stacking counts every crystal up to 60, then only 2√ of the rest (the bigger board hands out crystals fast)
  function stackExp(c) { var S = C.stackingSoftAt; return c <= S ? c : S + 2 * Math.sqrt(c - S); }
  function canTile(s) { return !s.paper.id && s.fusion.slots.length === C.tile.need && (s.ascLayer || 0) >= C.tile.minAsc; }
  // laying a tile: the finished C96H24 flake joins your graphene sheet. This resets everything an ascend resets, plus
  // bamboo, red pandas and the ascension count (the next tile needs 5 more ascensions). Goals keep their level minus 2
  // ascensions. Kept: the Lattice and crystals (+3), exam rewards, plants, finds, dyes, cards, achievements, notebook, gallery.
  function layTile(s) {
    if (!canTile(s)) return false;
    s.tiles++;
    s.crystals += C.tile.crystals; s.crystalsTotal += C.tile.crystals;
    s.bamboo = 0; s.panda = { redPanda: 0, torch: 0, heated: 0, snack: 0, oreo: 0 };
    if (!s.gallery.circumcircumcoronene) s.gallery.circumcircumcoronene = Date.now();
    recordRoute(s);
    s.ascCarry = Math.max(0, (s.ascCarry || 0) + (s.ascLayer || 0) - C.tile.goalBack);
    s.ascLayer = 0; s.prestigeAsc = 0; s.eyes = 0; s.daniel = {}; s.mod = ''; s.ascBought = false; s.ascTime = 0;
    s.rings = s.lattice.seed ? C.seedRings : 0;
    s.fusion = freshFusion(s); s.bench.slots = []; s.diazo = 0;
    resetRun(s); s.items = {};
    return true;
  }
  // the sheet you have built: t tiles of C96H24 joined edge to edge, counted on the hexagon grid (H/C falls toward 0).
  // The sheet holds up to 37 tiles; more tiles still multiply bps.
  var SHEET = {};
  function sheetFormula(t) {
    if (!(t > 0)) return { tiles: 0, C: 0, H: 0 };
    if (SHEET[t]) return SHEET[t];
    var n = 4, a = [n, n - 1], b = [-(n - 1), 2 * n - 1], cells = {}, V = {}, tt = Math.min(t, C.tile.order.length);
    var shifts = C.tile.order.slice(0, tt).map(function (p) { return [p[0] * a[0] + p[1] * b[0], p[0] * a[1] + p[1] * b[1]]; });
    shifts.forEach(function (sh) { for (var q = -n + 1; q < n; q++) for (var rr = -n + 1; rr < n; rr++) if (Math.abs(q + rr) <= n - 1) cells[(q + sh[0]) + ',' + (rr + sh[1])] = [q + sh[0], rr + sh[1]]; });
    Object.keys(cells).forEach(function (k) { BZ.Art.hexVerts(cells[k], 10).forEach(function (p, ix, arr) {
      var key = Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10); V[key] = V[key] || {};
      [arr[(ix + 1) % 6], arr[(ix + 5) % 6]].forEach(function (q2) { V[key][Math.round(q2[0] * 10) + ',' + Math.round(q2[1] * 10)] = 1; }); }); });
    var Cn = Object.keys(V).length, Hn = Object.keys(V).filter(function (k) { return Object.keys(V[k]).length === 2; }).length;
    return (SHEET[t] = { tiles: tt, C: Cn, H: Hn, cells: Object.keys(cells).length });
  }
  // bulk prestige (after the first tile): when this run already passes k goals in a row, take all k at once
  function bulkCount(s) {
    if (!(s.tiles >= 1) || !canPrestige(s)) return 0;
    var k = 0, n0 = s.prestigeAsc, cap = Math.max(0, C.ascendPrestiges - n0);   // never past the ascension point
    for (; k < cap; k++) { s.prestigeAsc = n0 + k; if (!(s.runEarned >= prestigeReq(s))) break; }
    s.prestigeAsc = n0;
    return k;
  }
  function bulkPrestige(s) {
    var k = bulkCount(s); if (k < 2) return { k: 0, eyes: 0 };
    var eyes = 0;
    for (var i = 0; i < k - 1; i++) {
      var g = C.eyesPerPrestige + dtier(s, 'eyepp') + (hasPerk(s, 'bghip') ? C.perks.bghipEyes : 0);
      s.eyes += g; s.eyesTotal += g; eyes += g;
      s.prestigeAsc++; s.prestigeTotal++; s.rings += C.ringsPerPrestige; s.ringsTotal += C.ringsPerPrestige;
    }
    eyes += prestige(s); s.bulkPrestiges++;
    return { k: k, eyes: eyes };
  }

  // [v5] which seasonal skin a date gets ('' for none). Dates are compared as local calendar days.
  function seasonFor(date) {
    var d0 = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime(), DAY = 864e5, hit = '';
    C.seasons.forEach(function (z) {
      if (hit || !z.days) return;
      z.days.forEach(function (ds) { var p = ds.split('-'), t0 = new Date(+p[0], +p[1] - 1, +p[2]).getTime();
        if (d0 >= t0 - z.before * DAY && d0 <= t0 + z.after * DAY) hit = z.id; });
    });
    if (!hit) C.seasons.forEach(function (z) { if (!hit && z.month === date.getMonth() + 1) hit = z.id; });
    return hit;
  }
  function seasonOf(s, date) { var v = s.settings.season || 'auto'; return v === 'off' ? '' : v === 'auto' ? seasonFor(date || new Date()) : v; }

  /* ---------------- coronene crystals: the Lattice ---------------- */
  function nodeDef(id) { for (var i = 0; i < C.lattice.length; i++) if (C.lattice[i].id === id) return C.lattice[i]; return null; }
  function tier2Open(s) { var k = 0; C.lattice.forEach(function (n) { if (!n.tier && s.lattice[n.id]) k++; }); return k >= C.latticeTier2At; }
  function nodeCost(s, id) { var n = nodeDef(id); return !n ? Infinity : n.repeat ? n.cost + (s.anneal || 0) : n.cost; }
  function buyNode(s, id) {
    var n = nodeDef(id);
    if (!n || n.future || (s.lattice[id] && !n.repeat) || (n.tier === 2 && !tier2Open(s))) return false;
    var c = nodeCost(s, id);
    if (s.crystals < c) return false;
    s.crystals -= c; s.lattice[id] = true;
    if (n.repeat) s.anneal = (s.anneal || 0) + 1;
    if (id === 'nucleation' && s.fusion.slots.length === 1) s.fusion = freshFusion(s);
    return true;
  }

  /* ---------------- notebook ---------------- */
  function checkStory(s) {
    var got = [], st = BZ.STORY || [];
    for (var i = 0; i < st.length; i++) for (var j = 0; j < st[i].pages.length; j++) {
      var pg = st[i].pages[j];
      if (s.story[pg.id]) continue;
      var ok = false;
      try { ok = !!pg.when(s); } catch (e) { ok = false; }
      if (ok) { s.story[pg.id] = true; got.push({ chapter: st[i], page: pg }); }
    }
    return got;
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
    processPlants(s, sec);
    return { sec: sec, gain: gain };
  }

  /* ================= v4 batch 2 systems ================= */
  // snacks
  function snackCost(s, id) { var sn = snackDef(id); return sn ? sn.cost * (1 - C.mockCut * dtier(s, 'mock')) * (1 - productBoost(s, 'sulfonic')) : Infinity; }
  function buySnack(s, id) {
    var c = snackCost(s, id);
    if ((s.snacks[id] || 0) >= 1 || !(c <= s.benzene)) return false;
    s.benzene -= c; s.snacks[id] = 1; s.runBought = s.ascBought = true;
    return true;
  }
  // Hückel bench: CnHn with charge q has n - q π electrons
  function huckelKey(n, q) { return n + ',' + q; }
  function huckelInfo(n, q) {
    var pi = n - q, out = { n: n, q: q, pi: pi, key: huckelKey(n, q), name: huckelName(n, q) };
    if (n >= 10 && q !== 0) { out.kind = 'none'; out.why = 'This bench only makes the big rings neutral.'; return out; }
    if (pi < 0) { out.kind = 'none'; out.why = 'Not enough electrons for that charge.'; return out; }
    if (pi % 2) { out.kind = 'radical'; out.why = pi + ' π electrons is an odd number, so one is unpaired: a radical, not a stable ring.'; return out; }
    if (n === 8 && q === 0) { out.kind = 'non'; out.why = 'With 8 π electrons it would be antiaromatic if flat, so it folds into a tub. Not flat, so not aromatic: just non-aromatic.'; return out; }
    if (n === 10) { out.kind = 'non'; out.why = 'It has 10 π electrons, but the hydrogens inside the ring bump into each other, so it cannot lie flat. Non-aromatic.'; return out; }
    if (pi % 4 === 2) { out.kind = 'aromatic'; out.why = 'Flat ring with ' + pi + ' π electrons = 4n + 2 for n = ' + (pi - 2) / 4 + '. Aromatic!'; return out; }
    out.kind = 'anti'; out.why = 'Flat ring with ' + pi + ' π electrons = 4n for n = ' + pi / 4 + '. Antiaromatic: very unstable.';
    return out;
  }
  var HNAMES = { '3,1': 'cyclopropenyl cation', '3,-1': 'cyclopropenyl anion', '4,0': 'cyclobutadiene', '4,2': 'cyclobutadiene dication', '4,-2': 'cyclobutadiene dianion',
    '5,-1': 'cyclopentadienyl anion', '5,1': 'cyclopentadienyl cation', '6,0': 'benzene', '6,2': 'benzene dication', '6,-2': 'benzene dianion',
    '7,1': 'tropylium cation', '7,-1': 'cycloheptatrienyl anion', '8,0': 'cyclooctatetraene', '8,-2': 'cyclooctatetraenide dianion', '8,2': 'cyclooctatetraene dication',
    '10,0': '[10]annulene', '14,0': '[14]annulene', '18,0': '[18]annulene' };
  function huckelName(n, q) { return HNAMES[huckelKey(n, q)] || ('C' + n + 'H' + n + (q ? ' with charge ' + (q > 0 ? '+' : '') + q : '')); }
  function heteroInfo(n, q, x) {
    if (!x || x === 'C') return huckelInfo(n, q);
    var e = null; C.hetero.forEach(function (h) { if (h.n === n && h.q === q && h.x === x) e = h; });
    if (!e) return { n: n, q: q, x: x, pi: 0, key: 'h:' + n + q + x, name: x + ' in a ' + n + '-ring', kind: 'none',
      why: 'This bench only builds the textbook rings with N, O or S: pyridine, pyrrole, furan, thiophene, the pyrylium cation and 2H-pyran.' };
    return { n: n, q: q, x: x, pi: e.kind === 'aromatic' ? 6 : 4, key: 'h:' + e.id, name: e.name + ' (' + e.f + ')', kind: e.kind, why: e.why };
  }
  function huckelAromatic() {
    var out = [];
    C.huckel.sizes.forEach(function (n) { C.huckel.charges.forEach(function (q) { var h = huckelInfo(n, q); if (h.kind === 'aromatic') out.push(h); }); });
    C.hetero.forEach(function (e) { if (e.kind === 'aromatic') out.push(heteroInfo(e.n, e.q, e.x)); });
    return out;
  }
  function tryRing(s, n, q, x) {
    if (C.huckel.sizes.indexOf(n) < 0 || C.huckel.charges.indexOf(q) < 0) return null;
    if (x && C.heteroAtoms.indexOf(x) < 0) return null;
    if (s.time < s.huckelNext) return { wait: s.huckelNext - s.time };
    var h = heteroInfo(n, q, x);
    s.huckelNext = s.time + C.huckel.cooldown; s.huckelTries++;
    if (h.kind === 'aromatic') { h.isNew = !s.huckel[h.key]; s.huckel[h.key] = true; }
    if (h.kind === 'anti') s.buffs.anti = s.time + C.huckel.antiSec;
    return h;
  }
  // directing groups: a second substitution on a product that is active on the bench
  var PARENT = { toluene: 'toluene', nitro: 'nitrobenzene', chloro: 'chlorobenzene', sulfonic: 'benzenesulfonic acid' };
  var GROUP = { toluene: 'methyl', nitro: 'nitro', chloro: 'chloro', sulfonic: 'sulfo', nitration: 'nitro', chlorination: 'chloro' };
  var POSN = { o: 2, m: 3, p: 4 };
  function disubName(base, rx, pos) {
    var g = GROUP[rx], k = POSN[pos];
    if (GROUP[base] === g) return '1,' + k + '-di' + g + 'benzene';
    if (base === 'nitro' || base === 'chloro') { var a = [GROUP[base], g].sort(); return '1-' + a[0] + '-' + k + '-' + a[1] + 'benzene'; }
    return k + '-' + g + PARENT[base];
  }
  function disubMajor(base, pos) { return (C.disub.dir[base] || '').indexOf(pos) >= 0; }
  function canDisub(s, base) {
    var a = s.bench.active[base];
    return benchUnlocked(s) && C.disub.bases.indexOf(base) >= 0 && !!a && a.until > s.time && !(s.di.until > s.time);
  }
  function disub(s, base, rx, pos, rng) {
    if (!canDisub(s, base) || C.disub.reagents.indexOf(rx) < 0 || !POSN[pos] || !hasReagent(s, rx)) return null;
    useReagent(s, rx);
    var yr = yieldRange(s), y = yr[0] + (rng || Math.random)() * (yr[1] - yr[0]), major = disubMajor(base, pos);
    var v = (major ? C.disub.major : C.disub.minor) * y / C.bench.yRef;
    s.di = { name: disubName(base, rx, pos), until: s.time + C.bench.dur, v: v, major: major };
    s.disubRuns++;
    return { name: s.di.name, major: major, y: y, v: v };
  }
  // long syntheses (wall-clock ms)
  function synthDef(id) { for (var i = 0; i < C.synth.length; i++) if (C.synth[i].id === id) return C.synth[i]; return null; }
  function synthUnlocked(s) { return s.prestigeTotal >= C.synthUnlockPrestiges || s.ascends > 0; }
  function startSynth(s, id, now) {
    var def = synthDef(id);
    if (!def || !synthUnlocked(s) || s.synth.id || s.synthDone[id]) return false;
    s.benzene -= s.benzene * C.synthCostShare;
    s.synth = { id: id, start: now, end: now + def.hours * 3600e3 };
    return true;
  }
  function checkSynth(s, now) {
    if (!s.synth.id || now < s.synth.end) return null;
    var def = synthDef(s.synth.id);
    if (def) s.synthDone[def.id] = true;
    s.synth = { id: '', start: 0, end: 0 };
    return def;
  }
  // chemist cards
  var CARD_TEST = {
    faraday: function (s) { return s.totalEarned >= 1e6; },
    mitscherlich: function (s) { return s.prestigeTotal >= 1; },
    kekule: function (s) { return (s.items.formula || 0) >= 1; },
    lonsdale: function (s) { return s.ringsTotal >= 1 && s.fusion.slots.length >= 2; },
    pauling: function (s) { return s.resHits >= 100; },
    huckel: function (s) { return countTrue(s.huckel) >= 1; },
    clar: function (s) { return clarCount(s) >= 3; }
  };
  function checkCards(s) {
    var got = [];
    C.cards.forEach(function (c) { if (!s.cards[c.id] && CARD_TEST[c.id] && CARD_TEST[c.id](s)) { s.cards[c.id] = true; got.push(c); } });
    return got;
  }
  // Daniel loadouts and the once-per-ascension refund
  function danielSpent(s) {
    var tot = 0;
    C.daniel.forEach(function (d) { var k = s.daniel[d.id] || 0; tot += d.cost * k * (k + 1) / 2; });
    return tot;
  }
  function refundDaniel(s) {
    if (s.refundUsed || !danielSpent(s)) return 0;
    var back = danielSpent(s);
    s.eyes += back; s.daniel = {}; s.refundUsed = true;
    return back;
  }
  function saveLoadout(s, i) { if (i !== 0 && i !== 1) return false; s.loadouts[i] = clone(s.daniel); return true; }
  // buy toward a saved build, cheapest missing tier first, until eyes run out
  function loadLoadout(s, i) {
    var want = s.loadouts[i] || {}, n = 0;
    for (var guard = 0; guard < 5000; guard++) {
      var pick = null, pc = Infinity;
      for (var id in want) {
        var d = danielDef(id); if (!d) continue;
        if ((s.daniel[id] || 0) < Math.min(want[id], d.max)) { var c = danielCost(s, id); if (c <= s.eyes && c < pc) { pc = c; pick = id; } }
      }
      if (!pick || !buyDaniel(s, pick)) break;
      n++;
    }
    return n;
  }
  // undo the last purchase: makeUndo(before, s) right after buying, applyUndo(s, u) to take it back
  function buySnapshot(s) { return { benzene: s.benzene, eyes: s.eyes, items: clone(s.items), upg: clone(s.upg), daniel: clone(s.daniel), cola: s.cola, snacks: clone(s.snacks) }; }
  function makeUndo(before, s) {
    var u = before; u.spentB = Math.max(0, before.benzene - s.benzene); u.spentE = Math.max(0, before.eyes - s.eyes);
    return (u.spentB > 0 || u.spentE > 0) ? u : null;
  }
  function applyUndo(s, u) {
    if (!u) return false;
    s.benzene = Math.min(MAXN, s.benzene + u.spentB); s.eyes += u.spentE;
    s.items = clone(u.items); s.upg = clone(u.upg); s.daniel = clone(u.daniel); s.cola = u.cola; s.snacks = clone(u.snacks);
    return true;
  }

  /* ================= v4 batch 3 systems ================= */
  function nmrFamily(id) { for (var i = 0; i < C.nmr.families.length; i++) if (C.nmr.families[i].id === id) return C.nmr.families[i]; return null; }
  function nmrUnlocked(s) { return benchUnlocked(s); }
  // a new puzzle: a family and which isomer made the spectrum
  function nmrNew(s, rng) {
    var r = rng || Math.random, F = C.nmr.families, f = F[Math.floor(r() * F.length) % F.length];
    s.nmr = { fam: f.id, ans: Math.floor(r() * f.isomers.length) % f.isomers.length };
    return s.nmr;
  }
  // [v5.5] which ring hydrogens (and substituents) are the same by symmetry, from the name's locants: 1,2-, 1,3,5- ...
  // The twelve symmetries of the hexagon that keep the substituents in place split the rest into classes;
  // each class is one NMR line. tests/engine.test.js checks these against the spectra in the config.
  function nmrClasses(name) {
    var m = /^(\d(?:,\d)*)-/.exec(name), subs = m ? m[1].split(',').map(Number) : [];
    var syms = [];
    for (var k = 0; k < 6; k++) {
      syms.push(function (k) { return function (p) { return (p - 1 + k) % 6 + 1; }; }(k));
      syms.push(function (k) { return function (p) { return ((k - (p - 1)) % 6 + 6) % 6 + 1; }; }(k));
    }
    var keep = syms.filter(function (g) { return subs.every(function (p) { return subs.indexOf(g(p)) >= 0; }); });
    function orbits(pos) {
      var seen = {}, out = [];
      pos.forEach(function (p) { if (seen[p]) return; var o = []; keep.forEach(function (g) { var q = g(p); if (o.indexOf(q) < 0) o.push(q); }); o.sort(); o.forEach(function (q) { seen[q] = 1; }); out.push(o); });
      return out;
    }
    var hs = [1, 2, 3, 4, 5, 6].filter(function (p) { return subs.indexOf(p) < 0; });
    return { subs: subs, ringH: orbits(hs), groups: orbits(subs) };
  }
  function nmrAnswer(s, pick) {
    if (!s.nmr.fam || s.time < s.nmrNext) return null;
    var right = pick === s.nmr.ans, f = nmrFamily(s.nmr.fam), out = { right: right, answer: f.isomers[s.nmr.ans].name, fam: s.nmr.fam, ans: s.nmr.ans, pick: pick };
    if (right) {
      s.nmrSolved++;
      var sh = s.buffs.flip ? 2 : 1; s.buffs.flip = 0; s.shards += sh; out.shards = sh;
      while (s.shards >= C.orders.shardsPerRing) { s.shards -= C.orders.shardsPerRing; s.rings++; s.ringsTotal++; out.ring = true; }
    }
    s.nmrNext = s.time + (right ? C.nmr.cooldown : C.nmr.wrongCooldown);
    s.nmr = { fam: '', ans: -1 };
    return out;
  }
  // heated reactions: the share of time the temperature stayed in the green window sets the yield
  function heatWindow(s) { var w = C.heat.catalystWiden * dtier(s, 'catalyst'); return [C.heat.lo - w, C.heat.hi + w]; }
  function heatYield(s, frac) { var yr = yieldRange(s), f = Math.max(0, Math.min(1, frac)); return yr[0] + (yr[1] - yr[0]) * f; }
  function makeChoice(s, c) { if (s.choice || (c !== 'help' && c !== 'shut')) return false; s.choice = c; return true; }

  /* ---------------- save / load ---------------- */
  var MAPS = { items: 1, daniel: 1, ach: 1, flags: 1, lattice: 1, story: 1, papers: 1, upg: 1, snacks: 1, huckel: 1, synthDone: 1, cards: 1, gallery: 1, dyes: 1, guides: 1 };
  var BOOLMAPS = { ach: 1, flags: 1, lattice: 1, story: 1, huckel: 1, synthDone: 1, cards: 1, dyes: 1, guides: 1 };
  var CLONE = { active: 1, saved: 1 };
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    for (var k in base) {
      if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
      var b = base[k], v = src[k];
      if (CLONE[k]) base[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? clone(v) : b;
      else if (Array.isArray(b)) base[k] = Array.isArray(v) ? clone(v) : b;
      else if (b && typeof b === 'object') {
        if (MAPS[k]) {
          var o = {};
          if (v && typeof v === 'object') for (var kk in v) {
            if (BOOLMAPS[k]) { if (v[kk]) o[kk] = true; }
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
  // Checks the nested v2 structures a hand-edited or old save could break.
  function fixup(s) {
    // [v5] a save from before the gallery: fill it with what you are known to have made (dated now)
    var now0 = Date.now();
    (s.fusion.route || []).concat(s.fusionLast && s.fusionLast.length ? [routeMol(s.fusionLast) && routeMol(s.fusionLast).id] : []).concat(s.crystalsTotal > 0 ? ['coronene'] : [])
      .forEach(function (id) { if (id && molById(id) && !s.gallery[id]) s.gallery[id] = now0; });
    if (!Array.isArray(s.fusion.aza)) s.fusion.aza = [];
    // [v6] sound: volumes between 0 and 1, sources only built / file / off
    var sn = s.settings.snd, c01 = function (x, d) { x = +x; return isFinite(x) ? Math.max(0, Math.min(1, x)) : d; };
    sn.all = c01(sn.all, C.sound.all);
    C.sound.groups.forEach(function (g) { sn.g[g.id] = c01(sn.g[g.id], g.vol); });
    var cl = function (x, lo, hi, d) { x = +x; return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; };
    sn.music = c01(sn.music, C.sound.music);
    C.sound.events.forEach(function (e) { sn.v[e.id] = c01(sn.v[e.id], 1); if (['built', 'file', 'off'].indexOf(sn.src[e.id]) < 0) sn.src[e.id] = e.def || 'built';
      sn.p[e.id] = cl(sn.p[e.id], 0, C.sound.pitchMax, 0); sn.ts[e.id] = cl(sn.ts[e.id], 0, C.sound.maxSec, 0); sn.te[e.id] = cl(sn.te[e.id], 0, C.sound.maxSec, 0); });
    var f = s.fusion, slots = (f.slots || []).filter(function (x) { return x === (x | 0) && x >= 0 && x <= 36; });
    if (slots.indexOf(0) < 0 || !molOf(slots)) s.fusion = freshFusion(s);
    else {
      f.slots = slots;
      f.route = (f.route || []).filter(function (id) { return typeof id === 'string' && molById(id); });
      if (f.route.indexOf('benzene') < 0) f.route.unshift('benzene');
      var mo = molOf(slots); if (mo && !mo.outer && f.route.indexOf(mo.id) < 0) f.route.push(mo.id);
      f.steps = (f.steps || []).filter(Array.isArray).map(function (st) { return st.filter(function (x) { return x >= 1 && x <= 6; }); });
    }
    s.fusionLast = s.fusionLast.filter(Array.isArray).map(function (st) { return st.filter(function (x) { return x >= 1 && x <= 6; }); });
    s.bench.slots = s.bench.slots.filter(function (sl) { return sl && rxDef(sl.rx) && isFinite(sl.start) && sl.y > 0 && sl.y <= 1; }).slice(0, 3);
    var act = {};
    for (var k in s.bench.active) {
      var a = s.bench.active[k];
      if (rxByProduct(k) && a && isFinite(a.until) && a.y > 0 && a.y <= 1) act[k] = { until: +a.until, y: +a.y };
    }
    s.bench.active = act;
    if (!Array.isArray(s.loadouts) || s.loadouts.length !== 2) s.loadouts = [{}, {}];
    s.loadouts = s.loadouts.map(function (l) { var o = {}; if (l && typeof l === 'object') for (var k in l) { var v = Math.floor(num(l[k])); if (v > 0 && danielDef(k)) o[k] = v; } return o; });
    if (s.synth.id && !synthDef(s.synth.id)) s.synth = { id: '', start: 0, end: 0 };
    if (s.mod && !modDef(s.mod)) s.mod = '';
    if (s.nmr.fam && !(nmrFamily(s.nmr.fam) && nmrFamily(s.nmr.fam).isomers[s.nmr.ans])) s.nmr = { fam: '', ans: -1 };
    if (s.choice !== 'help' && s.choice !== 'shut') s.choice = '';
    if (s.paper.id && !(paperDef(s.paper.id) && s.paper.saved && typeof s.paper.saved === 'object')) s.paper = { id: '', start: 0, target: 0, saved: null };
    if (s.paper.saved && !s.paper.saved.bench) s.paper.saved.bench = clone(s.bench); // v2.1 shared the bench
    if (!autoUnlocked(s, 'items')) s.auto.items = false;
    if (!autoUnlocked(s, 'daniel')) s.auto.daniel = false;
    if (s.paper.saved) {
      var sv = s.paper.saved, ns = newState();
      s.paper.saved = {};
      RUN_KEYS.forEach(function (k) { var o = {}; o[k] = ns[k]; s.paper.saved[k] = merge(o, sv)[k]; });
    }
    ['bps', 'marks', 'runs'].forEach(function (k) {
      s.hist[k] = s.hist[k].filter(function (x) { return Array.isArray(x) ? isFinite(x[0]) && isFinite(x[1]) : isFinite(x); });
    });
    s.fusion.aza = (s.fusion.aza || []).filter(function (a) { return Array.isArray(a) && isAzaSite(s, a[0], a[1]); }).slice(0, C.aza.max);
    return s;
  }
  function serialize(s) { s.lastSeen = Date.now(); return JSON.stringify(s); }
  function deserialize(str) {
    var obj = JSON.parse(str);
    if (!obj || typeof obj !== 'object' || typeof obj.benzene === 'undefined') throw new Error('Not a Benzene Clicker save');
    if (obj && typeof obj === 'object' && obj.ascLayer == null) obj.ascLayer = obj.ascends || 0; // [v5] older saves: every ascension so far counts
    if (obj.guidesInit == null) obj.guidesInit = false;   // [v5.4] older saves: guides for what they already know start as seen
    var s = fixup(merge(newState(), obj));
    if (!('numTier' in obj) && s.benzene >= 1e6) s.numTier = Math.floor(Math.log10(s.benzene) / 3 + 1e-9); // pre-v4 save: no number waves for names already passed
    return s;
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
    serialize: serialize, deserialize: deserialize, soundDefaults: soundDefaults, exportSave: exportSave, importSave: importSave,
    milestoneMult: milestoneMult, tierMult: tierMult, addBenzene: addBenzene,
    // v2
    breakdown: breakdown, molOf: molOf, molById: molById, curMol: curMol, hasPerk: hasPerk, inPaper: inPaper,
    fusionCost: fusionCost, fusePreview: fusePreview, fuse: fuse, crystalsOnAscend: crystalsOnAscend,
    nodeDef: nodeDef, buyNode: buyNode, checkStory: checkStory, chaptersDone: chaptersDone, branchesDone: branchesDone,
    branchKids: branchKids, benchUnlocked: benchUnlocked, benchSlots: benchSlots, yieldRange: yieldRange,
    reactionCost: reactionCost, canReact: canReact, startReaction: startReaction, productBoost: productBoost, rxDef: rxDef,
    papersUnlocked: papersUnlocked, paperDef: paperDef, startPaper: startPaper, abandonPaper: abandonPaper,
    gradeFor: gradeFor, gradeName: gradeName, rewardShare: rewardShare, growth: growth,
    autoUnlocked: autoUnlocked, autoOn: autoOn, machineLoad: machineLoad, takeoverCooldown: takeoverCooldown, maybeTakeover: maybeTakeover, danielTierEff: danielTierEff,
    routeSize: routeSize, routeMol: routeMol, routeComplete: routeComplete, recordRoute: recordRoute, clearRoute: clearRoute,
    goldenLife: goldenLife, goldenPair: goldenPair, nextPrestigeGrowth: nextPrestigeGrowth,
    // v3
    danielCost: danielCost, ascMult: ascMult, keptOnAscend: keptOnAscend,
    starsOf: starsOf, nextStar: nextStar, tickOrder: tickOrder, newOrder: newOrder, orderProgress: orderProgress,
    // v4
    upgCost: upgCost, upgTier: upgTier, upgName: upgName, upgCount: upgCount, upgUnlocked: upgUnlocked, availableUpgrades: availableUpgrades,
    buyUpgrade: buyUpgrade, itemGain: itemGain, upgGain: upgGain, payback: payback, bestBuy: bestBuy, smartBuy: smartBuy, smartBuyUnlocked: smartBuyUnlocked, plantMaxLevels: plantMaxLevels, plantMaxCost: plantMaxCost, buyPlantMax: buyPlantMax,
    stormHit: stormHit, overflowEyes: overflowEyes, nextEyeAt: nextEyeAt, buyCount: buyCount,
    // v4 batch 2
    synergyMult: synergyMult, clarCount: clarCount, snackDef: snackDef, snackCost: snackCost, buySnack: buySnack,
    huckelInfo: huckelInfo, huckelAromatic: huckelAromatic, tryRing: tryRing, disubName: disubName, disubMajor: disubMajor, canDisub: canDisub, disub: disub,
    synthDef: synthDef, synthUnlocked: synthUnlocked, startSynth: startSynth, checkSynth: checkSynth, checkCards: checkCards,
    danielSpent: danielSpent, refundDaniel: refundDaniel, saveLoadout: saveLoadout, loadLoadout: loadLoadout,
    buySnapshot: buySnapshot, makeUndo: makeUndo, applyUndo: applyUndo, streakStep: streakStep, sparkHit: sparkHit, stealShare: stealShare,
    // v4 batch 3
    plantDef: plantDef, plantPeriod: plantPeriod, plantCap: plantCap, plantCost: plantCost, buyPlant: buyPlant, processPlants: processPlants, reagentOf: reagentOf, hasReagent: hasReagent,
    siteKey: siteKey, isAzaSite: isAzaSite, azaSites: azaSites, azaInfo: azaInfo, toggleAza: toggleAza, heteroInfo: heteroInfo,
    diazoOn: diazoOn, canDiazo: canDiazo, diazotise: diazotise, dyeDef: dyeDef, couple: couple, canCalor: canCalor, measureCalor: measureCalor, tier2Open: tier2Open, nodeCost: nodeCost,
    seasonFor: seasonFor, seasonOf: seasonOf,
    canTile: canTile, layTile: layTile, sheetFormula: sheetFormula, bulkCount: bulkCount, bulkPrestige: bulkPrestige, outer2Open: outer2Open,
    fusionBonus: fusionBonus, outerOpen: outerOpen, boardFull: boardFull, ringBankRings: ringBankRings, ascMult: ascMult, modDef: modDef, modChoices: modChoices, nmrFamily: nmrFamily, nmrClasses: nmrClasses, nmrUnlocked: nmrUnlocked,
    nmrNew: nmrNew, nmrAnswer: nmrAnswer, heatWindow: heatWindow, heatYield: heatYield, makeChoice: makeChoice
  };
})(typeof window !== 'undefined' ? window : globalThis);
