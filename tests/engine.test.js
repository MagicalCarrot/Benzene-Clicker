// Run with: node tests/engine.test.js   (no dependencies)
'use strict';
var vm = require('vm'), fs = require('fs'), path = require('path');
var dir = path.join(__dirname, '..', 'js');
var ctx = { console: console, Math: Math, Date: Date, JSON: JSON,
  btoa: function (s) { return Buffer.from(s, 'binary').toString('base64'); },
  atob: function (b) { return Buffer.from(b, 'base64').toString('binary'); },
  unescape: unescape, escape: escape, encodeURIComponent: encodeURIComponent, decodeURIComponent: decodeURIComponent };
ctx.globalThis = ctx; vm.createContext(ctx);
['config', 'format', 'achievements', 'engine'].forEach(function (f) {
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
near(E.derive(s).baseBps, 10 * 1 * 2, '10 cursors hit the first x2 milestone');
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
near(E.itemCost(s, 'formula', 1), 2945200 * (1 - 0.03), 'T-shirt challenge on most expensive');
s.items.tshirt = 60;
near(E.itemCost(s, 'formula', 1), 2945200 * 0.95, 'T-shirt challenge caps at 5%');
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
E.clickGolden(s, function () { return 0.9; });
near(E.derive(s).bps, 117808 * 3, 'golden effect 2 = +200% bps');
s = fresh(); s.panda.oreo = 1; s.panda.redPanda = 0;
r = E.clickGolden(s, function () { return 0.1; });
ok(r.share === 10 && r.sec === 5, 'oreo changes effect 1 to +1000% for 5s');
s = fresh(); s.daniel.machine = 10;
near(E.derive(s).goldPerMin, 0.4 + 1, 'benzene machine +0.1/min per tier');

// prestige
s = fresh(); s.runEarned = 1e14 - 1;
ok(!E.canPrestige(s), 'needs 100T');
s.runEarned = 1e14; s.items.cursor = 5;
ok(E.prestige(s) === 5 && s.eyes === 5 && !s.items.cursor && s.benzene === 0, 'prestige gives 5 eyes and resets run');
near(E.prestigeReq(s), 1.6e14, 'requirement x1.6');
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
s.runEarned = 1e14; E.prestige(s); near(s.benzene, 1e6, 'beginner\u2019s luck 1M');
s = fresh(); s.bamboo = 4; s.items.cursor = 1;
near(E.derive(s).bps, 1.2, 'passive +5% bps per bamboo');

// takeover
s = fresh(); s.panda.torch = 1; s.benzene = 3e14;
E.tick(s, 0.05);
ok(s.takeover.active && s.takeovers === 1, 'takeover triggers at 200T with a torch');
var stolen = s.takeover.stolen;
near(stolen, 3e14 * 0.1, 'takeover grabs 10%', 1e-6);
var before = s.benzene; near(E.destroyMachines(s), stolen * 1.25, 'fast destroy returns 125%');
ok(!s.takeover.active, 'takeover ends');
s.time += 1000; s.benzene = 3e14; E.tick(s, 0.05); s.time += 30;
near(E.takeoverReturn(s), 1.2, 'mid destroy 120%');
s.time += 100; near(E.takeoverReturn(s), 1.05, 'slow destroy 105%');
s.panda.oreo = 2; near(E.takeoverReturn(s), 1.25, 'oreo +10% each');

// heated cursor
s = fresh(); s.panda.heated = 1; s.benzene = 1000;
E.tick(s, 0.05);
ok((s.items.cursor || 0) + (s.items.tshirt || 0) > 0, 'heated cursor buys items');

// achievements
ok(BZ.ACHIEVEMENTS.length === 55, '55 achievements');
var ids = BZ.ACHIEVEMENTS.map(function (a) { return a.id; }).join();
ok(ids === Array.from({ length: 55 }, function (_, i) { return i + 1; }).join(), 'achievement ids 1..55');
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

// formatting
ok(BZ.fmt(999) === '999', 'fmt 999');
ok(BZ.fmt(1234) === '1,234', 'fmt 1,234');
ok(BZ.fmt(1.5e6) === '1.50 M', 'fmt 1.50 M (' + BZ.fmt(1.5e6) + ')');
ok(BZ.fmt(1e14) === '100 T', 'fmt 100 T (' + BZ.fmt(1e14) + ')');
ok(BZ.fmt(999999999) === '1.00 B', 'fmt rounds up to next suffix (' + BZ.fmt(999999999) + ')');
ok(BZ.fmt(1.7e308) === '1.70e308', 'fmt 1.7e308 (' + BZ.fmt(1.7e308) + ')');
ok(BZ.fmt(Infinity) === '∞' && BZ.fmt(NaN) === '0', 'fmt edge cases');
ok(BZ.fmt(2.5e9, { notation: 'sci' }) === '2.50e9', 'fmt sci');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
