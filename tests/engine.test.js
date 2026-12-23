// Run with: node tests/engine.test.js   (no dependencies)
'use strict';
var vm = require('vm'), fs = require('fs'), path = require('path');
var dir = path.join(__dirname, '..', 'js');
var ctx = { console: console, Math: Math, Date: Date, JSON: JSON,
  btoa: function (s) { return Buffer.from(s, 'binary').toString('base64'); },
  atob: function (b) { return Buffer.from(b, 'base64').toString('binary'); },
  unescape: unescape, escape: escape, encodeURIComponent: encodeURIComponent, decodeURIComponent: decodeURIComponent };
ctx.globalThis = ctx; vm.createContext(ctx);
['config', 'format', 'achievements', 'story', 'art', 'engine', 'scenes', 'news', 'i18n', 'lang/ja', 'lang/zh', 'sound', 'wiki'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(dir, f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
});
var BZ = ctx.BZ, E = BZ.Engine, C = BZ.CONFIG;
var pass = 0, fail = 0;
function ok(cond, name) { if (cond) pass++; else { fail++; console.log('FAIL: ' + name); } }
function near(a, b, name, tol) { ok(Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(b)), name + ' (' + a + ' vs ' + b + ')'); }
function fresh() { return E.newState(); }

// clicking
var s = fresh();
near(E.click(s), 1, 'click gives 1 benzene');
near(s.benzene, 1, 'benzene after click');

// costs
s = fresh();
near(E.itemCost(s, 'cursor', 1), 15, 'cursor base cost');
var sum = 0; for (var i = 0; i < 10; i++) sum += 15 * Math.pow(C.costGrowth, i);
near(E.itemCost(s, 'cursor', 10), sum, 'bulk cost = sum of singles', 1e-9);
s.benzene = 12345;
var q = E.maxAffordable(s, 'cursor');
ok(E.itemCost(s, 'cursor', q) <= s.benzene && E.itemCost(s, 'cursor', q + 1) > s.benzene, 'maxAffordable is exact');
ok(E.buyItem(s, 'cursor', 'max') === q && s.benzene >= 0, 'buy max');
s = fresh(); s.benzene = 10;
ok(E.buyItem(s, 'cursor', 1) === 0 && s.benzene === 10, 'cannot buy without benzene');

// milestones & production
s = fresh(); s.items.cursor = 10;
near(E.derive(s).baseBps, 10 * 1 * C.milestoneMult, '10 cursors hit the first milestone');
s.items.cursor = 9;
near(E.derive(s).baseBps, 9, '9 cursors no milestone');
s = fresh(); s.items.formula = 3;
near(E.derive(s).bps, 3 * 117808, 'formula bps');

// daniel tiers
s = fresh(); s.items.cursor = 1; s.daniel.keyboard = 1;
near(E.derive(s).baseBps, 2, 'keyboard tier 1 doubles cursor');
s.daniel.keyboard = 3;
near(E.derive(s).baseBps, 1 + 9, 'keyboard tier 3 = x10');
s = fresh(); s.items.ipad = 100; s.daniel.laptop = 1;
var d = E.derive(s);
near(d.danielMult, 1 + 0.0006 * 100, 'CPU heating');
s = fresh(); s.daniel.robot = 4;
near(E.derive(s).danielMult, 1.2, 'robot +5% each');
s = fresh(); s.daniel.keyboard = 1; s.items.cursor = 25; d = E.derive(s);
near(d.buffer, 2 * 0.005 * d.bps, 'cursor buffer 0.5% per 10 cursors');

// discounts
s = fresh(); s.daniel.mock = 13;
near(E.itemCost(s, 'cursor', 1), 15 * 0.35, 'mock paper 13 tiers = 65% off');
s = fresh(); s.daniel.coat = 1; s.items.tshirt = 30;
near(E.itemCost(s, 'refinery', 1), C.items[9].cost * (1 - 0.03), 'T-shirt challenge on most expensive');
near(E.itemCost(s, 'formula', 1), 2945200, 'no T-shirt discount on cheaper items');
s.items.tshirt = 60;
near(E.itemCost(s, 'refinery', 1), C.items[9].cost * 0.95, 'T-shirt challenge caps at 5%');
s.items.tshirt = 200;
near(E.itemCost(s, 'tshirt', 1), 240 * Math.pow(C.costGrowth, 200) * 0.95, 'discount follows whichever item is most expensive');

// cola
s = fresh(); s.benzene = 1e5;
ok(E.buyCola(s) && !E.buyCola(s), 'cola is one-time');
E.click(s); d = E.derive(s);
ok(d.sugar, 'click with cola starts sugar rush');
s.items.cursor = 1; d = E.derive(s);
near(d.bps, 1.01, 'sugar rush +1% bps');
E.tick(s, 31); ok(!E.derive(s).sugar, 'sugar rush ends after 30s');

// golden
s = fresh(); s.items.formula = 1;
var r = E.clickGolden(s, function () { return 0.1; });
ok(r.type === 1 && E.derive(s).gold1, 'golden effect 1');
near(E.derive(s).bpc, 1 + 0.5 * 117808, 'golden effect 1 adds 50% bps to clicks');
s = fresh(); s.items.formula = 1;
E.clickGolden(s, function () { return 0.7; });
near(E.derive(s).bps, 117808 * 3, 'golden effect 2 = +200% bps');
s = fresh(); s.panda.oreo = 1; s.panda.redPanda = 0;
r = E.clickGolden(s, function () { return 0.1; });
ok(r.share === 10 && r.sec === 5, 'oreo changes effect 1 to +1000% for 5s');
s = fresh(); s.daniel.machine = 10;
near(E.derive(s).goldPerMin, 0.4 + 1, 'benzene machine +0.1/min per tier');

// prestige
s = fresh(); s.runEarned = C.prestigeBase - 1;
ok(!E.canPrestige(s), 'needs the prestige requirement');
s.runEarned = C.prestigeBase; s.items.cursor = 5;
ok(E.prestige(s) === 5 && s.eyes === 5 && !s.items.cursor && s.benzene === 0, 'prestige gives 5 eyes and resets run');
near(E.prestigeReq(s), C.prestigeGrowth * C.prestigeBase, 'requirement grows by prestigeGrowth');
s.daniel.eyepp = 2; ok(E.eyesOnPrestige(s) === 7, 'eye++ adds eyes');
ok(s.flags.selfReliance === true, 'self reliance flag when nothing bought');

// ascend
s = fresh();
[[25, 4], [29, 4], [30, 5], [65, 12], [90, 12]].forEach(function (p) {
  s.prestigeAsc = p[0]; ok(E.bambooOnAscend(s) === p[1], 'bamboo for ' + p[0] + ' prestiges = ' + p[1]);
});
s.prestigeAsc = 24; ok(!E.canAscend(s), 'needs 25 prestiges');
s.prestigeAsc = 25; s.eyes = 9; s.daniel.robot = 3;
ok(E.ascend(s) === 4 && s.eyes === 0 && !s.daniel.robot && s.prestigeAsc === 0 && s.ascends === 1, 'ascend resets false-perm');

// red panda store
s = fresh(); s.bamboo = 100;
var costs = [];
for (i = 0; i < 6; i++) { costs.push(E.pandaCost(s, 'redPanda')); E.buyPanda(s, 'redPanda'); }
ok(costs.join() === '2,4,4,16,2,2', 'red panda costs 2,4,4,16 then 2 (' + costs + ')');
near(E.pandaBase(s), 1 + 0.5 * 2, 'panda #5 and #6 add +50% base each');
s = fresh(); ok(!isFinite(E.pandaCost(s, 'heated')), 'heated cursor needs torch');
s.bamboo = 10; E.buyPanda(s, 'torch'); ok(E.pandaCost(s, 'heated') === 4, 'heated costs 4 after a torch');
E.buyPanda(s, 'heated'); ok(!isFinite(E.pandaCost(s, 'heated')), 'heated is one-time');
s = fresh(); s.panda.redPanda = 1; s.items.formula = 1;
near(E.derive(s).bps, 117808 * 3, 'red panda +200% bps');
near(E.derive(s).bpc, 1.5, 'red panda +50% bpc');
s.runEarned = C.prestigeBase; E.prestige(s); near(s.benzene, 1e6, 'beginner\u2019s luck 1M');
s = fresh(); s.bamboo = 4; s.items.cursor = 1;
near(E.derive(s).bps, 1.2, 'passive +5% bps per bamboo');

// takeover
s = fresh(); s.panda.torch = 1; s.benzene = 3e15;
E.tick(s, 0.05);
ok(s.takeover.active && s.takeovers === 1, 'takeover triggers at 2 Qa with a torch');
var stolen = s.takeover.stolen;
near(stolen, 3e15 * 0.1, 'takeover grabs 10%', 1e-6);
near(E.destroyMachines(s), stolen * 1.25, 'fast destroy returns 125%');
ok(!s.takeover.active, 'takeover ends');
s.time += 1000; s.benzene = 3e15; E.tick(s, 0.05); s.time += 30;
near(E.takeoverReturn(s), 1.2, 'mid destroy 120%');
s.time += 100; near(E.takeoverReturn(s), 1.05, 'slow destroy 105%');
s.panda.oreo = 2; near(E.takeoverReturn(s), 1.25, 'oreo +10% each');

// heated cursor
s = fresh(); s.panda.heated = 1; s.benzene = 1000;
E.tick(s, 0.05);
ok((s.items.cursor || 0) + (s.items.tshirt || 0) > 0, 'heated cursor buys items');

// achievements
ok(BZ.ACHIEVEMENTS.length === 56, '56 achievements');
var ids = BZ.ACHIEVEMENTS.map(function (a) { return a.id; }).join();
ok(ids === Array.from({ length: 56 }, function (_, i) { return i + 1; }).join(), 'achievement ids 1..56');
s = fresh(); s.totalEarned = 1; s.items.cursor = 1;
var got = E.checkAchievements(s).map(function (a) { return a.id; });
ok(got.indexOf(1) >= 0 && got.indexOf(2) >= 0, 'achievements unlock');
s.items.cursor = 1; near(E.derive(s).achMult, 1.01, '2 achievements = +1% bps');

// save round trip
s = fresh(); s.benzene = 123; s.items.ipad = 4; s.ach[3] = true; s.panda.snack = 2;
var s2 = E.deserialize(E.serialize(s));
ok(s2.benzene === 123 && s2.items.ipad === 4 && s2.ach[3] && s2.panda.snack === 2, 'save round trip');
s2 = E.importSave(E.exportSave(s));
ok(s2.items.ipad === 4, 'export/import');
s2 = E.deserialize(JSON.stringify({ benzene: 'x', items: { cursor: -3, ipad: 'NaN', tshirt: 2.7 }, panda: { snack: null }, eyes: Infinity }));
ok(s2.benzene === 0 && !s2.items.cursor && !s2.items.ipad && s2.items.tshirt === 2 && s2.panda.snack === 0 && s2.eyes === 0, 'bad save values are cleaned');
var threw = false; try { E.deserialize('{"hello":1}'); } catch (e) { threw = true; }
ok(threw, 'non-save JSON is rejected');

// offline
s = fresh(); s.items.cursor = 1;
var off = E.offlineGain(s, 1e9);
near(off.sec, 24 * 3600, 'offline capped at 24h');
near(s.benzene, 24 * 3600, 'offline earnings');

// huge numbers stay finite
s = fresh(); s.items.formula = 3000; s.daniel.chemlab = 100; s.panda.redPanda = 40; s.panda.snack = 5000; s.panda.torch = 3000;
d = E.derive(s);
ok(isFinite(d.bps) && isFinite(d.bpc), 'bps/bpc stay finite');
E.tick(s, 1e6); ok(isFinite(s.benzene) && isFinite(s.totalEarned), 'benzene stays finite');
ok(E.maxAffordable(s, 'cursor') >= 0, 'maxAffordable handles huge bank');


/* ================= v2 systems ================= */
// every molecule in the table has a consistent formula: N_C = 4h + 2 - n_i, and coronene is C24H12
C.mols.forEach(function (m) { ok(E.molOf(m.rings) === m, m.id + ' is recognised'); });
ok(E.molOf([0, 1, 2]) === null, 'phenalene (13 C, radical) is not allowed');
ok(E.molOf([0, 2, 5]).id === 'anthracene' && E.molOf([0, 2, 4]).id === 'phenanthrene', 'molecules match up to rotation');
ok(E.molOf([0, 5, 1, 3]).id === 'triphenylene', 'order does not matter');

// fusion
s = fresh();
ok(!E.fuse(s, [1]) && s.fusion.slots.length === 1, 'fusion needs rings');
s.runEarned = C.prestigeBase; E.prestige(s);
ok(s.rings === 1, 'prestige gives a ring');
ok(E.fuse(s, [3]).id === 'naphthalene' && s.rings === 0, 'first fusion costs 1 ring');
near(E.derive(s).fusionMult, Math.pow(10 / 6, 2), 'naphthalene bonus (10/6)^2');
ok(E.goldenLife(s) === 18, 'naphthalene perk: golden stays 18s');
s.rings = 2; ok(E.fusePreview(s, [4]).reason === 'radical', 'phenalene shape refused');
E.fuse(s, [4]); ok(s.fusionTries === 1, 'refused fusion is counted for the notebook');
ok(E.fuse(s, [6]).id === 'anthracene' && s.rings === 0, 'second fusion costs 2 (anthracene)');
s.rings = 100;
ok(E.fusePreview(s, [1]).reason === 'radical' && E.fusePreview(s, [2]).reason === 'radical', 'no single fusion from anthracene');
var pv = E.fusePreview(s, [1, 4]);
ok(pv.ok && pv.mol.id === 'perylene' && pv.cost === 3 + 4, 'double fusion gives perylene for 3+4 rings');
// full phenanthrene route costs 21 rings
s = fresh(); s.rings = 21;
[[1], [3], [2], [5], [4], [6]].forEach(function (st) { E.fuse(s, st); });
ok(E.curMol(s).id === 'coronene' && s.rings === 0, 'coronene takes exactly 21 rings (' + s.rings + ')');
near(E.derive(s).fusionMult, 16, 'coronene bonus x16');
ok(E.eyesOnPrestige(s) === 7, 'benzo[ghi]perylene perk +2 eyes');
ok(s.fusion.bepAt === 0, 'benzo[e]pyrene remembered');
s.prestigeAsc = 3; near(E.prestigeReq(s), C.prestigeBase * Math.pow(1.5, 3), 'benzo[e]pyrene growth x1.5');

