/* Benzene Clicker — the lab notebook. Short pages that unlock as you play.
 * Finishing chapters I–VI gives +1% bps each. Cast: you, Daniel, Billy, the red pandas, the machines. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});
  function size(s) { return s.fusion && s.fusion.slots ? s.fusion.slots.length : 1; }
  function anyAuto(s) { var p = s.papers || {}; return !!(p.p2 || p.p4 || p.p6 || p.p7 || (s.lattice && (s.lattice.autofuse || s.lattice.heated))); }
  function maxItem(s) { var m = 0; for (var k in s.items) m = Math.max(m, s.items[k] || 0); return m; }
  function ownsAll(s) { return BZ.CONFIG.items.every(function (it) { return (s.items[it.id] || 0) > 0; }); }
  function nLattice(s) { var n = 0; for (var k in s.lattice) if (s.lattice[k]) n++; return n; }

  BZ.STORY = [
    { id: 'pro', title: 'Prologue · The bottle', bonus: false, pages: [
      { id: 'pro1', when: function (s) { return s.clicks >= 1; }, title: 'Practical 3, benzene',
        text: 'Found a brown bottle at the back of the lab: C6H6. Six carbons holding hands. I tapped the glass and there were two bottles.\n\nTapped again. Four.\n\nDaniel: "do NOT put that in your bag"\n\nI put it in my bag.' },
      { id: 'pro2', when: function (s) { return s.totalEarned >= 1000; }, title: 'A thousand',
        text: 'A thousand bottles now. They hum a little when I tap them, like the double bonds are swapping places.\n\nThe textbook calls it resonance. I call it free benzene.' },
      { id: 'pro3', when: function (s) { return s.totalEarned >= 1e6; }, title: 'A million',
        text: 'One million. The lab smells sweet, which the safety sheet says is a bad sign.\n\nBilly says this is the start of a business plan. Daniel has started wearing goggles at lunch.' }
    ] },
    { id: 'ch1', title: 'I · The store', bonus: true, pages: [
      { id: 'c1p1', when: function (s) { return (s.items.cursor || 0) >= 1 || s.prestigeTotal > 0; }, title: 'Automation, sort of',
        text: 'Bought a cursor. It clicks for me. Billy: "trust me, auto play plus auto clicker is faster."\n\nHe is right, which is annoying.' },
      { id: 'c1p2', when: function (s) { return s.cola >= 1 || s.prestigeTotal > 0; }, title: 'Cola',
        text: 'Cola gives me a sugar rush and every click feels faster for thirty seconds.\n\nNote for the lab report: do not drink anything in a chemistry lab. (Cola does not count. Probably.)' },
      { id: 'c1p3', when: function (s) { return s.goldenClicks >= 1; }, title: 'Gold',
        text: 'A golden benzene floated across my desk today. I grabbed it before it faded and the whole bench lit up.\n\nDaniel saw it too, so I am not making this up.' },
      { id: 'c1p4', when: function (s) { return s.totalEarned >= 1e9; }, title: 'Supply chain',
        text: 'Cursors, T-shirts, iPads, a Minecraft server, a DI role and a Benzene Formula. All of it makes benzene.\n\nI do not understand the T-shirts. Nobody does. We only have uniform.' }
    ] },
    { id: 'ch2', title: 'II · Daniel\u2019s eyes', bonus: true, pages: [
      { id: 'c2p1', when: function (s) { return s.prestigeTotal >= 1; }, title: 'Reset',
        text: 'Hit 100 trillion and everything went white. When I could see again the store was empty and I was holding five eyes.\n\nDaniel\u2019s eyes. He says they are "on loan".' },
      { id: 'c2p2', when: function (s) { return s.eyesTotal > s.eyes || s.prestigeTotal >= 3; }, title: 'The Daniel store',
        text: 'Daniel sells upgrades for eyes. A keyboard (RGB!!), a school coat, a laptop that heats up when you look at it.\n\nHe takes his payment in eyes and does not explain what he does with them.' },
      { id: 'c2p3', when: function (s) { return (s.benchRuns || 0) >= 1; }, title: 'The bench',
        text: 'Ran a nitration on the side bench. HNO3, H2SO4, sixty seconds, yellow oil.\n\nThe yield was not great. The boost was. Daniel wrote "catalyst?" on the fume cupboard.' },
      { id: 'c2p4', when: function (s) { return s.prestigeTotal >= 10; }, title: 'Torch',
        text: 'Ten resets. Daniel\u2019s eyes keep coming back as benzene rings.\n\n"My eyes finally not benzene after there is light," he said, and asked if anyone sells torches.' }
    ] },
    { id: 'ch3', title: 'III · Rings', bonus: true, pages: [
      { id: 'c3p1', when: function (s) { return size(s) >= 2; }, title: 'Holding hands',
        text: 'Every reset leaves a ring behind. I pushed two of them together and they shared an edge.\n\nNaphthalene. Mothballs. The golden benzene stays longer now, as if it likes the smell.' },
      { id: 'c3p2', when: function (s) { return size(s) >= 3; }, title: 'Bent or straight',
        text: 'Three rings can go in a line (anthracene) or bend (phenanthrene). Same formula, C14H10, different molecule.\n\nBilly says this is "the first real choice in the game". I told him it is chemistry.' },
      { id: 'c3p3', when: function (s) { return (s.fusionTries || 0) >= 1; }, title: 'Not allowed',
        text: 'Tried to put three rings around one corner. The board refused. Thirteen carbons, so one of them would have no partner for a double bond.\n\nA radical. Even the board has standards.' },
      { id: 'c3p4', when: function (s) { return size(s) >= 4; }, title: 'Four rings',
        text: 'Four rings now. The molecule on my desk is bigger than the bottle it came from.\n\nThe counting rule: rings times four, plus two, minus the carbons stuck in the middle. I wrote it on my hand.' }
    ] },
    { id: 'ch4', title: 'IV · Red pandas', bonus: true, pages: [
      { id: 'c4p1', when: function (s) { return s.ascends >= 1; }, title: 'Ascend',
        text: 'Twenty-five resets in one go and the whole lab folded up like a box. Daniel\u2019s eyes went back to Daniel.\n\nIn their place: bamboo.' },
      { id: 'c4p2', when: function (s) { return s.panda.redPanda >= 1; }, title: 'Very kute',
        text: 'A red panda moved into the fume cupboard. It eats bamboo and is very ferocious about it.\n\nEverything makes more benzene when it is watching.' },
      { id: 'c4p3', when: function (s) { return s.panda.snack >= 1 || s.panda.oreo >= 1; }, title: 'Snacks',
        text: 'Bought it a snack. Then a bamboo flavoured Oreo, which should not exist.\n\nThe panda looked at the golden benzene like it was a bigger Oreo.' },
      { id: 'c4p4', when: function (s) { var p = s.papers || {}; for (var k in p) if (p[k]) return true; return false; }, title: 'Mock papers',
        text: 'Daniel found a stack of old exam papers. Each one changes one rule of the lab.\n\n"I hate DSE," he said, and handed me the first one.' }
    ] },
    { id: 'ch5', title: 'V · Self awareness', bonus: true, pages: [
      { id: 'c5p1', when: function (s) { return s.panda.torch >= 1; }, title: 'Light',
        text: 'Got Daniel a torch. He can see again. The machines in the corner can see too, which I did not plan for.' },
      { id: 'c5p2', when: function (s) { return s.takeovers >= 1; }, title: 'Takeover',
        text: 'The machines read my notebook. Then they took my benzene.\n\nI destroyed them fast and got more back than they took. They did not read that page.' },
      { id: 'c5p3', when: function (s) { return anyAuto(s); }, title: 'Robots',
        text: 'Built a robot that buys things for me. Billy: "this is literally what the machines wanted."\n\nThe more robots I switch on, the more often the machines rise up. Noted.' },
      { id: 'c5p4', when: function (s) { return s.takeovers >= 10; }, title: 'Truce',
        text: 'Ten takeovers. I think the machines like the fight now.\n\nI leave them a cola on Fridays.' }
    ] },
    { id: 'ch6', title: 'VI · Coronene', bonus: true, pages: [
      { id: 'c6p1', when: function (s) { return size(s) >= 5; }, title: 'Five',
        text: 'Five rings around the centre. The gaps left on the board are the only places a ring can still go without breaking the double bonds.\n\nThe board was never random.' },
      { id: 'c6p2', when: function (s) { return size(s) >= 6; }, title: 'One gap',
        text: 'Benzo[ghi]perylene. One gap left. Daniel keeps giving me extra eyes and pretending he does not.' },
      { id: 'c6p3', when: function (s) { return size(s) >= 7; }, title: 'Hexagon of hexagons',
        text: 'Seven rings. C24H12. Coronene.\n\nIt is perfectly flat and perfectly symmetric and it glows faintly gold. Billy took a photo. The photo also glows.' },
      { id: 'c6p4', when: function (s) { return s.crystalsTotal >= 1; }, title: 'Crystals',
        text: 'Ascended with coronene on the board and it stayed behind as a crystal. Crystals stack like plates.\n\nThe red panda sleeps on them. Of course it does.' }
    ] },
    { id: 'ch7', title: 'VII · Running out of room', bonus: true, pages: [
      { id: 'c7p1', when: function (s) { return maxItem(s) >= 25; }, title: 'A star',
        text: 'Twenty-five of one thing. Billy drew a star on the shelf in marker and now the shelf makes more benzene.\n\nI asked how. He said "morale."' },
      { id: 'c7p2', when: function (s) { return ownsAll(s); }, title: 'Ten kinds',
        text: 'Fume hood, distillation column, cracking plant, refinery. The lab is not a lab any more. It has a loading bay.\n\nDaniel: "we are fifteen." Billy: "and already in heavy industry."' },
      { id: 'c7p3', when: function (s) { return maxItem(s) >= 200; }, title: 'The corridor',
        text: 'Two hundred. We ran out of benches, then out of room, then out of corridor.\n\nThe cleaner has stopped asking questions. She just mops around the iPads.' }
    ] },
    { id: 'ch8', title: 'VIII · Orders', bonus: true, pages: [
      { id: 'c8p1', when: function (s) { return s.ordersDone >= 1; }, title: 'First order',
        text: 'Billy has started taking orders. He shouts a number, I make it, he says "nice" and hands me a shard of something hexagonal.\n\nI do not know who the customers are.' },
      { id: 'c8p2', when: function (s) { return s.ordersDone >= 3; }, title: 'Shards',
        text: 'Three shards fit together into a whole ring. The edges match exactly, like they were cut from the same molecule.\n\nDaniel says that is impossible. Daniel is wearing goggles to bed now.' },
      { id: 'c8p3', when: function (s) { return s.ordersDone >= 25; }, title: 'Who is buying',
        text: 'Followed Billy after school. The orders come from the machines. They pay in shards and they want benzene by the bucket.\n\nThey are building something.' }
    ] },
    { id: 'ch9', title: 'IX · The machines\u2019 side', bonus: true, pages: [
      { id: 'c9p1', when: function (s) { return s.ascends >= 2; }, title: 'Leftovers',
        text: 'Ascended again and a tenth of everything was still there in the morning. Cursors, shirts, even the refinery, smaller but standing.\n\nSomebody kept them for me.' },
      { id: 'c9p2', when: function (s) { return s.takeovers >= 20; }, title: 'Their board',
        text: 'Opened a machine after smashing it. Inside: a tiny fusion board, seven slots, three rings already placed.\n\nThey are not stealing benzene. They are racing me to coronene.' },
      { id: 'c9p3', when: function (s) { return s.crystalsTotal >= 3; }, title: 'A truce, properly',
        text: 'Third crystal. The machines stopped mid-takeover and just watched it form.\n\nThen they went back to their corner and started stacking crates for me. I think I won. I think they wanted me to.' }
    ] },
    { id: 'ch10', title: 'X · Beyond coronene', bonus: true, pages: [
      { id: 'c10p1', when: function (s) { return !!(s.lattice && s.lattice.circum); }, title: 'More board',
        text: 'Spent ten crystals and the fusion board grew. Twelve new hexagons around the seven I already had.\n\nThe machines leaned in. One of them drew a bigger ring on the whiteboard: C54H18.' },
      { id: 'c10p2', when: function (s) { return size(s) >= 13; }, title: 'Halfway round',
        text: 'Six rings past coronene. Some spots only take two rings at once, or the molecule ends up with a lonely electron and falls apart.\n\nDaniel calls it Kekulé bookkeeping. I call it a puzzle.' },
      { id: 'c10p3', when: function (s) { return size(s) >= 19; }, title: 'Circumcoronene',
        text: 'Nineteen rings. Fifty-four carbons, eighteen hydrogens, one flat sheet.\n\nThe machines are completely silent. They are not watching the molecule. They are watching me.' }
    ] },
    { id: 'ch11', title: 'XI · Spectra', bonus: true, pages: [
      { id: 'c11p1', when: function (s) { return s.nmrSolved >= 1; }, title: 'Lines on a screen',
        text: 'The NMR machine gives one line for each kind of hydrogen. Para-xylene: one line for the ring, one for the methyls. Everything else is symmetry.\n\nBilly says it is just a barcode. He is not wrong.' },
      { id: 'c11p2', when: function (s) { return s.nmrSolved >= 5; }, title: 'Reading isomers',
        text: 'Five spectra right. I can tell ortho from meta from para by counting lines now.\n\nThe machines left a printout on my desk with a question mark on it. Their own sample.' },
      { id: 'c11p3', when: function (s) { return s.nmrSolved >= 15; }, title: 'Their sample',
        text: 'Ran the machines\u2019 sample. One single line. Perfectly symmetric.\n\nIt is a ring so big that every hydrogen looks the same. They are building something.' }
    ] },
    { id: 'ch12', title: 'XII · The choice', bonus: false, pages: [
      { id: 'c12p1', when: function (s) { return s.ascends >= 1 && (size(s) >= 19 || s.nmrSolved >= 10); }, title: 'The request',
        text: 'The machines asked me, in crates spelling out letters on the floor, for one thing: help us build a sheet that never ends.\n\nDaniel says shut them down while we still can. Billy says it is a business opportunity.\n\nI have to decide.' },
      { id: 'c12p2', when: function (s) { return s.choice === 'help'; }, title: 'Graphene, together',
        text: 'I said yes. We worked through the night, ring after ring, and by morning the bench was covered in a grey sheet one atom thick.\n\nThe machines stopped stealing. They just make benzene now, and leave the best bottles on my desk.' },
      { id: 'c12p3', when: function (s) { return s.choice === 'shut'; }, title: 'Lights out',
        text: 'I pulled the plug. The hum stopped, the crates stopped moving, and the lab was quiet for the first time since Practical 3.\n\nIn the morning there was one small benzene ring on my desk that I did not put there.' }
    ] },
    // [v5 batch 3] the third ring and the graphene sheet (no chapter bonus)
    { id: 'ch13', title: 'XIII · The third ring', bonus: false, pages: [
      { id: 'c13p1', when: function (s) { return !!(s.lattice && s.lattice.circum2); }, title: 'Eighteen more',
        text: 'Twelve crystals for another ring of hexagons. Eighteen of them this time, all the way round circumcoronene.\n\nThe machines brought a bigger whiteboard. C96H24.' },
      { id: 'c13p2', when: function (s) { return size(s) >= 28; }, title: 'Edges',
        text: 'The middle of the flake hardly changes any more. All the action is at the edge, where the hydrogens are.\n\nNine new rings and the hydrogen count only went up a little. The carbon count keeps climbing.' },
      { id: 'c13p3', when: function (s) { return size(s) >= 37; }, title: 'Circumcircumcoronene',
        text: 'Thirty-seven rings. Ninety-six carbons, twenty-four hydrogens.\n\nBenzene was one hydrogen per carbon. Coronene was one per two. This is one per four. Daniel wrote it on the board as H/C = 1/n and underlined the n.' }
    ] },
    { id: 'ch14', title: 'XIV · The sheet', bonus: false, pages: [
      { id: 'c14p1', when: function (s) { return s.tiles >= 1; }, title: 'First tile',
        text: 'Laid the flake down on the bench like a floor tile. It fits the grid exactly: the hexagons on its edge line up with the hexagons of the next spot over.\n\nThe machines immediately started on another one.' },
      { id: 'c14p2', when: function (s) { return s.tiles >= 2; }, title: 'Joined',
        text: 'Two tiles, edge to edge. Where they meet, the hydrogens on both sides drop off and the carbons bond to each other instead.\n\nOne sheet now, not two flakes. The H/C ratio went down again.' },
      { id: 'c14p3', when: function (s) { return (s.bulkPrestiges || 0) >= 1; }, title: 'All at once',
        text: 'The run went past three goals before I even looked up, so I took all three in one go.\n\nBilly says this is what being rich feels like. Daniel says it is what being careless feels like. Both of them are counting the eyes.' }
    ] },
    { id: 'ch15', title: 'XV · Graphene', bonus: false, pages: [
      { id: 'c15p1', when: function (s) { return s.tiles >= 3; }, title: 'Sticky tape',
        text: 'Read that the first real graphene was peeled off a lump of graphite with sticky tape, in 2004. Peel, fold, peel again, until one layer is left.\n\nWe did it the long way: one ring at a time.' },
      { id: 'c15p2', when: function (s) { return s.tiles >= 5; }, title: 'Almost no hydrogen',
        text: 'Five tiles. The hydrogens are only on the outside edge now, and the edge grows much slower than the area.\n\nKeep going and the ratio goes to zero. Pure carbon, one atom thick.' },
      { id: 'c15p3', when: function (s) { return s.tiles >= 7; }, title: 'A sheet that never ends',
        text: 'Seven tiles, a big hexagon of hexagons. The machines turned off their lights one by one and sat around it.\n\nThey asked for a sheet that never ends. This one ends. But it is a lot closer than one benzene ring.' }
    ] },
    // [v5 batch 2] side notes from the bench (no chapter bonus)
    { id: 'bench5', title: 'Bench notes', bonus: false, pages: [
      { id: 'b5p1', when: function (s) { return !!s.calorim; }, title: '152',
        text: 'Hydrogenated cyclohexene in the calorimeter: about 120 kJ/mol out. Three double bonds should give 360.\n\nBenzene gave 208.\n\nThe missing 152 is the ring refusing to be three ordinary double bonds. Kekulé drew two structures; the molecule is neither, it is both at once, and it is calmer for it.' },
      { id: 'b5p2', when: function (s) { return (s.azaPlaced || 0) > 0; }, title: 'One N',
        text: 'Swapped one CH for a nitrogen. Still flat, still six π electrons, still aromatic. The N\'s lone pair points out of the ring instead of into it.\n\nDaniel smelled it and left the room. Pyridine does that.' },
      { id: 'b5p3', when: function (s) { return (s.dyesMade || 0) > 0; }, title: 'Ice bath',
        text: 'Aniline, sodium nitrite and acid, in an ice bath. The diazonium salt has to stay below 5 °C or it falls apart into nitrogen gas.\n\nPoured in the partner and the beaker went orange in a second. Billy wants to sell T-shirts in it.' }
    ] },
    { id: 'epi', title: 'Epilogue · Graphene', bonus: false, pages: [
      { id: 'e1', when: function (s) { return nLattice(s) >= 3; }, title: 'Lattice',
        text: 'Crystals grow into a lattice if you let them. Each node remembers something from the last ascension.' },
      { id: 'e2', when: function (s) { return s.crystalsTotal >= 10; }, title: 'The page',
        text: 'Looked at this notebook under the microscope. The pencil lines are graphite: sheets of hexagons, one atom thick.\n\nI have been writing in benzene the whole time.\n\nTo be continued.' }
    ] }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
