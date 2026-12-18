/* Achievements from the design doc: 47 normal (+0.5% bps each), 9 secret (+10% bps each). */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  function it(s, id) { return s.items[id] || 0; }
  function dn(s, id) { return s.daniel[id] || 0; }

  var NORMAL = [
    [1, 'Benzene!', 'Obtain 1 benzene', function (s) { return s.totalEarned >= 1; }],
    [2, 'Auto Clicker', 'Buy 1 Cursor', function (s) { return it(s, 'cursor') >= 1; }],
    [3, 'No Thank you', 'Buy 1 T-shirt', function (s) { return it(s, 'tshirt') >= 1; }],
    [4, 'Benzene ^ 2', 'Reach 61,011,721 benzene', function (s) { return s.benzene >= 61011721; }],
    [5, 'Carbon Emission', 'Buy 1 iPad', function (s) { return it(s, 'ipad') >= 1; }],
    [6, 'Coal Ore?', 'Buy 1 Minecraft', function (s) { return it(s, 'minecraft') >= 1; }],
    [7, 'The true meaning', 'Buy 1 DI role', function (s) { return it(s, 'dirole') >= 1; }],
    [8, 'To the roots', 'Buy 1 Benzene Formula', function (s) { return it(s, 'formula') >= 1; }],
    [9, 'Yum', 'Buy 1 Cola', function (s) { return s.cola >= 1; }],
    [10, 'You\u2019re getting there', 'Reach 10 million benzene', function (s) { return s.benzene >= 1e7; }],
    [11, 'Halfway there', 'Reach 50T benzene', function (s) { return s.benzene >= 5e13; }],
    [12, 'Integral enthusiast', 'Buy 50 DI roles', function (s) { return it(s, 'dirole') >= 50; }],
    [13, 'Boutique', 'Buy 50 T-shirts', function (s) { return it(s, 'tshirt') >= 50; }],
    [14, 'Apple store', 'Buy 50 iPads', function (s) { return it(s, 'ipad') >= 50; }],
    [15, 'Jitter Clicker', 'Buy 50 Cursors', function (s) { return it(s, 'cursor') >= 50; }],
    [16, 'Chemist', 'Buy 50 Benzene Formulas', function (s) { return it(s, 'formula') >= 50; }],
    [17, 'I forgot my mojang account', 'Buy 50 Minecraft', function (s) { return it(s, 'minecraft') >= 50; }],
    [18, 'Back to square one?', 'Prestige once', function (s) { return s.prestigeTotal >= 1; }],
    [19, 'Gamer', 'Buy 1 Daniel Keyboard', function (s) { return dn(s, 'keyboard') >= 1; }],
    [20, 'Programmer', 'Buy 1 Daniel Laptop', function (s) { return dn(s, 'laptop') >= 1; }],
    [21, '-273 \u00b0C', 'Buy 1 Daniel School Coat', function (s) { return dn(s, 'coat') >= 1; }],
    [22, '4D Supporter', 'Buy 1 4D Miner', function (s) { return dn(s, 'miner4d') >= 1; }],
    [23, '4D HyperSupporter', 'Buy 10 4D Miners', function (s) { return dn(s, 'miner4d') >= 10; }],
    [24, 'Integral speedrunner', 'Buy 1 Daniel DS role', function (s) { return dn(s, 'dsrole') >= 1; }],
    [25, 'Integral destroyer', 'Buy 10 Daniel DS roles', function (s) { return dn(s, 'dsrole') >= 10; }],
    [26, 'Laboratory', 'Buy 1 Daniel Chem Lab', function (s) { return dn(s, 'chemlab') >= 1; }],
    [27, 'O Shiny', 'Click on a golden benzene', function (s) { return s.goldenClicks >= 1; }],
    [28, 'Negotiator', 'Buy 1 Daniel Mock Paper', function (s) { return dn(s, 'mock') >= 1; }],
    [29, 'Dirt Cheap', 'Buy 13 Daniel Mock Papers', function (s) { return dn(s, 'mock') >= 13; }],
    [30, 'Third transmigration', 'Prestige 3 times', function (s) { return s.prestigeTotal >= 3; }],
    [31, 'Age of machines', 'Buy 1 Daniel Robot', function (s) { return dn(s, 'robot') >= 1; }],
    [32, 'Slow increment', 'Buy 1 Daniel Eye++', function (s) { return dn(s, 'eyepp') >= 1; }],
    [33, 'I show benzene', 'Buy 10 Daniel Benzene Machines', function (s) { return dn(s, 'machine') >= 10; }],
    [34, 'Cat lives', 'Prestige 9 times', function (s) { return s.prestigeTotal >= 9; }],
    [35, 'The start of the end of the game?', 'Ascend once', function (s) { return s.ascends >= 1; }],
    [36, 'Panda', 'Obtain 12 bamboo', function (s) { return s.bambooTotal >= 12; }],
    [37, 'Furry', 'Obtain 1 red panda', function (s) { return s.panda.redPanda >= 1; }],
    [38, 'Furry deluxe', 'Obtain 4 red pandas', function (s) { return s.panda.redPanda >= 4; }],
    [39, 'I see the light', 'Obtain 1 torch', function (s) { return s.panda.torch >= 1; }],
    [40, 'Arson committer', 'Obtain 10 torches', function (s) { return s.panda.torch >= 10; }],
    [41, 'Here\u2019s a treat', 'Obtain 1 red panda snack', function (s) { return s.panda.snack >= 1; }],
    [42, 'That\u2019s too many treats', 'Obtain 50 red panda snacks', function (s) { return s.panda.snack >= 50; }],
    [43, 'New oreo flavour', 'Obtain 1 bamboo flavoured oreo', function (s) { return s.panda.oreo >= 1; }],
    [44, 'Diabetic', 'Obtain 50 bamboo flavoured oreos', function (s) { return s.panda.oreo >= 50; }],
    [45, 'Self awareness', 'Trigger a machinery takeover', function (s) { return s.takeovers >= 1; }],
    [46, 'Maniac', 'Ascend 10 times', function (s) { return s.ascends >= 10; }],
    [47, 'There is no end', 'Ascend 100 times', function (s) { return s.ascends >= 100; }]
  ];

  function maxEfficiency(s) {
    var D = BZ.CONFIG.daniel;
    for (var i = 0; i < D.length; i++) {
      var need = D[i].id === 'machine' ? 40 : D[i].id === 'mock' ? 13 : D[i].id === 'catalyst' ? 5 : 100;
      if ((s.daniel[D[i].id] || 0) < need) return false;
    }
    return true;
  }

  var SECRET = [
    [48, 'Double range', 'Obtain 1.7e308 bpc', function (s, d) { return d.bpc >= 1.7e308; }],
    [49, 'Maximum efficiency', 'Max every Daniel upgrade (100 each; Machine 40, Mock Paper 13)', function (s) { return maxEfficiency(s); }],
    [50, 'Self reliance', 'Prestige once without buying anything in the normal or Daniel store', function (s) { return !!s.flags.selfReliance; }],
    [51, 'Bamboo Plantation', 'Obtain 1024 lifetime bamboo', function (s) { return s.bambooTotal >= 1024; }],
    [52, 'Hardcore player', 'Ascend without buying anything in the normal or Daniel store', function (s) { return !!s.flags.hardcore; }],
    [53, 'True clicker', 'Have bpc of at least 500% of bps without a golden buff', function (s, d) { return d.bps > 0 && d.bpcNoGold >= 5 * d.bps; }],
    [54, 'Ascension to heaven', 'Ascend 1024 times', function (s) { return s.ascends >= 1024; }],
    [55, 'Just\u2026 why', 'Prestige 8196 times', function (s) { return s.prestigeTotal >= 8196; }],
    [56, 'The real DSE', 'Finish exam Paper 8', function (s) { return (s.papers && s.papers.p8 || 0) > 0; }]
  ];

  // Achievement tree from the design doc: the trunk is "Main progression" in order,
  // and every other normal achievement hangs off its parent.
  BZ.ACH_TREE = {
    trunk: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 21, 22, 24, 26, 27, 28, 30, 34, 35, 37, 39, 41, 43, 45],
    parent: { 15: 2, 13: 3, 14: 5, 17: 6, 12: 7, 16: 8, 4: 10, 23: 22, 25: 24, 29: 28, 33: 27, 31: 30, 32: 30,
      36: 35, 46: 35, 47: 46, 38: 37, 40: 39, 42: 41, 44: 43 }
  };

  BZ.ACHIEVEMENTS = NORMAL.map(function (a) { return { id: a[0], name: a[1], desc: a[2], test: a[3], secret: false }; })
    .concat(SECRET.map(function (a) { return { id: a[0], name: a[1], desc: a[2], test: a[3], secret: true }; }));
})(typeof window !== 'undefined' ? window : globalThis);