// crystals and lattice
s.prestigeAsc = 25; ok(E.crystalsOnAscend(s) === 3, 'crystals c = 1 + floor((25-21)/2) = 3');
s.prestigeAsc = 21; ok(E.crystalsOnAscend(s) === 1, '21 prestiges = 1 crystal');
s.prestigeAsc = 25; E.ascend(s);
ok(s.crystals === 3 && s.fusion.slots.length === 1 && s.fusionLast.length === 6, 'ascend gives crystals, resets board, keeps route');
ok(E.buyNode(s, 'nucleation') && s.fusion.slots.length === 2 && s.crystals === 2, 'nucleation starts with naphthalene');
ok(!E.buyNode(s, 'circum'), 'circumcoronene is not buyable yet');
E.buyNode(s, 'memory'); s.rings = 5; s.prestigeAsc = 25; E.ascend(s); ok(s.rings === 1, 'memory ring keeps 1 ring');
s = fresh(); s.lattice.stacking = true; s.crystalsTotal = 2; s.items.cursor = 1;
near(E.derive(s).bps, 1.21, 'pi-stacking 1.1^c');
s = fresh(); s.lattice.den = true; s.prestigeAsc = 25; ok(E.bambooOnAscend(s) === 5, 'panda den +1 bamboo');

// auto-fuse follows the last route
s = fresh(); s.lattice.autofuse = true; s.fusionLast = [[2], [4]]; s.rings = 3;
E.tick(s, 0.05); ok(E.curMol(s).id === 'phenanthrene', 'auto-fuse follows last route');

// reaction bench
s = fresh(); s.benzene = 1000;
ok(!E.canReact(s, 'nitration'), 'bench locked before first prestige');
s.prestigeTotal = 1;
var hn0 = s.reag.hno3; ok(E.startReaction(s, 'nitration', function () { return 1; }) && s.benzene === 1000 && s.reag.hno3 === hn0 - 1, '[v5] reaction uses one HNO3, not benzene');
ok(!E.startReaction(s, 'fc'), 'one slot at first');
E.tick(s, 61); s.items.cursor = 1;
near(E.derive(s).bpc, 1 + 0.95 / 0.8, 'nitrobenzene +100% x Y/0.8');
ok(E.startReaction(s, 'reduction', function () { return 0; }) && !s.bench.active.nitro, 'reduction uses up the nitrobenzene');
s = fresh(); s.daniel.catalyst = 5; near(E.yieldRange(s)[0], 0.95, 'catalyst 5 fixes yield at 95%');
s = fresh(); s.fusion.route.push('pyrene'); ok(E.benchSlots(s) === 2, 'pyrene +1 slot');

// exam papers
s = fresh(); s.ascends = 1; s.benzene = 777; s.items.ipad = 3;
ok(E.startPaper(s, 'p1') && s.benzene === 15 && !s.items.ipad, 'paper starts a fresh run (p1 gets one Cursor of benzene)');
ok(E.click(s) === 0, 'paper 1 disables clicking');
ok(!E.canPrestige(s), 'no prestige during a paper');
s.items.formula = 1; s.runEarned = s.paper.target; E.tick(s, 1);
ok(!s.paper.id && s.benzene === 777 && s.items.ipad === 3, 'finishing a paper restores the run');
ok(s.papers.p1 === 7, 'fast finish is 5** (' + s.papers.p1 + ')');
s.items = { cursor: 1 }; near(E.derive(s).bps, 1.1, 'paper 1 reward +10% bps');
ok(E.gradeFor(C.papers[0], 650) === 6 && E.gradeFor(C.papers[0], 1e9) === 1, 'grades by time');
s = fresh(); s.papers.p3 = 3; near(E.growth(s), 1.115, 'grade 3 gives half reward');
s = fresh(); s.ascends = 1; E.startPaper(s, 'p4'); s.benzene = 100; E.tick(s, 0.05);
ok(s.takeover.active, 'paper 4: takeover without torch');
ok(E.abandonPaper(s) && !s.takeover.active && !s.paper.id, 'abandon restores');
s = fresh(); s.papers.p8 = 1; ok(E.checkAchievements(s).some(function (a) { return a.id === 56; }), 'paper 8 secret achievement');

// automation and machine load
s = fresh(); s.panda.heated = 1; s.papers.p2 = 4; s.papers.p4 = 4; s.auto.items = true;
ok(E.machineLoad(s) === 3, 'machine load counts robots');
near(E.takeoverCooldown(s), 600 / 2.5, 'cooldown 600/(1+0.5L)');
s.benzene = 1e6; s.heatedOn = false; s.items.cursor = 5; E.tick(s, 0.05); ok((s.upg.cursor || 0) > 0 && s.items.cursor === 5, 'the upgrade robot buys upgrades, not buildings');
s = fresh(); s.panda.heated = 1; s.heatedOn = true; s.benzene = 1e6; E.tick(s, 0.05); ok((s.items.cursor || 0) > 0 && !(s.upg.cursor > 0), 'the Heated Cursor buys buildings, not upgrades');
s = fresh(); ok(!E.smartBuyUnlocked(s), 'Smart buy is locked on a new save'); s.prestigeTotal = 1; ok(E.smartBuyUnlocked(s), 'and opens with the first prestige');
s = fresh(); s.panda.heated = 1; s.papers.p2 = 4; s.papers.p4 = 4; s.auto.items = true;
s = fresh(); s.papers.p4 = 4; s.panda.torch = 1; s.benzene = 3e15; E.tick(s, 0.05); s.time += 1; var ev = E.tick(s, 0.05);
ok(ev.destroyed && !s.takeover.active, 'auto-destroy robot');

// notebook and branches
s = fresh(); s.clicks = 1; s.totalEarned = 2e6;
ok(E.checkStory(s).length === 3, 'prologue pages unlock');
var ch1 = BZ.STORY[1]; ch1.pages.forEach(function (pg) { s.story[pg.id] = true; });
ok(E.chaptersDone(s) === 1, 'chapter I done'); s.items.cursor = 1;
near(E.derive(s).storyMult, 1.01, 'finished chapter +1%');
s = fresh(); s.ach[3] = s.ach[13] = true; ok(E.branchesDone(s) === 1, 'branch 3 -> 13 done');
s.ach[35] = s.ach[36] = s.ach[46] = true; ok(E.branchesDone(s) === 1, 'branch 35 needs 47 too');
s.ach[47] = true; ok(E.branchesDone(s) === 2, 'branch 35 done');

// old saves and new fields
s2 = E.deserialize(JSON.stringify({ benzene: 5, items: { cursor: 2 } }));
ok(s2.fusion.slots.join() === '0' && s2.rings === 0 && s2.bench.slots.length === 0 && !s2.paper.id, 'v1 save loads with fresh v2 fields');
s = fresh(); s.rings = 3; E.fuse(s, [1]); s.prestigeTotal = 1; s.benzene = 50; E.startReaction(s, 'fc'); s.ascends = 1; E.startPaper(s, 'p2');
s2 = E.deserialize(E.serialize(s));
ok(s2.fusion.slots.join() === '0,1' && s2.bench.slots.length === 0 && s2.paper.saved.bench.slots.length === 1 && s2.paper.id === 'p2' && s2.paper.saved.benzene === 50, 'v2 fields round trip');
s2 = E.deserialize(JSON.stringify({ benzene: 1, fusion: { slots: [0, 1, 2] }, bench: { slots: [{ rx: 'boom' }], active: { x: 1 } }, paper: { id: 'p9' } }));
ok(s2.fusion.slots.join() === '0' && !s2.bench.slots.length && !Object.keys(s2.bench.active).length && !s2.paper.id, 'broken v2 fields are cleaned');

// formatting
ok(BZ.fmt(999) === '999', 'fmt 999');
ok(BZ.fmt(1234) === '1,234', 'fmt 1,234');
ok(BZ.fmt(1.5e6) === '1.50 M', 'fmt 1.50 M (' + BZ.fmt(1.5e6) + ')');
ok(BZ.fmt(1e14) === '100 T', 'fmt 100 T (' + BZ.fmt(1e14) + ')');
ok(BZ.fmt(999999999) === '1.00 B', 'fmt rounds up to next suffix (' + BZ.fmt(999999999) + ')');
ok(BZ.fmt(1.7e308) === '1.70e308', 'fmt 1.7e308 (' + BZ.fmt(1.7e308) + ')');
ok(BZ.fmt(Infinity) === '∞' && BZ.fmt(NaN) === '0', 'fmt edge cases');
ok(BZ.fmt(2.5e9, { notation: 'sci' }) === '2.50e9', 'fmt sci');

// v2.1: spin setting defaults off, and saves made before it existed still load
s = fresh();
ok(s.settings.spin === false, 'spin setting is off by default');
var oldSave = JSON.parse(E.serialize(s)); delete oldSave.settings.spin;
var back = E.deserialize(JSON.stringify(oldSave));
ok(back.settings.spin === false && back.settings.particles === true, 'old save without spin loads with defaults');
s = fresh(); s.settings.spin = true;
ok(E.deserialize(E.serialize(s)).settings.spin === true, 'spin setting survives save/load');

// v2.1: the debug kit's fast path (fill bar, prestige, ascend) uses the real engine calls
s = fresh();
for (var pi = 0; pi < C.ascendPrestiges; pi++) { E.addBenzene(s, (E.prestigeReq(s) - s.runEarned) * 1.0000001); E.prestige(s); }
ok(s.prestigeAsc === C.ascendPrestiges && s.rings === C.ascendPrestiges * C.ringsPerPrestige, 'filling the bar 25 times gives 25 prestiges');
ok(E.ascend(s) > 0 && s.ascends === 1 && s.prestigeAsc === 0, 'then ascend works');

// v2.2: tester report fixes
// Paper 1 right after an ascend (no Daniel upgrades, no panda) must not softlock
s = fresh();
for (var pi2 = 0; pi2 < C.ascendPrestiges; pi2++) { E.addBenzene(s, (E.prestigeReq(s) - s.runEarned) * 1.0000001); E.prestige(s); }
E.ascend(s); ok(E.startPaper(s, 'p1'), 'p1 starts after first ascend');
near(E.derive(s).bps, 0, 'no income at the start of p1');
ok(s.benzene >= E.itemCost(s, 'cursor', 1) && E.buyItem(s, 'cursor', 1), 'p1 start can afford the first Cursor');
ok(E.derive(s).bps > 0, 'and then earns');
ok(s.runEarned === 0, 'the p1 starter benzene does not count toward the target');
// bench is put aside in both directions
s = fresh(); s.prestigeTotal = 1; s.ascends = 1; s.benzene = 1000;
E.startReaction(s, 'fc', function () { return 1; }); E.tick(s, C.bench.sec + 0.01);
ok(E.productBoost(s, 'toluene') > 0, 'toluene active before paper');
var untilBefore = s.bench.active.toluene.until;
E.startPaper(s, 'p2');
ok(E.productBoost(s, 'toluene') === 0 && !Object.keys(s.bench.active).length, 'regular-run boosts do not enter the paper');
s.benzene = 1000; E.startReaction(s, 'nitration', function () { return 1; }); E.tick(s, C.bench.sec + 0.01);
ok(E.productBoost(s, 'nitro') > 0, 'paper can brew its own nitrobenzene');
var tAway = s.time - s.paper.start;
E.abandonPaper(s);
ok(E.productBoost(s, 'nitro') === 0, 'paper boosts do not leak into the regular run on give up');
ok(E.productBoost(s, 'toluene') > 0, 'regular toluene comes back');
near(s.bench.active.toluene.until, untilBefore + tAway, 'and its timer was paused during the paper');
s = fresh(); s.prestigeTotal = 1; s.ascends = 1; s.benzene = 1000; E.startReaction(s, 'fc');
E.startPaper(s, 'p2'); s.runEarned = s.paper.target; E.tick(s, 0.05);
ok(!s.paper.id && s.bench.slots.length === 1, 'finishing a paper returns a running reaction');
// legacy v2.1 save taken mid-paper (shared bench)
var leg = JSON.parse(E.serialize(s)); leg.paper = { id: 'p3', start: 0, target: 10, saved: { benzene: 5 } };
s2 = E.deserialize(JSON.stringify(leg));
ok(s2.paper.saved.bench && s2.paper.saved.bench.slots.length === 1, 'v2.1 mid-paper save keeps its bench');
// robots that are not yet unlocked start off
s = fresh(); ok(!s.auto.items && !s.auto.daniel && s.auto.golden, 'store and Daniel auto-buy default off');
leg = JSON.parse(E.serialize(fresh())); leg.auto.items = true; leg.auto.daniel = true;
s2 = E.deserialize(JSON.stringify(leg)); ok(!s2.auto.items && !s2.auto.daniel, 'locked auto-buy robots from old saves start off');
leg.papers = { p2: 4 }; s2 = E.deserialize(JSON.stringify(leg)); ok(s2.auto.items, 'an already unlocked robot keeps its switch');
// Auto-fuse keeps the last completed route
function climb(st) { for (var q = 0; q < C.ascendPrestiges; q++) { E.addBenzene(st, (E.prestigeReq(st) - st.runEarned) * 1.0000001); E.prestige(st); } }
s = fresh(); s.rings = 100;
C.defaultRoute.forEach(function (stp) { E.fuse(s, stp); });
ok(s.fusion.slots.length === 7, 'default route reaches coronene');
climb(s); var cr0 = s.crystalsTotal; E.ascend(s);
ok(E.routeComplete(s.fusionLast) && E.routeMol(s.fusionLast).id === 'coronene', 'completed route is recorded');
ok(s.crystalsTotal > cr0, 'coronene ascend gives crystals');
var full = JSON.stringify(s.fusionLast);
s.crystals = 10; E.buyNode(s, 'nucleation');
ok(s.fusion.steps.length === 1, 'nucleation pre-fuses one step');
climb(s); E.ascend(s);
ok(JSON.stringify(s.fusionLast) === full, 'a shorter route does not overwrite the completed one');
E.clearRoute(s); ok(!s.fusionLast.length, 'saved route can be cleared');
s.rings = 20; [2, 3, 4, 5, 6].some(function (x) { return E.fuse(s, [x]); }); climb(s); E.ascend(s);
ok(s.fusionLast.length >= 1 && !E.routeComplete(s.fusionLast), 'after clearing, the next route is recorded');
var part = JSON.stringify(s.fusionLast), szPart = E.routeSize(s.fusionLast);
climb(s); E.ascend(s); // nucleation only: shorter
ok(szPart > 1 && JSON.stringify(s.fusionLast) === part, 'unfinished saved route keeps the longer one (' + szPart + ')');

