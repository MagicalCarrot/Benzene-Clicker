/* Benzene Clicker — the news line under the counter, and number names for big-number moments [v4].
 * Each line has a test on the game state s (and derived values d); a line shows only while its test passes. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  function n(s, id) { return (s.items && s.items[id]) || 0; }
  BZ.NEWS = [
    [function (s) { return s.totalEarned < 100; }, 'A single benzene molecule sits on the bench. Billy pokes it.'],
    [function (s) { return s.totalEarned < 1e4; }, 'Daniel asks why the lab smells sweet. Nobody answers.'],
    [function (s) { return n(s, 'cursor') >= 10; }, 'The cursors have started clicking each other.'],
    [function (s) { return n(s, 'cursor') >= 100; }, 'Billy counted the cursors, lost count, and started again.'],
    [function (s) { return n(s, 'tshirt') >= 1; }, 'Lab rules say uniform only. The T-shirts disagree.'],
    [function (s) { return n(s, 'tshirt') >= 50; }, 'A wardrobe now takes up half the fume cupboard.'],
    [function (s) { return n(s, 'ipad') >= 1; }, 'The iPad is “for notes”. It has three rhythm games on it.'],
    [function (s) { return n(s, 'ipad') >= 100; }, 'Daniel spotted 100 iPads charging off one socket.'],
    [function (s) { return n(s, 'minecraft') >= 1; }, 'Someone built a benzene ring out of redstone. It works.'],
    [function (s) { return n(s, 'minecraft') >= 50; }, 'The Minecraft server now has its own chemistry department.'],
    [function (s) { return n(s, 'dirole') >= 1; }, 'Integrals are now written on every surface, including the windows.'],
    [function (s) { return n(s, 'dirole') >= 50; }, 'Someone integrated the lab budget. The answer was negative.'],
    [function (s) { return n(s, 'formula') >= 1; }, 'The Benzene Formula has been framed above the door.'],
    [function (s) { return n(s, 'formula') >= 25; }, 'Kekulé would be proud. Or confused. Probably both.'],
    [function (s) { return n(s, 'hood') >= 1; }, 'The fume hood hums. Billy says it is singing.'],
    [function (s) { return n(s, 'column') >= 1; }, 'The distillation column is taller than the building. Somehow.'],
    [function (s) { return n(s, 'cracking') >= 1; }, 'The cracking plant made a noise nobody wants to talk about.'],
    [function (s) { return n(s, 'refinery') >= 1; }, 'A tanker parked outside the school. The principal has questions.'],
    [function (s) { return n(s, 'refinery') >= 25; }, 'The refinery now exports benzene to three other schools.'],
    [function (s) { return s.cola >= 1; }, 'The vending machine is out of Cola again.'],
    [function (s, d) { return d && d.bps >= 1e6; }, 'Local news: “Strange sweet smell over the school.”'],
    [function (s, d) { return d && d.bps >= 1e12; }, 'Benzene futures crash as one school floods the market.'],
    [function (s, d) { return d && d.bps >= 1e18; }, 'Astronomers detect a faint benzene signal from Earth.'],
    [function (s) { return s.goldenClicks >= 1; }, 'Billy swears the golden one winked at him.'],
    [function (s) { return s.goldenClicks >= 50; }, 'Daniel keeps a jar of golden benzene. It glows at night.'],
    [function (s) { return s.prestigeTotal >= 1; }, 'Daniel has opened a shop. He only takes eyes.'],
    [function (s) { return s.prestigeTotal >= 10; }, 'Nobody remembers how many times the lab has restarted.'],
    [function (s) { return s.ringsTotal >= 1; }, 'A spare ring rolls across the floor. Daniel catches it.'],
    [function (s, d) { return d && d.mol && d.mol.id === 'naphthalene'; }, 'Two rings now. The lab smells like mothballs.'],
    [function (s, d) { return d && d.mol && d.mol.id === 'coronene'; }, 'Seven rings, one flat molecule. The machines go quiet.'],
    [function (s) { return s.ascends >= 1; }, 'The red pandas moved in. They brought bamboo.'],
    [function (s) { return s.panda && s.panda.torch >= 1; }, 'Someone gave the machines a torch. Bad idea.'],
    [function (s) { return s.takeovers >= 1; }, 'The machines have formed a union.'],
    [function (s) { return s.takeovers >= 5; }, 'The machines are quiet. Too quiet.'],
    [function (s) { return s.ordersDone >= 1; }, 'Lab orders are pinned to the fridge with a magnet shaped like a hexagon.'],
    [function (s) { return s.ordersMissed >= 3; }, 'Billy has stopped reading the lab orders.'],
    [function (s) { return s.benchRuns >= 1; }, 'Nitrobenzene smells like almonds. Do not eat it.'],
    [function (s) { return s.resHits >= 100; }, 'Daniel says the double bonds move. Billy says they do not. They are both right.'],
    [function (s) { return s.upg && Object.keys(s.upg).length >= 3; }, 'Billy bought upgrades instead of lunch.'],
    [function (s) { return s.smartBuys >= 10; }, 'The shopping list now writes itself.'],
    [function (s) { return s.paper && s.paper.id; }, 'Exam in progress. Phones away. Benzene out.'],
    [function (s) { return s.crystalsTotal >= 1; }, 'The crystals hum in a perfect hexagonal lattice.'],
    [function () { return true; }, 'Fun fact: Faraday first isolated benzene in 1825 and called it bicarburet of hydrogen.'],
    [function () { return true; }, 'Fun fact: benzene is flat. Every carbon sits in one plane.'],
    [function () { return true; }, 'Fun fact: all six C–C bonds in benzene have the same length, about 140 pm.'],
    [function () { return true; }, 'Fun fact: Hückel’s rule says a flat ring with 4n+2 π electrons is aromatic. Benzene has 6.'],
    [function () { return true; }, 'Fun fact: Kekulé said the ring came to him in a dream of a snake biting its tail.'],
    [function () { return true; }, 'Fun fact: coronene is found in nature as the rare mineral carpathite.'],
    [function () { return true; }, 'Billy wants to know if you can click benzene in your sleep.'],
    [function () { return true; }, 'Reminder: the fire extinguisher is behind the T-shirts.']
  ];
  BZ.newsPick = function (s, d, last) {
    var ok = [];
    for (var i = 0; i < BZ.NEWS.length; i++) { var x = false; try { x = !!BZ.NEWS[i][0](s, d); } catch (e) { x = false; } if (x && i !== last) ok.push(i); }
    if (!ok.length) return -1;
    return ok[Math.floor(Math.random() * ok.length)];
  };
  // names for 10^(3k), k = 2 (million) ... used for the big-number moment
  BZ.NUM_NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion',
    'nonillion', 'decillion', 'undecillion', 'duodecillion', 'tredecillion', 'quattuordecillion', 'quindecillion', 'sexdecillion',
    'septendecillion', 'octodecillion', 'novemdecillion', 'vigintillion'];
})(typeof window !== 'undefined' ? window : globalThis);