// ---------------- v3 ----------------
// stars: 25/50/100/150/200 copies each double the building on top of the every-10 doubling
s = fresh(); s.items.cursor = 25;
near(E.derive(s).itemBps.cursor, 1 * 25 * Math.pow(C.milestoneMult, 2) * C.starMult, 'cursor at 25: two x10 milestones and one star');
s.items.cursor = 200;
near(E.derive(s).itemBps.cursor, 200 * Math.pow(C.milestoneMult, 20) * Math.pow(C.starMult, 5), 'cursor at 200: five stars');
ok(E.starsOf(24) === 0 && E.starsOf(150) === 4 && E.nextStar(60) === 100 && E.nextStar(250) === 0, 'star helpers');
ok(C.items.length === 10 && C.items[9].id === 'refinery', 'ten buildings');
// ascend keeps a tenth of every building
s = fresh(); s.prestigeAsc = 25; s.items = { cursor: 212, ipad: 9, formula: 30 };
E.ascend(s);
ok(s.items.cursor === 21 && !s.items.ipad && s.items.formula === 3, 'ascend keeps floor(n/10)');
s.prestigeAsc = 0; s.runEarned = E.prestigeReq(s); s.items.cursor = 50; E.prestige(s);
ok(!s.items.cursor, 'prestige still clears buildings');
// lab orders
var seq = [0.9, 0.0, 0.0], rr = function () { return seq.length ? seq.shift() : 0.5; };
s = fresh(); s.items.cursor = 5; var addB = E.addBenzene; addB(s, 10);
s.time = C.orders.firstAt; var dd = E.derive(s);
var ev = E.tickOrder(s, dd, rr);
ok(ev && ev.started && s.order.kind === 'make' && s.order.from === 'Billy', 'order starts after firstAt');
addB(s, s.order.target);
ev = E.tickOrder(s, dd, rr);
ok(ev.done && s.shards === 1 && !s.order.kind, 'make order gives a shard');
s.shards = 2; s.order = E.newOrder(s, dd, function () { return 0.4; }); // buy
ok(s.order.kind === 'buy' && s.order.item === 'cursor', 'buy order picks an owned building');
s.items.cursor += 10; var r0 = s.rings; ev = E.tickOrder(s, dd, rr);
ok(ev.done && ev.ring && s.rings === r0 + 1 && s.shards === 0, 'third shard makes a ring');
s.order = E.newOrder(s, dd, function () { return 0.7; }); // hits
ok(s.order.kind === 'hits' && s.order.reward === 'rush', 'hits order gives a rush');
for (var h = 0; h < C.orders.hits; h++) E.click(s, null, { resonance: true });
ev = E.tickOrder(s, E.derive(s), rr); var b0 = E.derive(s).bps; s.buffs.order = 0; var b1 = E.derive(s).bps;
ok(ev.done && Math.abs(b0 / b1 - C.orders.rushMult) < 1e-9, 'rush triples bps');
s.order = E.newOrder(s, dd, rr); s.time = s.order.until; ev = E.tickOrder(s, dd, rr);
ok(ev.missed && !s.order.kind && s.ordersMissed === 1, 'orders expire');
var oldSave = JSON.parse(E.serialize(fresh())); delete oldSave.order; delete oldSave.shards; oldSave.settings.compact = undefined;
var back = E.deserialize(JSON.stringify(oldSave));
ok(back.order && back.order.kind === '' && back.shards === 0 && back.settings.theme === 'lab', 'old saves load v3 fields');

// building scenes: one drawing per building, nothing for zero copies, capped size
ok(BZ.Scenes.svg('cursor', 0) === '', 'no scene with zero copies');
ok(C.items.every(function (it) { return BZ.Scenes.scene(it.id, 30).length > 50; }), 'every building has a scene');
var sh = BZ.Scenes.shown;
ok(sh(30) === 30 && sh(31) >= 30 && sh(200) < sh(400) && sh(1e9) === BZ.Scenes.CAP && sh(5000) <= BZ.Scenes.CAP, 'scenes draw at most CAP pictures and keep growing slowly');
ok(C.items.every(function (it) { return (BZ.Scenes.scene(it.id, 1e6).match(/<(g transform|rect|polygon|text)/g) || []).length <= BZ.Scenes.shownFor(it.id, 1e6) + 12; }), 'a huge count stays light');
ok(/tier-5/.test(BZ.Scenes.svg('cursor', 250)) && /tier-0/.test(BZ.Scenes.svg('cursor', 5)), 'stars colour the pictures');
ok((BZ.Scenes.scene('cursor', 60).match(/class="orb orb/g) || []).length === 3, 'cursors sit on three flat orbits');
ok(BZ.Scenes.scene('tshirt', 60).split('<path class="sline"').length > BZ.Scenes.scene('tshirt', 20).split('<path class="sline"').length, 'T-shirt scene adds a rail with stars');
ok(BZ.STORY.some(function (c) { return c.id === 'ch9'; }) && E.chaptersDone(fresh()) === 0, 'chapters VII to IX exist');
// v3.2 balance: Daniel tiers cost more as they rise, ascending raises every prestige goal
s = fresh(); s.eyes = 10;
ok(E.danielCost(s, 'keyboard') === 1 && E.buyDaniel(s, 'keyboard') && E.danielCost(s, 'keyboard') === 2, 'tier 2 costs twice the price');
ok(E.buyDaniel(s, 'keyboard') && s.eyes === 7 && E.danielCost(s, 'keyboard') === 3, 'tier k costs k x price');
s = fresh(); var req0 = E.prestigeReq(s); s.ascends = s.ascLayer = 2;
near(E.prestigeReq(s), req0 * C.ascendReqMult * C.ascendReqMult, 'each ascension multiplies prestige goals');
ok(C.daniel.filter(function (d) { return d.boosts; }).length === C.items.length, 'every building has a Daniel booster');
ok(C.daniel.every(function (d) { return d.name.indexOf('Daniel') < 0; }), 'no Daniel in upgrade names');
ok(C.daniel.concat(C.items).every(function (d) { return BZ.Art.icon(d.id).indexOf('<path') >= 0 || BZ.Art.icon(d.id).indexOf('<rect') >= 0 || BZ.Art.icon(d.id).indexOf('<circle') >= 0; }), 'every building and Daniel upgrade has a drawn icon');
// spin: rest angles follow each molecule's rotation symmetry, about the centre of its carbon skeleton
var symOf = function (id) { return BZ.Art.molecule(E.molById(id).rings, { R: 40 }).symStep; };
ok(symOf('benzene') === 60 && symOf('triphenylene') === 120 && symOf('pyrene') === 180 && symOf('phenanthrene') === 360 && symOf('coronene') === 60, 'rotation symmetry per molecule');
var tri = BZ.Art.molecule(E.molById('triphenylene').rings, { R: 40, centered: true });
near(+tri.box[0] + tri.box[2] / 2, tri.centre[0], 'centred box is centred on the skeleton (x)', 0.1);
// v3.4: an open lab order survives an exam paper, paused; the first order and hits orders get more time
s = fresh(); s.ascends = 1; s.items.cursor = 5; E.addBenzene(s, 10); s.time = 500;
s.order = E.newOrder(s, E.derive(s), function () { return 0.7; }); // hits order, first of the save
ok(s.order.kind === 'hits' && s.order.until - s.time === C.orders.life + C.orders.hitsExtra + C.orders.firstExtra, 'first hits order gets 45 + 15 + 45 s');
var left = s.order.until - s.time, oid = s.order.id;
ok(E.startPaper(s, 'p2') && !s.order.kind, 'order put aside during the paper');
s.time += 300; E.tick(s, 0.05);
ok(E.abandonPaper(s) && s.order.id === oid && Math.abs((s.order.until - s.time) - left) < 1e-6, 'order comes back with its time left');
s.ordersDone = 3; var o2 = E.newOrder(s, E.derive(s), function () { return 0; });
ok(o2.until - s.time === C.orders.life, 'later make orders get the normal 45 s');
s = fresh(); s.items = { cursor: 27, ipad: 9, refinery: 40 };
var kept = E.keptOnAscend(s); ok(kept.total === 6 && kept.items.cursor === 2 && !kept.items.ipad && kept.items.refinery === 4, 'ascend keep preview');
var shc = BZ.Scenes.shownFor;
ok(shc('cursor', 60) === 60 && shc('cursor', 1e9) === BZ.Scenes.CURSOR_CAP && shc('cursor', 200) > BZ.Scenes.shown(200), 'cursors get their own, bigger picture cap');
ok(BZ.Scenes.orbitSec(1) < BZ.Scenes.orbitSec(200), 'orbits slow down as cursors pile up');

// ---------------- v4 ----------------
// building upgrades
s = fresh(); s.benzene = 1e6;
ok(E.availableUpgrades(s).length === 0, 'no upgrades before owning a building');
s.items.cursor = 1;
var ups = E.availableUpgrades(s);
ok(ups.length === 1 && ups[0].id === 'cursor' && ups[0].tier === 0 && ups[0].name === 'Ergonomic mouse', 'first cursor upgrade unlocks at 1 copy');
near(E.upgCost(s, 'cursor'), C.items[0].cost * C.upgrades.costMult[0], 'upgrade cost = base cost x costMult');
var b0 = E.derive(s).itemBps.cursor;
ok(E.buyUpgrade(s, 'cursor') && s.upg.cursor === 1, 'buy upgrade');
near(E.derive(s).itemBps.cursor, b0 * C.upgrades.mult, 'upgrade multiplies its building');
ok(!E.buyUpgrade(s, 'cursor'), 'tier 2 needs 5 copies');
s.items.cursor = 5; ok(E.upgUnlocked(s, 'cursor'), 'tier 2 unlocks at 5');
s.runEarned = E.prestigeReq(s); E.prestige(s);
ok(!s.upg.cursor, 'upgrades reset on prestige');
s = fresh(); s.benzene = 0; s.upg = { cursor: 5 }; ok(E.upgCost(s, 'cursor') === Infinity && !E.upgUnlocked(s, 'cursor'), 'no tier past the last');
// payback and smart buy
s = fresh(); s.items.cursor = 3; var d4 = E.derive(s);
near(E.payback(s, d4, 'cursor', false), E.itemCost(s, 'cursor', 1) / E.itemGain(s, d4, 'cursor'), 'payback = cost / gain');
s.items.cursor = 4; var gA = E.derive(s).bps; s.items.cursor = 3; near(E.itemGain(s, E.derive(s), 'cursor'), gA - E.derive(s).bps, 'item gain matches the real bps change', 1e-9);
s = fresh(); s.benzene = 1e7; var nb = E.smartBuy(s);
ok(nb > 10 && s.benzene < E.bestBuy(s, E.derive(s), false).cost && s.smartBuys === 1, 'smart buy spends until the best buy is out of reach');
var tot = 0; for (var kk in s.items) tot += s.items[kk]; ok(tot + E.upgCount(s) === nb, 'smart buy count matches purchases');
s = fresh(); ok(E.smartBuy(s) === 0 && s.smartBuys === 0, 'smart buy with no benzene buys nothing');
// overflow eyes and the per-prestige bonus
s = fresh(); var R4 = E.prestigeReq(s); s.runEarned = R4;
ok(E.overflowEyes(s) === 0 && E.eyesOnPrestige(s) === 5, 'no overflow eyes exactly at the goal');
s.runEarned = R4 * C.prestigeGrowth; ok(E.overflowEyes(s) === 1, 'one overflow eye at goal x1.8');
s.runEarned = R4 * Math.pow(C.prestigeGrowth, 3) * 1.01; ok(E.eyesOnPrestige(s) === 8, 'three overflow eyes at goal x1.8^3');
near(E.nextEyeAt(s), R4 * Math.pow(C.prestigeGrowth, 4), 'next eye at the next x1.8');
s = fresh(); s.items.cursor = 10; var r0b = E.derive(s).bps; s.prestigeAsc = 5;
near(E.derive(s).bps, r0b * (1 + 5 * C.prestigeAscBps), '+2% bps per prestige this ascension');
s.prestigeAsc = 25; s.ascends = 0; E.ascend(s); ok(E.derive(s).ringMult === 1, 'the bonus resets on ascend');
// rare golden benzene
s = fresh(); s.items.ipad = 20; var gb = E.derive(s).bps;
var g3 = E.clickGolden(s, function () { return 0.85; });
ok(g3.type === 3 && g3.item === 'ipad' && D_ok(E.derive(s).bps, gb * (1 + 0.1 * 20)), 'Sextet: one building x(1 + 0.1 n)');
function D_ok(a, b) { return Math.abs(a - b) <= 1e-9 * b; }
near(E.derive(s).permBps, gb, 'Sextet does not count as permanent (offline) bps');
s.time += C.goldenRare.sextetSec + 1; near(E.derive(s).bps, gb, 'Sextet ends');
var g4 = E.clickGolden(s, function () { return 0.92; }); ok(g4.type === 4 && s.buffs.flip === 1, 'Kekulé flip');
s.order = E.newOrder(s, E.derive(s), function () { return 0.4; }); s.order.kind = 'make'; s.order.reward = 'shard'; s.order.target = 1; s.order.base = 0; s.runEarned = 5;
var sh0 = s.shards; ev = E.tickOrder(s, E.derive(s), function () { return 0.5; });
ok(ev.done && s.shards === sh0 + 2 && !s.buffs.flip, 'flip doubles the next shard');
var g5 = E.clickGolden(s, function () { return 0.97; }); ok(g5.type === 5 && g5.rings === C.goldenRare.stormRings, 'Ring storm');
var be = s.benzene; near(E.stormHit(s) , E.derive(s).permBps * C.goldenRare.stormBpsSec, 'storm ring pays 3 s of bps'); ok(s.benzene > be || E.derive(s).permBps === 0, 'storm ring adds benzene');
s = fresh(); ok(E.clickGolden(s, function () { return 0.85; }).type !== 3, 'no Sextet without buildings');
// new lab order kinds
s = fresh(); s.items.cursor = 5; s.time = 500; addB(s, 100);
var seq4 = [0.1, 0.0], r4 = function () { return seq4.length ? seq4.shift() : 0.5; };
s.order = E.newOrder(s, E.derive(s), r4);
ok(s.order.kind === 'nobuy' && s.order.extra === 5, 'no-shopping order');
E.buyItem(s, 'cursor', 1); ev = E.tickOrder(s, E.derive(s), function () { return 0.5; });
ok(ev && ev.missed, 'buying fails the no-shopping order');
seq4 = [0.1, 0.6]; s.order = E.newOrder(s, E.derive(s), r4);
ok(s.order.kind === 'upgrade', 'upgrade order');
s.benzene = 1e9; E.buyUpgrade(s, 'cursor'); ev = E.tickOrder(s, E.derive(s), function () { return 0.5; }); ok(ev && ev.done, 'buying an upgrade finishes it');
// number tier on old saves, and saves from every released version
var SAVES = ['v1', 'v2.2', 'v3.0', 'v3.4'];
SAVES.forEach(function (v) {
  var raw = fs.readFileSync(path.join(__dirname, 'saves', v + '.json'), 'utf8'), o = JSON.parse(raw), ls;
  try { ls = E.deserialize(raw); } catch (e) { ok(false, v + ' save loads (' + e.message + ')'); return; }
  ok(ls.benzene === o.benzene && ls.prestigeTotal === o.prestigeTotal, v + ' save keeps benzene and prestiges');
  ok(Object.keys(o.items).every(function (k) { return ls.items[k] === o.items[k]; }), v + ' save keeps buildings');
  var dl = E.derive(ls);
  ok(isFinite(dl.bps) && dl.bps > 0 && isFinite(E.prestigeReq(ls)), v + ' save gives finite bps and goal');
  ok(JSON.stringify(ls.upg) === '{}' && ls.numTier === (ls.benzene >= 1e6 ? Math.floor(Math.log10(ls.benzene) / 3 + 1e-9) : 0), v + ' save gets v4 fields');
  for (var q = 0; q < 120; q++) { E.tick(ls, 1); E.smartBuy(ls, 20); }
  ok(isFinite(ls.benzene) && ls.benzene >= 0 && isFinite(E.derive(ls).bps), v + ' save plays two minutes without NaN');
  var rt = E.deserialize(E.serialize(ls)); ok(rt.benzene === ls.benzene && JSON.stringify(rt.upg) === JSON.stringify(ls.upg), v + ' save round-trips');
});
// the balance simulator runs and ascends
vm.runInContext(fs.readFileSync(path.join(dir, 'sim.js'), 'utf8'), ctx, { filename: 'sim.js' });
var simR = BZ.Sim.run({ cps: 5, maxSec: 6 * 3600 });
ok(simR.ascendedAt > 0 && simR.runs.length === C.ascendPrestiges, 'bot ascends within 6 h (' + Math.round(simR.ascendedAt / 60) + ' min)');
ok(simR.runs[0] > 20 * 60 && simR.runs[0] < 60 * 60, 'bot first run between 20 and 60 min (' + Math.round(simR.runs[0] / 60) + ' min)');
ok(simR.firstBuy.refinery < simR.runs[0], 'the 10th building is reached in the first run');

// ---------------- v4 batch 2 ----------------
// Clar sextets: computed, not typed in
var CLAR = { benzene: 1, naphthalene: 1, anthracene: 1, phenanthrene: 2, pyrene: 2, triphenylene: 3, perylene: 2, coronene: 3 };
C.mols.forEach(function (m) { if (CLAR[m.id]) ok(BZ.Art.clar(m.rings).count === CLAR[m.id], 'Clar number of ' + m.id + ' = ' + CLAR[m.id]); });
s = fresh(); s.items.cursor = 10; var cb = E.derive(s).bps; s.fusion.slots = [0, 1, 3, 5];
near(E.derive(s).bps / cb, Math.pow(18 / 6, 2) * (1 + 2 * C.clarBps), 'triphenylene: fusion bonus and +8% per extra sextet');
// synergies
s = fresh(); s.items.ipad = 5; var ib = E.derive(s).itemBps.ipad; s.items.minecraft = 25;
near(E.derive(s).itemBps.ipad, ib * 1.02, '25 Minecraft give iPads +2%');
// snacks
s = fresh(); s.benzene = 2e6; s.items.cursor = 10; var sb = E.derive(s).bps;
ok(E.buySnack(s, 'tea') && !E.buySnack(s, 'tea'), 'lemon tea is a one-time buy');
E.click(s); near(E.derive(s).bps, sb * (1 + 0.03), 'a click starts the lemon tea boost');
s.runEarned = E.prestigeReq(s); E.prestige(s); ok(!s.snacks.tea, 'snacks reset on prestige');
// Hückel
var HK = function (n, q) { return E.huckelInfo(n, q).kind; };
ok(HK(6, 0) === 'aromatic' && HK(5, -1) === 'aromatic' && HK(7, 1) === 'aromatic' && HK(3, 1) === 'aromatic' && HK(8, -2) === 'aromatic' && HK(18, 0) === 'aromatic', 'aromatic rings: 4n+2, flat');
ok(HK(4, 0) === 'anti' && HK(5, 1) === 'anti' && HK(7, -1) === 'anti', 'antiaromatic rings: 4n, flat');
ok(HK(8, 0) === 'non' && HK(10, 0) === 'non', 'cyclooctatetraene (tub) and [10]annulene (crowded) are non-aromatic');
ok(HK(5, 0) === 'radical' && HK(14, 1) === 'none', 'odd electron count is a radical; big rings only neutral');
ok(E.huckelAromatic().length === 15, 'ten carbon rings and five hetero rings to find');
s = fresh(); s.items.cursor = 10; var hb = E.derive(s).bps;
var h1 = E.tryRing(s, 6, 0); ok(h1.kind === 'aromatic' && h1.isNew && s.huckel['6,0'], 'finding benzene');
near(E.derive(s).bps, hb * 1.01, 'each aromatic find +1% bps');
ok(E.tryRing(s, 4, 0).wait > 0, 'bench cooldown'); s.time += C.huckel.cooldown;
var h2 = E.tryRing(s, 4, 0); ok(h2.kind === 'anti' && E.derive(s).antiOn, 'antiaromatic fumes');
near(E.derive(s).bps, hb * 1.01 * (1 - C.huckel.antiCut), 'fumes cost 20% bps'); near(E.derive(s).permBps, hb * 1.01, 'fumes do not touch offline bps');
// directing groups
ok(E.disubName('toluene', 'nitration', 'p') === '4-nitrotoluene' && E.disubName('nitro', 'nitration', 'm') === '1,3-dinitrobenzene', 'disubstituted names');
ok(E.disubName('chloro', 'nitration', 'p') === '1-chloro-4-nitrobenzene' && E.disubName('sulfonic', 'chlorination', 'm') === '3-chlorobenzenesulfonic acid', 'disubstituted names (2)');
ok(E.disubMajor('toluene', 'o') && E.disubMajor('toluene', 'p') && !E.disubMajor('toluene', 'm'), 'methyl directs ortho/para');
ok(E.disubMajor('nitro', 'm') && !E.disubMajor('nitro', 'p') && E.disubMajor('chloro', 'p') && E.disubMajor('sulfonic', 'm'), 'nitro and sulfo direct meta, chloro ortho/para');
s = fresh(); s.prestigeTotal = 1; s.benzene = 1000; s.items.cursor = 10;
ok(!E.canDisub(s, 'toluene'), 'needs the product on the bench');
s.bench.active.toluene = { until: 600, y: 0.8 }; var db = E.derive(s).bps;
var hnd = s.reag.hno3, dr = E.disub(s, 'toluene', 'nitration', 'p', function () { return 0.5; });
ok(dr && dr.major && s.benzene === 1000 && s.reag.hno3 === hnd - 1 && E.derive(s).diOn, 'second substitution, main product, uses one HNO3');
ok(!E.canDisub(s, 'toluene'), 'one second substitution at a time');
// long syntheses
s = fresh(); ok(!E.startSynth(s, 'aspirin', 0), 'syntheses locked at first'); s.prestigeTotal = 3; s.benzene = 100;
ok(E.startSynth(s, 'aspirin', 1000) && s.benzene === 90 && !E.startSynth(s, 'ferrocene', 1000), 'one synthesis at a time, 10% of bank');
ok(!E.checkSynth(s, 1000 + 3599e3) && E.checkSynth(s, 1000 + 3600e3).id === 'aspirin' && s.synthDone.aspirin, 'aspirin takes 1 h of real time');
var cpb = E.derive(s).bpc; delete s.synthDone.aspirin; near(cpb, E.derive(s).bpc * 1.05, 'aspirin +5% per click');
// chemist cards
s = fresh(); s.totalEarned = 2e6; s.prestigeTotal = 1; var cc = E.checkCards(s);
ok(cc.length === 2 && s.cards.faraday && s.cards.mitscherlich, 'cards unlock from milestones');
ok(E.checkCards(s).length === 0, 'cards unlock once');
// loadouts and refund
s = fresh(); s.eyes = 20; E.buyDaniel(s, 'robot'); E.buyDaniel(s, 'robot'); E.buyDaniel(s, 'keyboard');
ok(E.danielSpent(s) === 4 && s.eyes === 16, 'eyes spent: tier k costs k x price');
E.saveLoadout(s, 1); ok(E.refundDaniel(s) === 4 && s.eyes === 20 && !Object.keys(s.daniel).length, 'full refund');
ok(E.refundDaniel(s) === 0, 'one refund per ascension');
ok(E.loadLoadout(s, 1) === 3 && s.daniel.robot === 2 && s.daniel.keyboard === 1, 'load a saved build');
s.prestigeAsc = 25; E.ascend(s); ok(!s.refundUsed, 'refund comes back after ascend');
// undo
s = fresh(); s.benzene = 1000; var snapU = E.buySnapshot(s); E.buyItem(s, 'cursor', 2); var u = E.makeUndo(snapU, s);
s.benzene += 5; ok(E.applyUndo(s, u) && !s.items.cursor && s.benzene === 1005, 'undo gives back what the buy cost and keeps later earnings');
ok(E.makeUndo(E.buySnapshot(s), s) === null, 'nothing to undo without a purchase');
// resonance streak
s = fresh(); var m1 = E.streakStep(s, true, 10), m2 = E.streakStep(s, true, 10.5), m3 = E.streakStep(s, true, 11.52);
ok(s.streak === 3 && m3 > m2 && m2 > m1, 'hits on the beat build the streak');
E.streakStep(s, true, 11.8); ok(s.streak === 1, 'an off-beat hit restarts it');
E.streakStep(s, false, 12); ok(s.streak === 0 && s.streakBest === 3, 'a miss drops it; best is kept');
s.streak = 50; s.streakT = 12; near(E.streakStep(s, true, 12.5) , 1 + C.streak.per * C.streak.max, 'streak bonus caps at x2', 1e-9);
// sabotage sparks
s = fresh(); ok(!E.sparkHit(s), 'no sparks without a takeover'); s.takeover.active = true;
for (var sp = 0; sp < 6; sp++) E.sparkHit(s);
ok(s.takeover.cut === C.sparkMax && near_ok(E.stealShare(s), C.takeover.bpsSteal * (1 - C.sparkCut * C.sparkMax)), 'sparks cut the steal, up to 4');
function near_ok(a, b) { return Math.abs(a - b) < 1e-12; }
E.destroyMachines(s); ok(s.takeover.cut === 0, 'cut resets after the takeover');
// records
s = fresh(); s.items.cursor = 10; E.tick(s, 30); s.runEarned = E.prestigeReq(s); E.prestige(s);
ok(s.rec.fastPrestige === 30, 'fastest prestige recorded');
// number styles
ok(BZ.fmt(1.5e12, { notation: 'cjk' }) === '1.50兆' && BZ.fmt(1234567, { notation: 'eng' }) === '1.23e6' && BZ.fmt(9.9e7, { notation: 'eng' }) === '99.0e6', 'number styles');
// old saves still load with the batch 2 fields
SAVES.forEach(function (v) {
  var ls = E.deserialize(fs.readFileSync(path.join(__dirname, 'saves', v + '.json'), 'utf8'));
  ok(Array.isArray(ls.loadouts) && ls.loadouts.length === 2 && ls.streak === 0 && JSON.stringify(ls.cards) === '{}', v + ' save gets batch 2 fields');
});

// ---------------- spin pivot for every molecule the big benzene can become ----------------
C.mols.forEach(function (m) {
  [true, false].forEach(function (lab) {
    var mm = BZ.Art.molecule(m.rings, { R: 40, labels: lab, both: true, centered: true }), g = BZ.Art.geometry(m.rings, 40);
    var pts = Object.keys(g.pos).map(function (k) { return g.pos[k]; });
    if (lab) Object.keys(g.H).forEach(function (k) { pts.push(g.H[k]); });
    var cx = mm.centre[0], cy = mm.centre[1], box = mm.box.map(Number);
    var far = function (x, y) { return Math.max.apply(null, pts.map(function (p) { return Math.hypot(p[0] - x, p[1] - y); })); };
    var tag = m.id + (lab ? ' (letters)' : ' (skeletal)');
    ok(Math.abs(box[0] + box[2] / 2 - cx) < 0.11 && Math.abs(box[1] + box[3] / 2 - cy) < 0.11, tag + ': spin pivot is the middle of the drawing');
    if (mm.symStep === 360) { // no symmetry: the pivot is the centre of the central hexagon (the ring nearest the smallest circle's centre)
      var mc = BZ.Art.minCircle(pts), cents = m.rings.map(function (k) { return BZ.Art.center(BZ.Art.slotHex(k), 40); });
      var dist = cents.map(function (c) { return Math.hypot(c[0] - mc[0], c[1] - mc[1]); }), dmin = Math.min.apply(null, dist);
      ok(cents.some(function (c) { return Math.hypot(c[0] - cx, c[1] - cy) < 1e-6; }), tag + ': pivot is a hexagon centre');
      ok(Math.abs(Math.hypot(cents[0][0] - cx, cents[0][1] - cy) - 0) < 1e-6 || dist.some(function (d, i) { return d === dmin && Math.hypot(cents[i][0] - cx, cents[i][1] - cy) < 1e-6; }), tag + ': pivot is the central hexagon');
    }
    if (mm.symStep < 360) { // a symmetric molecule turns about its symmetry centre, which is also the atom average
      var ax = 0, ay = 0, cs = Object.keys(g.pos).map(function (k) { return g.pos[k]; });
      cs.forEach(function (p) { ax += p[0] / cs.length; ay += p[1] / cs.length; });
      ok(Math.hypot(ax - cx, ay - cy) < 1e-6, tag + ': symmetric, so the pivot is its symmetry centre');
    }
  });
});

// ---------------- [v4 batch 3] ----------------
// ascension rules
(function () {
  var s = fresh(); s.prestigeAsc = C.ascendPrestiges; s.ascends = 0;
  var ch = E.modChoices(s);
  ok(ch.length === 3 && ch[0] === C.mods[0].id && new Set(ch).size === 3, 'three different rule choices');
  var b0 = E.bambooOnAscend(s); E.ascend(s, ch[1]);
  ok(s.mod === ch[1] && s.ascends === 1, 'ascend sets the chosen rule');
  s.prestigeAsc = C.ascendPrestiges;
  near(E.bambooOnAscend(s), b0 + E.modDef(ch[1]).bamboo, 'rule adds its bamboo at the next ascend');
  var bad = E.modChoices(s).indexOf('quiet') < 0 ? 'quiet' : 'thin';
  E.ascend(s, 'not-a-rule'); ok(s.mod === '' && s.modsDone === 1, 'unknown rule is ignored and the finished rule counts');
  ok(E.modChoices({ ascends: 7 })[0] === C.mods[1].id, 'rule choices rotate with ascensions');
  var q = fresh(); q.items.cursor = 10; var c1 = E.itemCost(q, 'cursor'); q.mod = 'inflation'; ok(E.itemCost(q, 'cursor') > c1, 'Inflation raises costs');
  var r = fresh(); var bpc = E.derive(r).bpc; r.mod = 'quiet'; near(E.derive(r).bpc, bpc * C.modClicks, 'Quiet lab cuts clicks');
  var g = fresh(); g.mod = 'practical'; ok(E.derive(g).goldPerMin === 0, 'Practical: no golden benzene');
  var m = fresh(); m.mod = 'machines'; m.benzene = 1e6; m.time = 1e4; m.takeover.last = 0; ok(E.maybeTakeover(m), 'Machines everywhere: takeover without a torch');
  var cl = fresh(); var t5 = E.danielTierEff(cl, 5); cl.mod = 'closed'; near(E.danielTierEff(cl, 5) - 1, (t5 - 1) * C.modDaniel, 'Closed book halves Daniel tiers');
  near(E.fusionBonus(24), 16, 'coronene bonus x16'); near(E.fusionBonus(54), 36, 'circumcoronene bonus x36'); near(E.fusionBonus(24, true), 4, 'Thin ring bonus C/6');
})();
// the outer ring past coronene
(function () {
  var s = fresh(); s.fusion.slots = [0, 1, 2, 3, 4, 5, 6]; s.rings = 50;
  ok(!E.outerOpen(s), 'outer ring closed without the node');
  ok(!E.fusePreview(s, [7]).ok, 'outer fuse refused without the node');
  s.lattice.circum = true; ok(E.outerOpen(s), 'outer ring opens with the node');
  var solo = [], pair = 0;
  for (var k = 7; k <= 18; k++) if (E.molOf(s.fusion.slots.concat([k]))) solo.push(k);
  ok(solo.length > 0 && solo.length < 12, 'some outer spots fuse alone, some need a partner (' + solo.join(',') + ')');
  var pv = E.fusePreview(s, [solo[0]]); ok(pv.ok && pv.cost === C.circum.ringCost, 'outer hex costs ' + C.circum.ringCost + ' ring');
  var m1 = E.fuse(s, [solo[0]]); ok(m1 && m1.outer && m1.C > 24 && m1.C % 2 === 0, 'fused an outer ring: ' + (m1 && m1.name));
  ok(s.fusion.route.every(function (id) { return E.molById(id); }), 'route keeps only molecules with perks');
  // every 19-slot fill is circumcoronene
  var full = []; for (var i = 0; i < 19; i++) full.push(i);
  var mc = E.molOf(full); ok(mc && mc.id === 'circumcoronene' && mc.C === 54 && mc.H === 18, 'circumcoronene is C54H18');
  var g = BZ.Art.geometry(full, 30); ok(g.kekule.length >= 1, 'circumcoronene has a Kekulé structure');
  ok(BZ.Art.clar(full).count === 7, 'circumcoronene Clar number 7');
  // every reachable outer molecule has a perfect matching (no radical carbon)
  var bad = 0, tried = 0;
  for (var a = 7; a <= 18; a++) for (var b = a + 1; b <= 18; b++) {
    var mm = E.molOf([0, 1, 2, 3, 4, 5, 6, a, b]); tried++;
    if (mm && !BZ.Art.geometry([0, 1, 2, 3, 4, 5, 6, a, b], 30).kekule.length) bad++;
  }
  ok(bad === 0, 'every valid two-ring outer molecule has a Kekulé structure (' + tried + ' pairs)');
  ok(!E.molOf([0, 1, 2, 3, 4, 5, 7]), 'outer ring needs all of coronene first');
  var cr = fresh(); cr.fusion.slots = full.slice(); cr.prestigeAsc = 21;
  ok(E.crystalsOnAscend(cr) === C.crystalBase + C.circum.crystals, 'circumcoronene gives extra crystals');
  var dd = fresh(); dd.fusion.slots = full.slice(); dd.lattice.circum = true; near(E.derive(dd).fusionMult, 36, 'circumcoronene fusion multiplier');
  var ld = E.deserialize(E.serialize(dd)); ok(ld.fusion.slots.length === 19, 'outer slots survive a save');
})();
// spectrum puzzles
(function () {
  var s = fresh(); var seq = [0.5, 0.7], i = 0; E.nmrNew(s, function () { return seq[i++]; });
  ok(s.nmr.fam === C.nmr.families[1].id && s.nmr.ans === 2, 'new puzzle picks a family and isomer');
  C.nmr.families.forEach(function (f) {
    var sig = f.isomers.map(function (x) { return x.ar.join('-') + '|' + x.me.join('-'); });
    ok(new Set(sig).size === f.isomers.length, f.id + ': each isomer has its own spectrum');
    f.isomers.forEach(function (x) { var hs = x.ar.reduce(function (a, b) { return a + b; }, 0); ok(hs === 6 - (f.id === 'tmb' ? 3 : 2), x.name + ' ring H count'); });
  });
  var sh = s.shards, ans = s.nmr.ans, out = E.nmrAnswer(s, ans);
  ok(out.right && s.nmrSolved === 1 && s.shards === sh + 1 && s.nmrNext === s.time + C.nmr.cooldown, 'right answer: shard + cooldown');
  ok(E.nmrAnswer(s, 0) === null, 'no answer without a puzzle');
  s.nmrNext = 0; E.nmrNew(s, function () { return 0; }); out = E.nmrAnswer(s, 2);
  ok(!out.right && s.nmrSolved === 1 && s.nmrNext === s.time + C.nmr.wrongCooldown, 'wrong answer: shorter cooldown, no shard');
  s.nmrNext = 0; s.buffs.flip = 1; E.nmrNew(s, function () { return 0; }); sh = s.shards; E.nmrAnswer(s, 0); ok(s.shards === (sh + 2) % C.orders.shardsPerRing || s.rings > 0, 'Kekulé flip doubles the shard');
})();
// [v4 review] resonance hits inside an exam don't leak into the paused normal-run order
(function () {
  var s = fresh(); s.ascends = 1; s.time = 1000; s.order = { kind: 'hits', base: s.resHits, target: 40, until: 1060, reward: 'rush', from: 'Billy' };
  var pid = C.papers[1].id; ok(E.startPaper(s, pid), 'paper starts');
  s.resHits += 3; s.goldenClicks += 2; s.time += 30; E.abandonPaper(s);
  ok(s.order.kind === 'hits' && E.orderProgress(s) === 0 && s.order.until === 1090, 'order progress stays 0 after hits in the paper, timer paused');
  s.order = { kind: 'golden', base: s.goldenClicks, target: 2, until: s.time + 60, reward: 'shard', from: 'Daniel' };
  E.startPaper(s, pid); s.goldenClicks += 2; E.abandonPaper(s); ok(E.orderProgress(s) === 0, 'golden clicks in the paper do not count');
})();
// perk text quotes the real numbers
ok(E.molById('bep').perk.indexOf('×' + C.prestigeGrowth) >= 0 && E.molById('bep').perk.indexOf('×' + C.perks.bepGrowth) >= 0, 'benzo[e]pyrene perk text matches the prestige growth');
ok(E.molById('naphthalene').perk.indexOf(C.perks.naphLife + ' s instead of ' + C.golden.lifeSec) >= 0, 'naphthalene perk text matches');
// snacks: noodles are always on, the others last 30 s after your last click
(function () {
  var s = fresh(); s.snacks.noodle = 1; var d = E.derive(s);
  ok(d.snackOn.noodle, 'noodles work without a click');
  s.snacks.tea = 1; ok(!E.derive(s).snackOn.tea, 'tea needs a click'); E.click(s); ok(E.derive(s).snackOn.tea, 'a click starts tea');
})();
// heated reactions + the chapter XII choice
(function () {
  var s = fresh(); var w = E.heatWindow(s); near(w[0], C.heat.lo, 'heat window low'); near(w[1], C.heat.hi, 'heat window high');
  ok(E.heatYield(s, 1) > E.heatYield(s, 0.2) && E.heatYield(s, 5) === E.heatYield(s, 1), 'heat yield grows with time in the band, capped');
  ok(!E.makeChoice(s, 'maybe') && E.makeChoice(s, 'help') && !E.makeChoice(s, 'shut') && s.choice === 'help', 'the choice is made once');
  var st = BZ.STORY.filter(function (c) { return c.id === 'ch12'; })[0];
  ok(st && st.pages.length === 3, 'chapter XII has three pages');
})();
// [v5 batch 1] softer ascension goal, ring bank, cheaper Circumcoronene node, many-ascension bot, new settings
(function () {
  var s = fresh(), R0 = E.prestigeReq(s);
  s.ascends = s.ascLayer = 6; near(E.prestigeReq(s), R0 * Math.pow(6, 6), 'goal x6 per ascension up to 6');
  s.ascends = s.ascLayer = 9; near(E.prestigeReq(s), R0 * Math.pow(6, 6) * Math.pow(3, 3), 'goal x3 per ascension after 6');
  ok(E.nodeDef('circum').cost === 6, 'Circumcoronene node costs 6 crystals');
  s = fresh(); s.rings = 12; var b0 = E.derive(s).bps; s.items.cursor = 10; b0 = E.derive(s).bps;
  ok(!E.boardFull(s) && E.derive(s).bankRings === 0, 'no ring bank before the board is full');
  s.fusion.slots = [0, 1, 2, 3, 4, 5, 6]; var d1 = E.derive(s);
  s.rings = 0; var d0 = E.derive(s);
  ok(E.boardFull(s) && d1.bankRings === 12, 'full coronene board banks 12 spare rings');
  near(d1.bps / d0.bps, 1 + 12 * C.ringBank.per, 'each banked ring is +1% bps');
  s.rings = 500; near(E.derive(s).bps / d0.bps, 1 + C.ringBank.cap * C.ringBank.per, 'ring bank caps at ' + C.ringBank.cap + ' rings');
  s.lattice.circum = true; ok(!E.boardFull(s) && E.derive(s).bankRings === 0, 'with the Circumcoronene node the board is full only at 19 hexagons');
  var n = E.serialize(fresh()); var back = E.deserialize(n); ok(back.settings.labSub === 'fusion' && back.settings.miniLeft === false, 'new settings load');
  var st = fresh(); st.settings.labSub = 'nmr'; st.settings.miniLeft = true; back = E.deserialize(E.serialize(st));
  ok(back.settings.labSub === 'nmr' && back.settings.miniLeft === true, 'new settings save');
  var r3 = BZ.Sim.run({ cps: 5, ascensions: 3, maxSec: 20 * 3600 });
  ok(r3.ascs.length === 3 && r3.ascs.every(function (a) { return a.sec > 0 && a.slots >= 7; }), 'bot plays 3 ascensions and reaches coronene in each (' + r3.ascs.map(function (a) { return Math.round(a.sec / 60); }).join(', ') + ' min)');
})();
// [v5 batch 2] reagent plants, N rings, hetero rings, azo dyes, calorimeter, Lattice tier 2, gallery
(function () {
  var s = fresh(); s.prestigeTotal = 1; s.reag.hno3 = 0;
  ok(!E.canReact(s, 'nitration'), 'no HNO3, no nitration');
  var per = E.plantPeriod(s, 'hno3'); s.reag.nh3 = 1; E.processPlants(s, per + 0.1);
  ok(s.reag.hno3 === 1 && s.reag.nh3 <= 1, 'the Ostwald plant turns NH3 into HNO3');
  s = fresh(); s.reag.nh3 = 0; s.reag.hno3 = 0; s.reagT.nh3 = 0; s.reagT.hno3 = 0; s.plants.nh3 = 1;
  E.processPlants(s, E.plantPeriod(s, 'hno3') * 0.99); ok(s.reag.hno3 === 0, 'no NH3, no HNO3');
  s = fresh(); E.processPlants(s, 1e6); ok(s.reag.so3 === E.plantCap(s, 'so3'), 'stock stops at the cap');
  s = fresh(); var c0 = E.plantCost(s, 'cl2'); s.benzene = c0; ok(E.buyPlant(s, 'cl2') && s.plants.cl2 === 2 && s.benzene === 0, 'plant level 2 costs ' + c0);
  near(E.plantPeriod(s, 'cl2'), C.plantSec / 2, 'level 2 makes reagent twice as fast');
  s.lattice.pressure = true; near(E.plantPeriod(s, 'cl2'), C.plantSec / 2 / C.pressureMult, 'High pressure node');
  s = fresh(); s.reag.so3 = 0; var off = E.offlineGain(s, 3 * C.plantSec); ok(s.reag.so3 === 3, 'plants work while you are away');
  // N rings
  s = fresh(); s.prestigeTotal = 1; s.items.cursor = 10; s.reag.nh3 = 6; var b0 = E.derive(s).bps;
  ok(E.azaSites(s).length === 6, 'benzene has 6 CH sites');
  var r = E.toggleAza(s, 0, 0); ok(r.ok && r.info.name === 'Pyridine' && r.first && s.gallery['aza:Pyridine'], 'one N in benzene is pyridine, new for the gallery');
  near(E.derive(s).bps / b0, 1 + C.aza.per, 'an N gives +8% bps');
  var dz = E.azaInfo(s); ok(dz.C === 5 && dz.H === 5 && dz.N === 1, 'pyridine is C5H5N');
  ok(E.toggleAza(s, 0, 3).info.name === 'Pyrazine', 'N opposite: pyrazine');
  ok(!E.toggleAza(s, 0, 1).ok, 'three N is too many');
  ok(E.toggleAza(s, 0, 3).removed && E.toggleAza(s, 0, 1).info.name === 'Pyridazine', 'N next door: pyridazine');
  s = fresh(); s.rings = 9; E.fuse(s, [1]); var sites = E.azaSites(s); ok(sites.length === 8, 'naphthalene has 8 CH sites');
  var names = {}; sites.forEach(function (a) { var t = fresh(); t.rings = 9; E.fuse(t, [1]); names[E.toggleAza(t, a[0], a[1]).info.name] = 1; });
  ok(names.Quinoline && names.Isoquinoline && Object.keys(names).length === 2, 'one N on naphthalene is quinoline or isoquinoline');
  s = fresh(); s.rings = 9; s.reag.nh3 = 5; var a0 = E.azaSites(s)[0]; E.toggleAza(s, a0[0], a0[1]);
  var before = s.fusion.aza.length; E.fuse(s, [1]); ok(s.fusion.aza.every(function (a) { return E.isAzaSite(s, a[0], a[1]); }), 'an N buried by a fusion is dropped (' + before + ' -> ' + s.fusion.aza.length + ')');
  s.prestigeAsc = C.ascendPrestiges; E.ascend(s, ''); ok(s.fusion.aza.length === 0, 'N rings reset on ascend');
  s = fresh(); s.reag.nh3 = 0; ok(E.toggleAza(s, 0, 0).why === 'nh3', 'an N needs NH3');
  // hetero rings
  ['pyridine', 'pyrrole', 'furan', 'thiophene', 'pyrylium'].forEach(function (id) { var e = C.hetero.filter(function (h) { return h.id === id; })[0]; ok(E.heteroInfo(e.n, e.q, e.x).kind === 'aromatic', id + ' is aromatic'); });
  ok(E.heteroInfo(6, 0, 'O').kind === 'non' && E.heteroInfo(5, 0, 'N').kind === 'none', '2H-pyran is not aromatic; other hetero rings are not on this bench');
  s = fresh(); var hr = E.tryRing(s, 5, 0, 'S'); ok(hr.kind === 'aromatic' && hr.isNew && s.huckel['h:thiophene'], 'thiophene counts as a find');
  // dyes
  s = fresh(); s.prestigeTotal = 1; s.items.cursor = 10; s.reag.hno3 = 5; ok(!E.canDiazo(s), 'diazotising needs aniline');
  s.bench.active.aniline = { until: 1e9, y: 0.8 }; var hn = s.reag.hno3;
  ok(E.diazotise(s) && s.reag.hno3 === hn - 1 && E.diazoOn(s), 'diazotise uses one HNO3');
  var bb = E.derive(s).bps; var cp = E.couple(s, 'sudan'); ok(cp && cp.first && s.dyes.sudan && !E.diazoOn(s), 'couple with 2-naphthol: Sudan I');
  near(E.derive(s).bps / bb, 1 + C.dyeBps, 'a new dye gives +2% bps');
  E.diazotise(s); s.time += C.diazoSec + 1; ok(!E.couple(s, 'hab'), 'the diazonium salt falls apart after 60 s');
  E.diazotise(s); ok(!E.couple(s, 'sudan').first && s.buffs.dye > s.time, 'a second batch gives the dye boost');
  // calorimeter
  s = fresh(); ok(!E.canCalor(s), 'calorimeter needs benzene found aromatic'); E.tryRing(s, 6, 0); ok(E.measureCalor(s) && s.calorim && !E.canCalor(s), 'measure once');
  near(3 * C.calor.alkene - C.calor.benzene, 152, 'resonance energy 152 kJ/mol');
  // Lattice tier 2
  s = fresh(); s.crystals = 100; ok(!E.buyNode(s, 'seed'), 'second row is locked at first');
  ['nucleation', 'memory', 'bench', 'stacking', 'heated'].forEach(function (id) { E.buyNode(s, id); });
  ok(E.tier2Open(s) && E.buyNode(s, 'seed'), 'five first-row nodes open the second row');
  var cr = s.crystals; ok(E.buyNode(s, 'anneal') && E.buyNode(s, 'anneal') && s.anneal === 2 && s.crystals === cr - 2 - 3, 'Annealing levels cost 2, then 3');
  s.prestigeAsc = C.ascendPrestiges; E.ascend(s, ''); ok(s.rings >= C.seedRings, 'Seed crystal: rings at the start of an ascension');
  s = fresh(); s.fusion.slots = [0, 1, 2, 3, 4, 5, 6]; s.prestigeAsc = 25; var c1 = E.crystalsOnAscend(s); s.lattice.twin = true; ok(E.crystalsOnAscend(s) === c1 + 1, 'Twinning: +1 crystal');
  // save round trip for the new fields
  s = fresh(); s.plants.nh3 = 3; s.reag.cl2 = 5; s.dyes.hab = true; s.gallery['aza:Quinoline'] = 5; s.anneal = 2; s.fusion.aza = [[0, 2]]; s.calorim = true; s.settings.dye = 'hab';
  var back = E.deserialize(E.serialize(s));
  ok(back.plants.nh3 === 3 && back.reag.cl2 === 5 && back.dyes.hab && back.gallery['aza:Quinoline'] === 5 && back.anneal === 2 && back.fusion.aza[0][1] === 2 && back.calorim && back.settings.dye === 'hab', 'Batch 2 fields save and load');
  var old = E.deserialize(JSON.stringify({ benzene: 5 })); ok(old.plants.nh3 === 1 && old.reag.hno3 === C.plantStart && old.fusion.aza.length === 0, 'old saves get starter plants');
})();

// ---------- v5 batch 3: circumcircumcoronene, graphene tiles, bulk prestige, seasons, language ----------
(function () {
  var all37 = []; for (var i = 0; i < 37; i++) all37.push(i);
  var m = E.molOf(all37); ok(m && m.id === 'circumcircumcoronene' && m.C === 96 && m.H === 24, 'all 37 hexagons make circumcircumcoronene C96H24');
  var g = BZ.Art.geometry(all37, 10); ok(Object.keys(g.V).length === 96 && Object.keys(g.H).length === 24 && g.kekule && Object.keys(g.kekule).length, 'drawing has 96 C, 24 H and a Kekule structure');
  var s = fresh(); s.lattice.circum = true; s.fusion.slots = all37.slice(0, 19); ok(!E.outer2Open(s), 'the third ring needs its Lattice node');
  s.lattice.circum2 = true; ok(E.outer2Open(s), 'Circumcircumcoronene node opens the third ring once circumcoronene is done');
  s.fusion.slots = all37.slice(0, 18); ok(!E.outer2Open(s), 'and only after all 19 inner hexagons');
  // fresh start with circumcoronene
  s = fresh(); s.lattice.nucleation = true; s.lattice.circum = true; s.lattice.circum2 = true; s.crystals = 0;
  s.prestigeAsc = C.ascendPrestiges; E.ascend(s, ''); ok(s.fusion.slots.length === 19 && E.molOf(s.fusion.slots).id === 'circumcoronene', 'with circum2 every ascension starts at circumcoronene');
  // crystals on ascend
  s = fresh(); s.lattice.circum = true; s.lattice.circum2 = true; s.fusion.slots = all37.slice(); s.prestigeAsc = C.ascendPrestiges;
  var c37 = E.crystalsOnAscend(s); s.fusion.slots = all37.slice(0, 19); ok(c37 === E.crystalsOnAscend(s) + C.circum2.crystals, 'C96H24 gives +' + C.circum2.crystals + ' crystals on ascend');
  // tiles
  s = fresh(); s.lattice.circum = true; s.lattice.circum2 = true; s.lattice.stacking = true; s.fusion.slots = all37.slice(); s.ascLayer = C.tile.minAsc - 1; s.ascends = 9;
  ok(!E.canTile(s), 'a tile needs ' + C.tile.minAsc + ' ascensions since the last one');
  s.ascLayer = C.tile.minAsc; s.bamboo = 50; s.panda.redPanda = 3; s.crystals = 4; s.eyes = 7; s.achievements = s.achievements || {};
  var req0 = E.prestigeReq(s); ok(E.canTile(s) && E.layTile(s), 'lay a tile');
  ok(s.tiles === 1 && s.ascLayer === 0 && s.ascCarry === C.tile.minAsc - C.tile.goalBack, 'tile resets the ascension count and carries the goal level minus ' + C.tile.goalBack);
  ok(s.bamboo === 0 && s.panda.redPanda === 0 && s.eyes === 0 && s.lattice.stacking && s.crystals === 4 + C.tile.crystals, 'tile resets bamboo, pandas and eyes, keeps the Lattice, adds crystals');
  near(E.prestigeReq(s), req0 / Math.pow(C.ascendReqMult, C.tile.goalBack), 'goals drop back by ' + C.tile.goalBack + ' ascensions');
  ok(s.fusion.slots.length === 19 && s.gallery.circumcircumcoronene, 'the next run starts at circumcoronene; gallery has C96H24');
  s.items.cursor = 1; near(E.derive(s).tileMult, C.tile.mult, 'one tile: bps x' + C.tile.mult);
  ok(E.ascMult(s) === Math.pow(C.ascendReqMult, C.tile.minAsc - C.tile.goalBack), 'ascMult counts carried levels');
  var back = E.deserialize(E.serialize(s)); ok(back.tiles === 1 && back.ascCarry === s.ascCarry && back.ascLayer === 0, 'tiles save and load');
  var old = E.deserialize(JSON.stringify({ benzene: 1, ascends: 4 })); ok(old.ascLayer === 4 && old.tiles === 0 && old.ascCarry === 0, 'old saves: ascension layer = ascensions so far');
  // sheet formula: C and H of t tiles joined edge to edge
  var sf = [1, 2, 3, 7].map(function (t) { var f = E.sheetFormula(t); return f.C + ',' + f.H; });
  ok(sf.join(' ') === '96,24 184,38 272,52 582,66', 'sheet formulas ' + sf.join(' '));
  ok(E.sheetFormula(7).cells === 7 * 37 && E.sheetFormula(37).cells === 37 * 37, 'tiles never overlap');
  ok(E.sheetFormula(37).C % 2 === 0 && [2, 3, 4, 5].every(function (t) { return E.sheetFormula(t).C % 2 === 0; }), 'every sheet has an even carbon count');
  var r1 = E.sheetFormula(1), r7 = E.sheetFormula(7); ok(r7.H / r7.C < r1.H / r1.C, 'H/C falls as the sheet grows');
  // bulk prestige
  s = fresh(); s.runEarned = E.prestigeReq(s) * Math.pow(C.prestigeGrowth, 3) * 1.01; ok(E.bulkCount(s) === 0, 'no bulk prestige before the first tile');
  s.tiles = 1; var k = E.bulkCount(s); ok(k === 4, 'bulk counts every goal passed in a row (' + k + ')');
  var r0 = s.rings, br = E.bulkPrestige(s); ok(br.k === 4 && s.prestigeAsc === 4 && s.rings === r0 + 4 * C.ringsPerPrestige && s.bulkPrestiges === 1, 'take 4 prestiges at once');
  s = fresh(); s.tiles = 1; s.prestigeAsc = C.ascendPrestiges - 2; s.runEarned = 1e300; ok(E.bulkCount(s) === 2, 'bulk stops at the ascension point');
  // pi-stacking soft cap
  s = fresh(); s.lattice.stacking = true; s.items.cursor = 1; s.crystalsTotal = 60; var b60 = E.derive(s).bps; s.crystalsTotal = 76;
  near(E.derive(s).bps / b60, Math.pow(C.stackingMult, 8), 'pi-stacking past 60 crystals counts 2 sqrt of the extra', 1e-6);
  // seasons
  var sea = function (y, mo, d) { return E.seasonFor(new Date(y, mo - 1, d)); };
  ok(sea(2027, 2, 6) === 'lny' && sea(2027, 2, 4) === 'lny' && sea(2027, 2, 20) === 'lny' && sea(2027, 2, 21) === '', 'Lunar New Year 2027: 2 days before to 14 after');
  ok(sea(2028, 1, 26) === 'lny' && sea(2027, 9, 15) === 'moon' && sea(2028, 10, 3) === 'moon' && sea(2027, 9, 19) === '', 'festival days from the table');
  ok(sea(2026, 12, 20) === 'kekule' && sea(2027, 4, 10) === 'dse' && sea(2027, 6, 1) === '', 'December and April skins');
  s = fresh(); s.settings.season = 'off'; ok(E.seasonOf(s, new Date(2026, 11, 20)) === '', 'seasonal skin can be switched off');
  s.settings.season = 'moon'; ok(E.seasonOf(s, new Date(2027, 5, 1)) === 'moon', 'or picked by hand');
  // language tables
  var I = BZ.I18N, kj = Object.keys(I.T.ja), kz = Object.keys(I.T.zh);
  ok(kj.length === kz.length && kj.every(function (x) { return x in I.T.zh; }), 'Japanese and Chinese tables have the same keys (' + kj.length + ')');
  ok(kj.every(function (x) { return I.T.ja[x] && I.T.zh[x]; }), 'no empty translations');
  var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ['Prestige', 'Ascend', 'Settings', 'Language', 'Seasonal skin', 'Graphene tile', 'Lay tile'].forEach(function (x) { ok(new RegExp('>' + x + '\\s*<').test(html) && x in I.T.ja, x + ' is on the page and translated'); });
  // story
  var ids = {}; BZ.STORY.forEach(function (c) { c.pages.forEach(function (p) { ok(!ids[p.id], 'unique page ' + p.id); ids[p.id] = 1; }); });
  ok(ids.c13p3 && ids.c14p1 && ids.c15p3, 'chapters XIII to XV exist');
})();

// ---------- v5.5 review fixes ----------
(function () {
  C.nmr.families.forEach(function (f) { f.isomers.forEach(function (iso) { var k = E.nmrClasses(iso.name);
    ok(JSON.stringify(k.ringH.map(function (o) { return o.length; })) === JSON.stringify(iso.ar) && JSON.stringify(f.group === 'CH₃' ? k.groups.map(function (o) { return 3 * o.length; }) : []) === JSON.stringify(iso.me), 'symmetry classes give the spectrum of ' + iso.name); }); });
  var s = fresh(); s.benzene = 1e300; var n = E.plantMaxLevels(s, 'nh3'); ok(n === C.plantMax - 1 && E.buyPlantMax(s, 'nh3') === n && s.plants.nh3 === C.plantMax, 'buy a plant to max level in one go');
  s = fresh(); s.benzene = E.plantCost(s, 'nh3') * 1.5; ok(E.plantMaxLevels(s, 'nh3') === 1, 'max levels counts only what you can afford');
  near(E.fusionBonus(60), 40, 'C60 bonus is x40 (the preview uses the same function)');
})();
// ---------- v5.4: first-unlock guides and the wiki ----------
(function () {
  var W = BZ.Wiki, es = W.entries(C, E), ids = {};
  es.forEach(function (e) { ok(e.id && e.title && e.group && typeof e.body === 'function' && !ids[e.id], 'wiki entry ' + e.id + ' is complete'); ids[e.id] = 1;
    if (e.when) ok(e.guide && e.guide.length < 260, 'guide for ' + e.id + ' is short'); });
  ok(es.length >= 25 && es.filter(function (e) { return e.when; }).length >= 20, 'wiki covers every system (' + es.length + ' pages, ' + es.filter(function (e) { return e.when; }).length + ' guides)');
  ['store', 'golden', 'orders', 'prestige', 'daniel', 'fusion', 'bench', 'plants', 'aza', 'huckel', 'nmr', 'dyes', 'synth', 'cards', 'ascend', 'panda', 'takeover', 'exams', 'crystals', 'outer', 'tiles'].forEach(function (id) { ok(ids[id], 'wiki has a page for ' + id); });
  var txt = W.text(C, E);
  ok(!/undefined|NaN|\[object/.test(txt), 'wiki text has no undefined or NaN');
  // the numbers in the wiki are the numbers in the code
  var F = W.formulas(C, E), has = function (s) { return F.indexOf(s) >= 0; };
  ok(has('\\text{price} = \\text{base} \\times ' + C.costGrowth + '^{n}'), 'wiki building price uses costGrowth ' + C.costGrowth);
  ok(has('\\text{bps} = n \\times \\text{base} \\times ' + C.milestoneMult + '^{\\lfloor n/' + C.milestoneEvery + ' \\rfloor} \\times ' + C.starMult + '^{s} \\times ' + C.upgrades.mult + '^{u}'), 'wiki building output formula');
  ok(has('R = 4 \\times 10^{14} \\times ' + C.prestigeGrowth + '^{p} \\times A') && C.prestigeBase === 4e14, 'wiki prestige goal');
  ok(has('\\text{eyes} = ' + C.eyesPerPrestige + ' + \\left\\lfloor \\log_{' + C.prestigeGrowth + '} \\frac{\\text{earned}}{R} \\right\\rfloor'), 'wiki eyes');
  ok(has('A = ' + C.ascendReqMult + '^{\\min(a,\\,' + C.ascendReqSoftAt + ')} \\times ' + C.ascendReqLate + '^{\\max(0,\\,a - ' + C.ascendReqSoftAt + ')}'), 'wiki ascension goal factor');
  ok(has('\\text{bamboo} = ' + C.bambooPerAscend + ' + \\left\\lfloor \\frac{\\min(p, ' + C.bambooBonusCap + ') - ' + C.ascendPrestiges + '}{' + C.bambooBonusEvery + '} \\right\\rfloor + \\text{rule card}'), 'wiki bamboo formula');
  ok(F.some(function (f) { return f.indexOf('\\text{crystals} = ' + C.crystalBase + ' + ') === 0; }), 'wiki crystal formula');
  ok(has('\\text{price} = ' + C.plantCost + ' \\times R \\times ' + C.plantGrowth + '^{L-1}'), 'wiki plant price');
  ok(has('\\text{bps} \\times ' + C.tile.mult + '^{t} \\quad (t \\text{ tiles})') && txt.indexOf(C.tile.minAsc + ' ascensions since your last tile') >= 0, 'wiki graphene tile');
  ok(has('\\pi\\text{ electrons} = 4n + 2') && has('3 \\times ' + C.calor.alkene + ' - ' + C.calor.benzene + ' = ' + (3 * C.calor.alkene - C.calor.benzene)), 'wiki Hückel and calorimeter');
  // every formula is valid LaTeX: KaTeX typesets it without an error
  var kctx = { console: console, Math: Math, Date: Date, JSON: JSON, String: String, Object: Object, Array: Array, Error: Error, RegExp: RegExp, Number: Number, Symbol: Symbol, Map: Map, Set: Set, WeakMap: WeakMap };
  kctx.globalThis = kctx; kctx.window = kctx; vm.createContext(kctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'vendor', 'katex', 'katex.min.js'), 'utf8'), kctx);
  var bad = F.filter(function (f) { try { kctx.katex.renderToString(f, { throwOnError: true, displayMode: true }); return false; } catch (e) { return true; } });
  ok(F.length >= 40 && bad.length === 0, 'KaTeX typesets all ' + F.length + ' wiki formulas' + (bad.length ? ': failed ' + bad.join(' | ') : ''));
  // checked against the engine itself, not just the config
  var s = fresh(); s.prestigeAsc = 3; s.ascLayer = 7;
  near(E.prestigeReq(s), C.prestigeBase * Math.pow(C.prestigeGrowth, 3) * Math.pow(C.ascendReqMult, C.ascendReqSoftAt) * Math.pow(C.ascendReqLate, 7 - C.ascendReqSoftAt), 'the wiki goal formula is the game\'s goal', 1e-9);
  s = fresh(); s.prestigeAsc = 40; ok(E.bambooOnAscend(s) === C.bambooPerAscend + Math.floor((Math.min(40, C.bambooBonusCap) - C.ascendPrestiges) / C.bambooBonusEvery), 'the wiki bamboo formula is the game\'s');
  s = fresh(); s.fusion.slots = [0, 1, 2, 3, 4, 5, 6]; s.prestigeAsc = 26; ok(E.crystalsOnAscend(s) === C.crystalBase + Math.floor((26 - 21) / C.crystalExtraEvery), 'the wiki crystal formula is the game\'s');
  near(E.fusionBonus(54), Math.pow(4, C.fusionBonusPow) * 54 / 24, 'the wiki fusion formula is the game\'s');
  s = fresh(); s.items.cursor = 25; var d0 = C.items[0];
  near(E.derive(s).itemBps.cursor, 25 * d0.bps * Math.pow(C.milestoneMult, 2) * Math.pow(C.starMult, C.stars.filter(function (x) { return x <= 25; }).length), 'the wiki building formula is the game\'s (25 cursors, no upgrades)', 1e-6);
  // change the constants and the wiki follows
  var C2 = JSON.parse(JSON.stringify(C)); C2.costGrowth = 1.13; C2.milestoneMult = 1.7; C2.prestigeGrowth = 2.5; C2.tile.mult = 3; C2.aza.per = 0.09; C2.bambooPerAscend = 7;
  var t2 = W.text(C2, E);
  var F2 = W.formulas(C2, E).join('\n');
  ok(F2.indexOf('\\text{base} \\times 1.13^{n}') >= 0 && F2.indexOf('1.7^{\\lfloor n/') >= 0 && F2.indexOf('2.5^{p}') >= 0 && F2.indexOf('\\times 3^{t}') >= 0 && t2.indexOf('+9% bps') >= 0 && F2.indexOf('\\text{bamboo} = 7 +') >= 0, 'wiki numbers come from the config, not typed in');
  // guides
  s = fresh(); ok(W.pending(s, C, E).length === 0, 'no guides on a new save');
  s.items.cursor = 1; ok(W.pending(s, C, E)[0] === 'store', 'first building: the store guide');
  s.guides.store = true; ok(W.pending(s, C, E).indexOf('store') < 0, 'a guide shows once');
  s.prestigeTotal = 1; s.eyesTotal = 5; s.ringsTotal = 1; var pd = W.pending(s, C, E);
  ok(['prestige', 'daniel', 'fusion', 'bench', 'plants', 'huckel', 'nmr'].every(function (id) { return pd.indexOf(id) >= 0; }), 'first prestige queues its guides in order: ' + pd.join(', '));
  s = fresh(); s.tiles = 1; ok(W.pending(s, C, E).indexOf('tiles') >= 0 && W.pending(s, C, E).indexOf('exams') >= 0, 'tile and exam guides');
  var back = E.deserialize(E.serialize(s)); ok(back.guidesInit === true, 'new saves keep guides on');
  s = E.deserialize(E.serialize(fresh())); s.guides.store = true; ok(E.deserialize(E.serialize(s)).guides.store === true, 'seen guides save and load');
  var old = E.deserialize(JSON.stringify({ benzene: 1, prestigeTotal: 3 })); ok(old.guidesInit === false, 'older saves: guides for what they know start as seen');
  // translated labels
  var I = BZ.I18N, jaAll = Object.keys(I.T.ja).map(function (k) { return I.T.ja[k]; }).join('') + Object.keys(I.G.ja).map(function (k) { return I.G.ja[k](C); }).join('');
  var kat = (jaAll.match(/[\u30A0-\u30FF]/g) || []).length, jp = (jaAll.match(/[\u3040-\u30FF\u4E00-\u9FFF]/g) || []).length;
  ok(kat / jp < 0.2, 'Japanese text is mostly kanji and hiragana (katakana ' + Math.round(kat / jp * 100) + '%)');
  es.forEach(function (e) { if (e.when) ok(I.G.ja[e.id] && I.G.zh[e.id] && I.G.ja[e.id](C).length > 20 && I.G.zh[e.id](C).length > 20, 'guide for ' + e.id + ' in Japanese and Chinese'); });
  I.set('ja'); ok(I.f('pays back {0}', '5s') === '5s で元が取れる' && BZ.fmtTime(95) === '1分35秒', 'templates and times in Japanese');
  I.set('zh'); ok(BZ.fmtTime(3700) === '1小時 1分', 'times in Chinese'); I.set('en'); ok(BZ.fmtTime(95) === '1m 35s', 'times in English');
  ok(Object.keys(I.T.ja).every(function (k) { return (k.match(/\{\d\}/g) || []).length === (I.T.ja[k].match(/\{\d\}/g) || []).length && (k.match(/\{\d\}/g) || []).length === (I.T.zh[k].match(/\{\d\}/g) || []).length; }), 'every template keeps its {0} slots in both languages');
  ['Wiki', 'New:', 'Read more', 'Got it', 'Search the wiki'].concat(es.map(function (e) { return e.title; })).forEach(function (k) { ok(k in BZ.I18N.T.ja && k in BZ.I18N.T.zh, 'translated: ' + k); });
  // [v5.6] full translation: every line of the story, news and achievements, with tags and {0} slots kept
  var tags = function (x) { return (x.match(/<\/?[a-z]+[^>]*>/g) || []).sort().join(''); };
  ok(Object.keys(I.T.ja).every(function (k) { return tags(k) === tags(I.T.ja[k]) && tags(k) === tags(I.T.zh[k]); }), 'every translation keeps the same HTML tags');
  var slots = function (x) { return (x.match(/\{\d+\}/g) || []).sort().join(''); };
  ok(Object.keys(I.T.ja).every(function (k) { return slots(k) === slots(I.T.ja[k]) && slots(k) === slots(I.T.zh[k]); }), 'every translation keeps the same {n} slots (to {10} and past)');
  var lines = [];
  BZ.STORY.forEach(function (c) { lines.push(c.title); c.pages.forEach(function (p) { lines.push(p.title, p.text); }); });
  BZ.NEWS.forEach(function (n) { lines.push(n[1]); });
  BZ.ACHIEVEMENTS.forEach(function (a) { lines.push(a.name, a.desc); });
  C.items.forEach(function (d) { lines.push(d.name, d.desc); });
  ['ja', 'zh'].forEach(function (lang) {
    I.set(lang);
    var left = lines.filter(function (x) { return typeof x === 'string' && /[a-z]{3}/.test(x) && I.t(x) === x && !(x in I.T[lang]) && !/^[A-Z][a-z]+(\[[a-z,]+\][a-z]+)?$/.test(x) && ['iPad', 'Minecraft', 'Benzene!'].indexOf(x) < 0; });
    ok(left.length === 0, lang + ': notebook, news, achievements and buildings all translated' + (left.length ? ' (missing: ' + left.slice(0, 3).join(' | ') + ')' : ''));
  });
  // [v5.6] outer molecules (circumcoronene and up) have no perk, so they never join the route (the Lab's route list crashed on them)
  var so = fresh(); so.fusion.slots = []; for (var q = 0; q < 37; q++) so.fusion.slots.push(q);
  var back2 = E.deserialize(E.serialize(so)); ok(back2.fusion.route.every(function (id) { return !!E.molById(id); }), 'a saved 37-ring board keeps only real route steps: ' + back2.fusion.route.join(','));
  // [v5.6.1] Dots's retest: the spectrum flow, the board's labels and the fuse button read in both languages
  ['This sample is {0}. Which one?', 'It was <b>{0}</b>. Each colour is one kind of hydrogen, and each kind gives one line, as tall as the number of H in it.', '<b class="hl">{0}</b> ring-H colours', '<b class="hl">{0}</b> lines',
    'Needs a partner hexagon', 'Can fuse on its own', 'Need {0} more ring', 'Need {0} more rings', 'Fusion board', 'Your next ascend gives {0} crystals.'].forEach(function (k) {
    ok(k in I.T.ja && k in I.T.zh, 'translated: ' + k);
  });
  var intro = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").match(/data-sub="fusion">([^<]*)</)[1];
  ok(/k-th fusion costs k rings/.test(intro) && /past coronene, each new hexagon costs 1 ring/.test(intro), 'the Lab intro gives both ring prices');
  I.set('zh'); ok(/k 次融合要 k 個環/.test(I.t(intro)) && /1 個環/.test(I.t(intro)), 'and so does its Chinese');
  I.set('zh'); ok(I.t('Benzene Clicker') === '苯環工坊' && I.f('{0} benzene · {1}', '5', I.t('Benzene Clicker')) === '5 苯 · 苯環工坊', 'the Chinese name is 苯環工坊, in the tab title too');
  I.set('ja'); ok(I.t('Buy 50 T-shirts') === 'Tシャツを50枚買う' && I.t('Reach 3 prestiges') === '転生3回に届く', 't() finds a key with the numbers taken out');
  ok(I.t('Ready in 2 h, even if you close the game.') === 'ゲームを閉じていても2時間で完成します。', 'templates fill numbers back in');
  I.set('en');
})();

// ---------- v6: sound ----------
(function () {
  var K = C.sound, X = BZ.Sound, gids = K.groups.map(function (g) { return g.id; }), ids = {};
  ok(K.events.length === 25 && K.groups.length === 5, '25 sound events in 5 groups');
  K.events.forEach(function (e) { ok(!ids[e.id] && gids.indexOf(e.group) >= 0 && e.name, 'sound event ' + e.id + ' is complete'); ids[e.id] = 1;
    ok(X.built.indexOf(e.id) >= 0, 'built-in sound for ' + e.id); });
  ok(X.built.length === K.events.length, 'no built-in sound without an event');
  // every sound the interface asks for is a real event (and every event is used somewhere)
  var ui = fs.readFileSync(path.join(dir, 'ui.js'), 'utf8'), used = {};
  ui.replace(/sfx\('([A-Za-z]+)'/g, function (m, id) { used[id] = 1; return m; });
  ui.replace(/'([A-Za-z]+)' : '([A-Za-z]+)'\)/g, function (m, a, b) { if (ids[a] && ids[b]) { used[a] = used[b] = 1; } return m; });
  Object.keys(used).forEach(function (id) { ok(ids[id], 'ui.js plays a configured sound: ' + id); });
  K.events.forEach(function (e) { ok(used[e.id], 'the game plays ' + e.id + ' somewhere'); });
  // defaults, loudness, saves
  var s = fresh(), sn = s.settings.snd;
  ok(s.settings.sound === false, 'new games start with sound off');
  ok(sn.all === K.all && K.groups.every(function (g) { return sn.g[g.id] === g.vol; }) && K.events.every(function (e) { return sn.v[e.id] === 1 && sn.src[e.id] === (e.def || 'built') && sn.p[e.id] === 0 && sn.ts[e.id] === 0 && sn.te[e.id] === 0; }) && sn.src.tick === 'off' && sn.music === K.music && sn.musicOn === false, 'sound defaults: every group and event (the beat tick starts off)');
  near(X.level(sn, 'click'), K.all * K.groups[0].vol, 'loudness = event x group x All sound');
  sn.all = 0.5; sn.g.big = 0.4; sn.v.prestige = 0.25; near(X.level(sn, 'prestige'), 0.05, 'loudness 0.5 x 0.4 x 0.25 = 0.05');
  near(X.level(sn, 'nope'), 0, 'an unknown event is silent');
  sn.src.click = 'file'; sn.src.res = 'off'; s.settings.sound = true;
  var b = E.deserialize(E.serialize(s));
  ok(b.settings.sound && b.settings.snd.all === 0.5 && b.settings.snd.g.big === 0.4 && b.settings.snd.v.prestige === 0.25 && b.settings.snd.src.click === 'file' && b.settings.snd.src.res === 'off', 'sound settings save and load');
  var old = E.deserialize(JSON.stringify({ benzene: 5, settings: { sound: true } }));
  ok(old.settings.sound === true && old.settings.snd.all === K.all && old.settings.snd.src.ascend === 'built', 'an older save (one sound switch) keeps it on and gets the new defaults');
  var bad = E.deserialize(JSON.stringify({ benzene: 5, settings: { snd: { all: 7, g: { clicks: -3 }, v: { buy: 'x' }, src: { buy: 'http://x', gold: 'off' } } } }));
  ok(bad.settings.snd.all === 1 && bad.settings.snd.g.clicks === 0 && bad.settings.snd.v.buy === 1 && bad.settings.snd.src.buy === 'built' && bad.settings.snd.src.gold === 'off', 'broken sound settings are clamped to 0..1 and built/file/off');
  // which files can be added (before they are read)
  var MB = 1048576, f = function (name, size, type) { return { name: name, size: size, type: type || '' }; };
  ok(X.check(f('tap.mp3', 1000), 0) === '' && X.check(f('a.OGG', 1000), 0) === '' && X.check(f('x.wav', 1000), 0) === '' && X.check(f('y.m4a', 1000), 0) === '', 'mp3, ogg, wav and m4a are accepted');
  ok(X.check(f('voice', 1000, 'audio/webm'), 0) === '', 'any audio/* type is tried too');
  ok(X.check(f('notes.txt', 10, 'text/plain'), 0) === 'type', 'a text file is refused');
  ok(X.check(f('big.mp3', K.maxFileMB * MB + 1), 0) === 'size' && X.check(f('ok.mp3', K.maxFileMB * MB), 0) === '', 'per-file limit is ' + K.maxFileMB + ' MB');
  ok(X.check(f('a.mp3', MB), K.totalMB * MB - MB / 2) === 'total' && X.check(f('a.mp3', MB), K.totalMB * MB - MB) === '', 'total limit is ' + K.totalMB + ' MB');
  // with no browser audio, playing does nothing and never throws
  X.setState(s); var threw = false; try { X.play('click'); X.play('beat', { n: 9 }); X.play('nope'); } catch (e) { threw = true; } ok(!threw, 'playing without web audio is safe');
  // the page, the offline cache, the wiki and both languages
  var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  ok(/id="setSecSound"/.test(html) && /id="soundBox"/.test(html) && /id="muteBtn"/.test(html) && /id="setSecGeneral"/.test(html) && /id="setSecSave"/.test(html), 'Settings has General, Sound and Save sections and a mute button');
  ok(html.indexOf('js/sound.js') > 0 && html.indexOf('js/sound.js') < html.indexOf('js/ui.js') && sw.indexOf("'js/sound.js'") > 0, 'sound.js loads before ui.js and is in the offline cache');
  var W = BZ.Wiki, pg = W.get('sound', C, E), txt = pg.body();
  ok(pg && txt.indexOf(K.maxFileMB + ' MB') >= 0 && txt.indexOf(K.totalMB + ' MB') >= 0 && txt.indexOf(K.maxSec + ' s') >= 0 && txt.indexOf(K.voices + ' copies') >= 0, 'wiki Sound page uses the numbers from config');
  ok(K.events.every(function (e) { return txt.indexOf(e.name) >= 0; }), 'wiki Sound page lists every event');
  var s2 = fresh(); ok(W.pending(s2, C, E).indexOf('sound') < 0, 'no sound guide while sound is off'); s2.settings.sound = true; ok(W.pending(s2, C, E).indexOf('sound') >= 0, 'turning sound on brings its guide');
  var I = BZ.I18N;
  K.events.map(function (e) { return e.name.replace(/\d+/, '{0}'); }).concat(K.groups.map(function (g) { return g.name; }), ['Sound', 'General', 'Sound on', 'All sound', 'Built-in', 'My file', 'Use my file', 'Reset all sounds', 'Turn sound on', 'Turn sound off', 'Sound for {0}', 'Sound added', '{0} now plays for {1}.'])
    .forEach(function (k) { ok(k in I.T.ja && k in I.T.zh, 'translated: ' + k); });
  I.set('ja'); ok(I.t('Each sound file can be up to 2 MB.') === '音のファイルは1つ2 MBまでです。' && I.f('{0} now plays for {1}.', 'tap.mp3', I.t('Prestige')) === '「転生」でtap.mp3が鳴るようになりました。', 'sound messages in Japanese');
  I.set('zh'); ok(I.t('Use an mp3, ogg, wav or m4a file.') === '請使用 mp3、ogg、wav 或 m4a 檔案。', 'sound messages in Chinese'); I.set('en');
})();

// ---------- v6 batches 2 and 3 ----------
(function () {
  var K = C.sound, X = BZ.Sound;
  // molecule chords: the same numbers as plan-v6/huckel.py (NumPy) and the textbook Hückel pi energies
  var ch = function (sl, aza) { return X.chord(sl, aza || []); };
  var bz = ch([0]); ok(bz.C === 6 && bz.H === 6 && bz.notes.join(' ') === 'G3 D4', 'benzene chord: G3 D4'); near(bz.piEnergy, 8, 'benzene pi energy 8 beta', 1e-9);
  var nap = ch([0, 1]); ok(nap.notes.join(' ') === 'E3 A3 C4 D4 E4', 'naphthalene chord'); near(nap.piEnergy, 13.683, 'naphthalene pi energy 13.683 beta', 1e-4);
  var an = ch([0, 1, 4]), ph = ch([0, 1, 3]);
  ok(an.C === 14 && ph.C === 14 && an.notes.join(' ') === 'E3 G3 A3 D4 G4' && ph.notes.join(' ') === 'E3 G3 A3 C4 E4', 'anthracene and phenanthrene (both C14H10) sound different');
  near(an.piEnergy, 19.314, 'anthracene pi energy', 1e-4); near(ph.piEnergy, 19.448, 'phenanthrene pi energy', 1e-4);
  near(ch([0, 1, 2, 3]).piEnergy, 22.505, 'pyrene pi energy', 1e-4);
  var co = ch([0, 1, 2, 3, 4, 5, 6]); ok(co.C === 24 && co.H === 12 && co.notes.join(' ') === 'D3 G3 A3 C4 D4 E4', 'coronene chord'); near(co.piEnergy, 34.572, 'coronene pi energy', 1e-4);
  var big = []; for (var i = 0; i < 37; i++) big.push(i); var cc = ch(big); ok(cc.C === 96 && cc.H === 24 && cc.notes.length === K.chord.max, 'circumcircumcoronene C96H24: chord capped at ' + K.chord.max + ' notes');
  var py = ch([0], [[0, 0]]); ok(py.x[0] > 2 && py.notes.join(' ') !== bz.notes.join(' '), 'an N (h = 0.5) changes the chord: pyridine ' + py.notes.join(' '));
  ok(bz.freqs.every(function (f, i) { return i === 0 || f > bz.freqs[i - 1]; }) && Math.abs(bz.freqs[0] - 196) < 0.1, 'chord notes rise from the most stable level (G3 = 196 Hz)');
  var ev = X.eigSym([[0, 1, 0], [1, 0, 1], [0, 1, 0]]); near(ev[0], Math.SQRT2, 'eigenvalues of the allyl matrix: sqrt 2'); near(ev[1], 0, 'allyl: 0'); near(ev[2], -Math.SQRT2, 'allyl: -sqrt 2');
  // trim and pitch spread
  var w = X.window(4, 0.5, 2); near(w.start, 0.5, 'trim: starts at 0.5 s'); near(w.dur, 1.5, 'trim: plays 1.5 s');
  w = X.window(30, 0, 0); near(w.dur, K.maxSec, 'no trim: the first ' + K.maxSec + ' s'); w = X.window(4, 3, 1); near(w.dur, 1, 'an end before the start plays to the end');
  var s = E.deserialize(JSON.stringify({ benzene: 1, settings: { snd: { p: { click: 0.9 }, ts: { click: -2 }, te: { click: 99 }, music: 3, musicOn: true } } }));
  ok(s.settings.snd.p.click === K.pitchMax && s.settings.snd.ts.click === 0 && s.settings.snd.te.click === K.maxSec && s.settings.snd.music === 1 && s.settings.snd.musicOn === true, 'pitch spread, trim and music volume are clamped');
  // settings for the Next line and Simple view
  s = fresh(); ok(s.settings.whatNext === true && s.settings.simple === false, 'the Next line is on and Simple view off for new games');
  s.settings.simple = true; s.settings.whatNext = false; var b = E.deserialize(E.serialize(s)); ok(b.settings.simple === true && b.settings.whatNext === false, 'Simple view and the Next line save');
  var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ok(/id="setSimple"/.test(html) && /id="setWhatNext"/.test(html) && /id="shareBtn"/.test(html), 'Settings has Simple view and the Next line switch; Stats has Save picture');
  // wiki
  var W = BZ.Wiki, pg = W.get('chords', C, E); ok(pg && pg.body().indexOf('G3 D4') >= 0 && pg.body().indexOf('34.572') >= 0, 'wiki Molecule chords page shows computed chords');
  var st = W.get('sound', C, E).body(); ok(st.indexOf(K.musicMB + ' MB') >= 0 && st.indexOf(K.recSec + ' s') >= 0 && st.indexOf('Export sounds') >= 0, 'wiki Sound page covers music, recording and sound packs');
  var I = BZ.I18N;
  ['Beat tick', 'Molecule chords', 'Music', 'Pitch spread', 'Start', 'End', 'Export sounds', 'Import sounds', 'Simple view (hide finished things and long explanations)', 'Save picture',
    'Fuse a ring in the Lab', 'Buy a Lattice node', 'Solve a spectrum puzzle', 'Lay a graphene tile', 'Use your reagents: a plant is full', 'Sounds imported', 'Music added']
    .forEach(function (k) { ok(k in I.T.ja && k in I.T.zh, 'translated: ' + k); });
})();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
