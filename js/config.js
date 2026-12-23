/* Benzene Clicker — game configuration.
 * Every number the design doc leaves open lives here so it is easy to tune.
 * Values marked [DOC] come straight from the design doc; [CHOSEN] values were
 * picked to fill gaps in the doc and are listed in README.md. */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});

  BZ.CONFIG = {
    saveKey: 'benzene-clicker-save-v1',
    autosaveSeconds: 10,          // [CHOSEN]
    offlineCapHours: 24,          // [CHOSEN] offline earnings cap
    offlineEfficiency: 1.0,       // [CHOSEN] share of bps earned while away
    tickRate: 20,                 // logic ticks per second

    baseBpc: 1,                   // [CHOSEN] benzene per click before bonuses
    costGrowth: 1.12,             // [CHOSEN] each copy costs 12% more
    milestoneEvery: 10,           // [CHOSEN] every 10 copies of an item...
    milestoneMult: 1.6,           // [v3.2] ...multiply that item by 1.6 (was x2: production grew so fast that a 1.6x higher goal took almost no extra time)
    // [v3] scene steps: owning this many copies of one building doubles it again (a star in its scene)
    stars: [25, 50, 100, 150, 200], starMult: 1.2,   // x2 per star made runs 4x faster in the bot; 1.2 keeps the pace
    ascendKeep: 0.1,              // [v3] ascend keeps floor(10%) of every building
    orders: {                     // [v3] lab orders
      firstAt: 120, every: 180, jitter: 60, life: 45, makeSec: 60, buyN: 10, hits: 40,
      hitsExtra: 15, firstExtra: 45,   // [v3.4] hits orders get 60 s; the very first order gets +45 s more
      rushMult: 3, rushSec: 30, shardsPerRing: 3
    },
    themes: [                     // [v3] scene themes, unlocked by finished achievement branches
      { id: 'lab', name: 'Night lab', branches: 0 }, { id: 'wood', name: 'Wood bench', branches: 1 },
      { id: 'steel', name: 'Steel lab', branches: 2 }, { id: 'glass', name: 'Glassware', branches: 3 }
    ],

    /* ---------- Normal store (temporary, reset on prestige) [DOC] ---------- */
    items: [
      { id: 'cursor',  name: 'Cursor',          icon: '🖱️', bps: 1,      cost: 15,      quote: 'Trust me, auto play plus auto clicker is faster' },
      { id: 'tshirt',  name: 'T-shirt',         icon: '👕', bps: 15,     cost: 240,     quote: 'T-shirt? Never heard of it, we only have uniform' },
      { id: 'ipad',    name: 'iPad',            icon: '📱', bps: 125,    cost: 2125,    quote: 'Billy claims that it is too annoying to put all the detail in here' },
      { id: 'minecraft', name: 'Minecraft',     icon: '⛏️', bps: 4269,   cost: 72573,   quote: 'Anyway you know what that is' },
      { id: 'dirole',  name: 'DI role',         icon: '∫',  bps: 22222,  cost: 422218,  quote: 'Seem liked someones had bed grammer as my. — Unknown guy' },
      { id: 'formula', name: 'Benzene Formula', icon: '⌬',  bps: 117808, cost: 2945200, quote: 'Coding for too long → Death' },
      // [v3] four later buildings. Names are placeholders for SKY to rename.
      { id: 'hood',     name: 'Fume Hood',          bps: 1.2e6, cost: 4e7,   quote: 'If you can smell it, the hood is not on' },
      { id: 'column',   name: 'Distillation Column', bps: 1.3e7, cost: 6e8,   quote: 'Boiling point is just a suggestion' },
      { id: 'cracking', name: 'Cracking Plant',     bps: 1.5e8, cost: 1e10,  quote: 'Big molecules in, small molecules out, benzene somehow' },
      { id: 'refinery', name: 'Aromatics Refinery', bps: 2e9,   cost: 6e10,  // [v4] was 2e11: new players met it only in run 2
         quote: 'Billy calls it a business plan. Daniel calls it a fire risk' }
    ],
    // [v4] building upgrades: one-time buys in the normal store, reset on prestige.
    // Tier t unlocks at need[t] copies, costs (item base cost) x costMult[t], and multiplies that building by mult.
    upgrades: {
      need: [1, 5, 25, 50, 100], costMult: [25, 250, 5000, 1e5, 2e6], mult: 1.25,   // x1.5 made the bot's ascension 3x faster
      names: {
        cursor:   ['Ergonomic mouse', 'Gaming mouse', 'Macro keys', 'Auto clicker', 'Hand of Kekulé'],
        tshirt:   ['Cotton blend', 'Lab logo print', 'Uniform loophole', 'Bulk order', 'Limited drop'],
        ipad:     ['Stylus', 'Split view', 'Screen protector', 'Smart keyboard', 'Notes app sync'],
        minecraft:['Diamond pickaxe', 'Redstone clock', 'Hopper chain', 'Villager trading', 'Beacon'],
        dirole:   ['Integration by parts', 'Substitution', 'Partial fractions', 'Reduction formula', 'Contour integral'],
        formula:  ['Kekulé structure', 'Resonance arrows', 'Bond lengths', 'Hückel theory', 'Clar sextet'],
        hood:     ['Sash alarm', 'Airflow gauge', 'Baffle tuning', 'Scrubber', 'Night shift'],
        column:   ['Glass beads', 'Vigreux column', 'Reflux ratio', 'Vacuum pump', 'Fractional cut'],
        cracking: ['Steam feed', 'Faster furnace', 'Better quench', 'Catalyst bed', 'Reformer loop'],
        refinery: ['Second tank', 'Night tanker', 'Sulfolane unit', 'BTX splitter', 'Export dock']
      }
    },
    // [v4] each prestige this ascension: +2% bps until you ascend
    prestigeAscBps: 0.02,
    smartBuyMax: 500,              // [v4] most purchases one Smart buy makes
    // [v4] rare golden benzene: rolls at or above 0.8 (above both normal effects)
    goldenRare: { sextetAt: 0.80, flipAt: 0.90, stormAt: 0.95, sextetSec: 15, sextetPer: 0.1, stormRings: 20, stormSec: 8, stormBpsSec: 3 },
    // [v4] extra lab order kinds
    ordersExtraChance: 0.35, noBuySec: 40,
    /* ================= v4 Batch 2 ================= */
    resonanceMult: 1.1,   // a click right on a double bond
    clarBps: 0.08,                 // +8% bps per Clar sextet of your current molecule beyond the first (benzene has 1)
    // pair bonuses: every 10 copies of `from` add +1% to `to`
    synergies: [
      { from: 'ipad', to: 'cursor', why: 'iPads need styluses' }, { from: 'cursor', to: 'tshirt', why: 'clicking is sweaty work' },
      { from: 'minecraft', to: 'ipad', why: 'Minecraft runs on iPads' }, { from: 'dirole', to: 'minecraft', why: 'redstone is maths' },
      { from: 'formula', to: 'dirole', why: 'chemistry needs maths' }, { from: 'hood', to: 'formula', why: 'formulas need a safe place' },
      { from: 'column', to: 'hood', why: 'columns vent into hoods' }, { from: 'cracking', to: 'column', why: 'cracked feed needs separating' },
      { from: 'refinery', to: 'cracking', why: 'the refinery feeds the crackers' }
    ],
    synergyPer10: 0.01,
    // more one-time snacks next to Cola: a click refreshes each timed one you own (sec 0 = always on)
    snacks: [
      { id: 'tea', name: 'Lemon tea', cost: 1e6, effect: 'bps', value: 0.03, sec: 30, quote: 'Sweet enough to taste in the fume hood' },
      { id: 'noodle', name: 'Instant noodles', cost: 1e9, effect: 'bpc', value: 0.25, sec: 0, quote: 'Three minutes, one beaker of hot water' },
      { id: 'bun', name: 'Pineapple bun', cost: 1e12, effect: 'gold', value: 0.10, sec: 30, quote: 'No pineapple inside, as usual' }
    ],
    // Hückel bench: build one ring, CnHn with charge q, so it has n - q π electrons
    huckel: { sizes: [3, 4, 5, 6, 7, 8, 10, 14, 18], charges: [-2, -1, 0, 1, 2], foundBps: 0.01, antiSec: 60, antiCut: 0.2, cooldown: 15 },
    // directing groups: second substitution on a product you already have
    disub: { bases: ['toluene', 'nitro', 'chloro', 'sulfonic'], reagents: ['nitration', 'chlorination'],
      dir: { toluene: 'op', chloro: 'op', nitro: 'm', sulfonic: 'm' }, major: 0.30, minor: 0.05 },
    // long syntheses: real time, one at a time, permanent reward
    synth: [
      { id: 'aspirin', name: 'Aspirin', hours: 1, reward: '+5% benzene per click', from: 'phenol, from benzene by the cumene process' },
      { id: 'ferrocene', name: 'Ferrocene', hours: 2, reward: '+3% bps', from: 'two cyclopentadienyl rings around an iron atom' },
      { id: 'nylon', name: 'Nylon-6,6', hours: 4, reward: 'Golden benzene 5% more often', from: 'adipic acid, from cyclohexane, from benzene' },
      { id: 'kevlar', name: 'Kevlar', hours: 6, reward: 'Takeovers steal 10% less', from: 'terephthalic acid, from p-xylene' },
      { id: 'graphene', name: 'Graphene', hours: 8, reward: '+5% bps', from: 'endless fused benzene rings, one atom thick' }
    ],
    synthCostShare: 0.1, synthUnlockPrestiges: 3,
    // chemist cards: +1% bps each
    cards: [
      { id: 'faraday', name: 'Michael Faraday', year: 1825, fact: 'Isolated benzene from the oily residue of illuminating gas and called it bicarburet of hydrogen.', how: 'Make 1 M benzene in total' },
      { id: 'mitscherlich', name: 'Eilhard Mitscherlich', year: 1834, fact: 'Made benzene by heating benzoic acid with lime and named it Benzin.', how: 'Prestige once' },
      { id: 'kekule', name: 'August Kekulé', year: 1865, fact: 'Proposed that benzene is a ring of six carbons with alternating single and double bonds.', how: 'Own a Benzene Formula' },
      { id: 'lonsdale', name: 'Kathleen Lonsdale', year: 1929, fact: 'Her X-ray study of hexamethylbenzene showed the benzene ring is flat.', how: 'Fuse your first ring' },
      { id: 'pauling', name: 'Linus Pauling', year: 1931, fact: 'Described benzene as a resonance hybrid of its two Kekulé structures.', how: 'Land 100 resonance hits' },
      { id: 'huckel', name: 'Erich Hückel', year: 1931, fact: 'Showed that flat rings with 4n+2 π electrons are especially stable.', how: 'Find an aromatic ring on the Hückel bench' },
      { id: 'clar', name: 'Erich Clar', year: 1972, fact: 'Explained fused rings with aromatic sextets in his book The Aromatic Sextet.', how: 'Hold a molecule with 3 Clar sextets' }
    ],
    cardBps: 0.01,
    // resonance streak: resonance hits on a 0.5 s beat
    streak: { beat: 0.5, window: 0.15, per: 0.05, max: 20 },
    sparkCut: 0.1, sparkMax: 4,


    /* ================= v5 Batch 2 ================= */
    // Reagent plants: kept forever. Level L makes one unit every plantSec / L seconds (x1.5 with the High pressure node),
    // up to a stock of 4 + 2L. Level 1 is free; level L -> L + 1 costs 2% of your current prestige goal x 4^(L - 1).
    // The Ostwald plant needs one NH3 for each HNO3 it makes. All equations balance (chem_check.py).
    plants: [
      { id: 'nh3', name: 'Ammonia plant', process: 'Haber process', eq: 'N₂ + 3 H₂ → 2 NH₃', unit: 'NH₃', uses: '' },
      { id: 'hno3', name: 'Nitric acid plant', process: 'Ostwald process', eq: 'NH₃ + 2 O₂ → HNO₃ + H₂O (net)', unit: 'HNO₃', uses: 'nh3' },
      { id: 'so3', name: 'Contact plant', process: 'contact process', eq: '2 SO₂ + O₂ → 2 SO₃', unit: 'SO₃', uses: '' },
      { id: 'cl2', name: 'Chlor-alkali cell', process: 'electrolysis of brine', eq: '2 NaCl + 2 H₂O → Cl₂ + H₂ + 2 NaOH', unit: 'Cl₂', uses: '' }
    ],
    plantSec: 240, plantStockBase: 4, plantStockPer: 2, plantStart: 2, plantCost: 0.02, plantGrowth: 4, plantMax: 10, pressureMult: 1.5,
    // one unit of reagent per step. Friedel–Crafts: CH3Cl with AlCl3 (2 Al + 3 Cl2 -> 2 AlCl3); reduction: Sn with HCl (H2 + Cl2 -> 2 HCl)
    rxReagent: { nitration: 'hno3', fc: 'cl2', chlorination: 'cl2', sulfonation: 'so3', reduction: 'cl2', diazo: 'hno3', aza: 'nh3' },
    // N rings: an N may replace any CH on your molecule (never a fusion carbon, which would need a + charge).
    // Each N costs one NH3 and gives +8% bps until ascend (+12% with Nitrogen doping). Names come from aza_table.py (RDKit).
    aza: { per: 0.08, doped: 0.12, max: 2, names: {"benzene":{"0,-3000":"pyridine","2598,-1500":"pyridine","2598,1500":"pyridine","0,3000":"pyridine","-2598,1500":"pyridine","-2598,-1500":"pyridine","0,-3000;2598,-1500":"pyridazine","0,-3000;2598,1500":"pyrimidine","0,-3000;0,3000":"pyrazine","-2598,1500;0,-3000":"pyrimidine","-2598,-1500;0,-3000":"pyridazine","2598,-1500;2598,1500":"pyridazine","0,3000;2598,-1500":"pyrimidine","-2598,1500;2598,-1500":"pyrazine","-2598,-1500;2598,-1500":"pyrimidine","0,3000;2598,1500":"pyridazine","-2598,1500;2598,1500":"pyrimidine","-2598,-1500;2598,1500":"pyrazine","-2598,1500;0,3000":"pyridazine","-2598,-1500;0,3000":"pyrimidine","-2598,-1500;-2598,1500":"pyridazine"},"naphthalene":{"0,-3000":"quinoline","0,3000":"quinoline","-2598,1500":"isoquinoline","-2598,-1500":"isoquinoline","5196,-3000":"quinoline","7794,-1500":"isoquinoline","7794,1500":"isoquinoline","5196,3000":"quinoline","0,-3000;0,3000":"quinoxaline","-2598,1500;0,-3000":"quinazoline","-2598,-1500;0,-3000":"cinnoline","-2598,1500;0,3000":"cinnoline","-2598,-1500;0,3000":"quinazoline","-2598,-1500;-2598,1500":"phthalazine","5196,-3000;7794,-1500":"cinnoline","5196,-3000;7794,1500":"quinazoline","5196,-3000;5196,3000":"quinoxaline","7794,-1500;7794,1500":"phthalazine","5196,3000;7794,-1500":"quinazoline","5196,3000;7794,1500":"cinnoline"},"anthracene":{"0,-3000":"acridine","0,3000":"acridine","0,-3000;0,3000":"phenazine"},"phenanthrene":{"0,3000":"phenanthridine","-2598,1500":"phenanthridine","0,-6000;5196,-3000":"1,10-phenanthroline"},"pyrene":{},"triphenylene":{},"perylene":{},"bep":{},"bghip":{},"coronene":{}} },
    // hetero rings for the Hückel bench (formulas and aromaticity checked by chem_check.py)
    hetero: [
      { id: 'pyridine', n: 6, q: 0, x: 'N', name: 'pyridine', f: 'C₅H₅N', kind: 'aromatic', why: 'The N takes the place of a CH and gives one electron to the ring, like the carbon did; its lone pair points outward. 6 π electrons: aromatic.' },
      { id: 'pyrrole', n: 5, q: 0, x: 'NH', name: 'pyrrole', f: 'C₄H₅N', kind: 'aromatic', why: 'The NH gives its lone pair to the ring: 4 + 2 = 6 π electrons. Aromatic, which is also why pyrrole is hardly basic.' },
      { id: 'furan', n: 5, q: 0, x: 'O', name: 'furan', f: 'C₄H₄O', kind: 'aromatic', why: 'One of the oxygen\'s two lone pairs joins the ring: 4 + 2 = 6 π electrons. Aromatic.' },
      { id: 'thiophene', n: 5, q: 0, x: 'S', name: 'thiophene', f: 'C₄H₄S', kind: 'aromatic', why: 'One lone pair on sulfur joins the ring: 4 + 2 = 6 π electrons. Aromatic, and very like benzene in how it reacts.' },
      { id: 'pyrylium', n: 6, q: 1, x: 'O', name: 'pyrylium cation', f: 'C₅H₅O⁺', kind: 'aromatic', why: 'O⁺ takes the place of a CH and gives one electron, like the N in pyridine: 6 π electrons. Aromatic.' },
      { id: 'pyran', n: 6, q: 0, x: 'O', name: '2H-pyran', f: 'C₅H₆O', kind: 'non', why: 'A neutral six-ring with O needs one CH₂ carbon, and that carbon breaks the loop of p orbitals. Not fully conjugated, so not aromatic.' }
    ],
    heteroAtoms: ['C', 'N', 'NH', 'O', 'S'],
    // azo dyes: diazotise aniline (NaNO2 + HCl, 0 to 5 °C), then couple the diazonium salt before it warms up and falls apart
    dyes: [
      { id: 'hab', partner: 'phenol', name: '4-hydroxyazobenzene', f: 'C₁₂H₁₀N₂O', color: '#f2a33a', colour: 'orange' },
      { id: 'butter', partner: 'N,N-dimethylaniline', name: 'Butter yellow', f: 'C₁₄H₁₅N₃', color: '#f2d43a', colour: 'yellow' },
      { id: 'sudan', partner: '2-naphthol', name: 'Sudan I', f: 'C₁₆H₁₂N₂O', color: '#e5562a', colour: 'orange-red' }
    ],
    diazoSec: 60, dyeBps: 0.02, dyeBuff: 0.10, dyeBuffSec: 300,
    // resonance energy from hydrogenation (textbook kJ/mol): cyclohexene -120, benzene -208
    calor: { alkene: 120, benzene: 208, bps: 0.01 },
    // Lattice tier 2 opens once you own 5 first-row nodes; Annealing can be bought again and again
    latticeTier2At: 5, annealBps: 0.05, seedRings: 3,
    // [v5 batch 3] circumcircumcoronene and the graphene sheet (third reset layer)
    circum2: { crystals: 3 },
    // [v5 batch 3] seasonal skins: lunar festival days (checked with lunardate in tests/chem_check.py), then whole months
    seasons: [
      { id: 'lny', name: 'Lunar New Year', days: ['2027-02-06', '2028-01-26', '2029-02-13'], before: 2, after: 14 },
      { id: 'moon', name: 'Mid-Autumn', days: ['2027-09-15', '2028-10-03', '2029-09-22'], before: 3, after: 3 },
      { id: 'kekule', name: 'Kekulé\'s dream (December)', month: 12 },
      { id: 'dse', name: 'DSE season (April)', month: 4 }
    ],
    tile: { need: 37, mult: 2, crystals: 3, minAsc: 5, goalBack: 2,
      // where each tile goes (in tile steps); chosen so every sheet along the way has a Kekulé structure (an even, closed-shell sheet), checked in tests/chem_check.py
      order: [[0,0],[1,0],[-1,1],[0,1],[0,-1],[-1,0],[1,-1],[2,0],[1,1],[-2,2],[-1,2],[0,2],[-2,1],[0,-2],[-1,-1],[-2,0],[1,-2],[2,-1],[2,-2],[3,0],[2,1],[1,2],[-3,3],[-2,3],[-1,3],[0,3],[-3,2],[-3,1],[0,-3],[-1,-2],[-2,-1],[-3,0],[1,-3],[2,-3],[3,-1],[3,-2],[3,-3]] },   // needs 5 ascensions since the last tile; resets the Lattice, crystals and pandas; bps x2 per tile; goals keep their level minus 2 ascensions
    /* ================= v4 Batch 3 ================= */
    // circumcoronene: outer ring of the board, 1 ring per hexagon; past coronene the bonus grows linearly: 16 x (C / 24)
    circum: { ringCost: 1, crystals: 2 },
    // ascension modifiers: pick one when you ascend; it holds for the whole next ascension and pays extra bamboo at its end
    mods: [
      { id: 'inflation', name: 'Inflation', rule: 'Each building copy costs 14% more instead of 12%.', bamboo: 2 },
      { id: 'quiet', name: 'Quiet lab', rule: 'Clicks give a quarter as much.', bamboo: 1 },
      { id: 'closed', name: 'Closed book', rule: 'Daniel\'s building boosts (the ×(1+k²) tiers) are half as strong.', bamboo: 3 },
      { id: 'practical', name: 'Practical', rule: 'No golden benzene.', bamboo: 1 },
      { id: 'machines', name: 'Machines everywhere', rule: 'A takeover every 5 minutes, torch or not.', bamboo: 2 },
      { id: 'thin', name: 'Thin ring', rule: 'The fusion bonus is C/6 instead of (C/6)².', bamboo: 3 }
    ],
    modGrowth: 1.14, modClicks: 0.25, modDaniel: 0.5, modTakeoverSec: 300,
    // ¹H NMR puzzles: one line per kind of H, with how many H it stands for
    nmr: { cooldown: 300, wrongCooldown: 120, families: [
      { id: 'xylene', name: 'a xylene (dimethylbenzene)', group: 'CH₃', isomers: [
        { name: '1,2-dimethylbenzene (o-xylene)', ar: [2, 2], me: [6] }, { name: '1,3-dimethylbenzene (m-xylene)', ar: [1, 2, 1], me: [6] }, { name: '1,4-dimethylbenzene (p-xylene)', ar: [4], me: [6] }] },
      { id: 'dcb', name: 'a dichlorobenzene', group: 'Cl', isomers: [
        { name: '1,2-dichlorobenzene', ar: [2, 2], me: [] }, { name: '1,3-dichlorobenzene', ar: [1, 2, 1], me: [] }, { name: '1,4-dichlorobenzene', ar: [4], me: [] }] },
      { id: 'tmb', name: 'a trimethylbenzene', group: 'CH₃', isomers: [
        { name: '1,2,3-trimethylbenzene', ar: [2, 1], me: [6, 3] }, { name: '1,2,4-trimethylbenzene', ar: [1, 1, 1], me: [3, 3, 3] }, { name: '1,3,5-trimethylbenzene (mesitylene)', ar: [3], me: [9] }] }
    ] },
    heat: { sec: 6, lo: 0.55, hi: 0.75, catalystWiden: 0.02 },    // machine sabotage: each spark cuts the steal by 10 points, up to 4
    cola: {
      id: 'cola', name: 'Cola', icon: '🥤', cost: 6767,     // [DOC] one-time purchase [CHOSEN]
      buffBps: 0.01, buffSeconds: 30,                         // [DOC] Sugar Rush
      quote: 'YUM'
    },

    /* ---------- Daniel store (false perm, bought with eyes, reset on ascend) ---------- */
    daniel: [
      { id: 'keyboard', name: 'Keyboard',           icon: '⌨️', cost: 1, max: 100, boosts: 'cursor',
        desc: 'Cursor output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26. Cursor Buffer: every 10 Cursors add 0.5% of bps to each click.', quote: 'RGB!!' },
      { id: 'coat',     name: 'School Coat',        icon: '🧥', cost: 1, max: 100, boosts: 'tshirt',
        desc: 'T-shirt output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26. Ugly T-Shirt challenge: each T-shirt cuts the most expensive item\'s price by 0.1% (max 5%).', quote: 'Coldsy days' },
      { id: 'laptop',   name: 'Laptop',             icon: '💻', cost: 1, max: 100, boosts: 'ipad',
        desc: 'iPad output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26. CPU heating: each iPad adds +0.06% bps.', quote: 'A straightforward upgrade for ipad unless you are playing rhythm games' },
      { id: 'dsrole',   name: 'DS role',            icon: '📐', cost: 1, max: 100, boosts: 'dirole',
        desc: 'DI role output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'Haunt you every day until you do maths' },
      { id: 'miner4d',  name: '4D Miner',           icon: '🧊', cost: 1, max: 100, boosts: 'minecraft',
        desc: 'Minecraft output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'Dizzyland' },
      { id: 'machine',  name: 'Benzene Machine', icon: '⚙️', cost: 5, max: 40,
        desc: '+0.1 golden benzene per minute per tier.', quote: 'Is macro/micro time' },
      { id: 'mock',     name: 'Mock Paper',         icon: '📝', cost: 5, max: 13,
        desc: '−5% normal store prices per tier.', quote: 'I hate DSE' },
      { id: 'robot',    name: 'Robot',              icon: '🤖', cost: 1, max: 100,
        desc: '+5% bps per tier.', quote: 'WRO letssssss goooooo' },
      { id: 'chemlab',  name: 'Chem Lab',           icon: '⚗️', cost: 2, max: 100, boosts: 'formula',
        desc: 'Benzene Formula output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'Breaking Benzene' },
      // [v3.2] boosters for the four v3 buildings
      { id: 'goggles',   name: 'Safety Goggles',   cost: 2, max: 100, boosts: 'hood',
        desc: 'Fume Hood output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'He wears them to bed now' },
      { id: 'condenser', name: 'Reflux Condenser', cost: 3, max: 100, boosts: 'column',
        desc: 'Distillation Column output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'What goes up must come down' },
      { id: 'zeolite',   name: 'Zeolite',          cost: 3, max: 100, boosts: 'cracking',
        desc: 'Cracking Plant output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'A rock with holes, apparently worth millions' },
      { id: 'pipeline',  name: 'Pipeline',         cost: 4, max: 100, boosts: 'refinery',
        desc: 'Aromatics Refinery output ×(1+k²) at tier k: ×2, ×5, ×10, ×17, ×26.', quote: 'Billy wants it to run past the canteen' },
      { id: 'eyepp',    name: 'Eye++',              icon: '👁️', cost: 50, max: 100,
        desc: '+1 extra eye per prestige per tier.', quote: 'Eye = Eye + 1' },
      { id: 'catalyst', name: 'Catalyst',           icon: '⚗', cost: 10, max: 5,
        desc: 'Reaction bench: the lowest possible yield rises by 7 points per tier (60% → 95% at tier 5), and the heating target zone widens.', quote: 'Just add more AlCl3' }
    ],
    // [v3.2] Tier k costs k times the listed price (tier 1 = price, tier 2 = 2× price, ...).
    // [DOC] "2x … effect". [CHOSEN] reading: tier k multiplies the item by 1 + k² (tier 1 = ×2,
    // tier 2 = ×5, tier 5 = ×26). A literal ×2 per tier (mode 'exp') made every prestige
    // after the third instant in simulation; ×(k+1) ('add') made 25 prestiges take a day.
    danielTierMode: 'pow', danielTierMult: 2, danielTierPow: 2,
    cursorBufferPer10: 0.005,      // [DOC]
    tshirtCut: 0.001, tshirtCutCap: 0.05, // [DOC]
    cpuHeatPerIpad: 0.0006,        // [DOC]
    machineGoldPerMin: 0.1,        // [DOC]
    mockCut: 0.05,                 // [DOC]
    robotBps: 0.05,                // [DOC]

    /* ---------- Prestige / ascend [DOC] ---------- */
    prestigeBase: 4e14,            // [v4] 400 T (was 10 T in v3.2): upgrades make runs faster, this keeps the bot's first run ~36 min and ascension ~115 min
    prestigeGrowth: 2.2,           // [v4 batch 2] was 1.8: the chemistry bonuses made an engaged bot ascend in 67 min; 2.2 gives ~97 min (plain bot ~136)
    ascendReqMult: 6,              // [v3.2] each ascension makes every prestige goal 6x higher
    ascendReqSoftAt: 6, ascendReqLate: 3,   // [v5] after ascension 6 each further ascension is only x3: the bot's ascensions 9-12 went from 4-7 h to ~2 h
    ringBank: { per: 0.01, cap: 50 },       // [v5] spare rings on a full board: +1% bps each until ascend, at most +50%
    eyesPerPrestige: 5,
    ascendPrestiges: 25,
    bambooPerAscend: 4,
    bambooBonusEvery: 5,           // +1 bamboo per 5 prestiges above 25...
    bambooBonusCap: 65,            // ...counting prestiges up to 65

    /* ---------- Red panda store (true perm, bamboo) ---------- */
    panda: {
      // Red Panda #1 costs 2, #2–#4 unlock upgrades 1–3 for 4/4/16 [DOC "4416"], later ones 2 each.
      pandaCosts: [2, 4, 4, 16], pandaCostAfter: 2,
      luckBenzene: 1e6,            // Beginner's Luck [DOC]
      ferocityBpc: 0.5, ferocityBps: 2.0,     // Panda's ferocity [DOC]
      extraPandaBase: 0.5,         // +50% base effects per panda after #4 [DOC]
      up1PerBamboo: 0.05,          // [DOC]
      up2FlatBps: 6e5,             // [DOC] per snack
      up3BpsPerSnack: 8.0,         // [DOC] +800%
      snackCost: 1, snackBase: 0.15, snackBpc: 0.25, snackBps: 1.0,   // [DOC]
      oreoCost: 2, oreoBps: 0.5, oreoTakeover: 0.10,                   // [DOC]
      torchCost: 3, torchBpsMult: 1.25,       // [CHOSEN] Torch effect & cost
      heatedCost: 4,                          // [DOC]
      passiveBps: 0.05, passiveBpc: 0.01      // per bamboo currently owned [DOC]
    },

    /* ---------- Machinery takeover ---------- */
    takeover: {
      threshold: 8e14,             // [v4] 2x the first prestige requirement
      instantSteal: 0.10,          // [CHOSEN] machines grab 10% of your benzene at once
      bpsSteal: 0.5,               // [CHOSEN] then divert 50% of bps until destroyed
      returnFast: 1.25, fastSec: 15,   // [DOC %] / [CHOSEN timing]
      returnMid: 1.20, midSec: 45,
      returnSlow: 1.05,
      cooldownSec: 600             // [CHOSEN] at most once per 10 min
    },

    /* ---------- Golden benzene ---------- */
    golden: {
      basePerMin: 0.4,             // [CHOSEN] ~1 every 2.5 min before machines
      lifeSec: 13,                 // [CHOSEN] seconds it stays on screen
      clickBpsShare: 0.5, clickSec: 10,       // effect 1 [DOC]
      oreoClickBpsShare: 10.0, oreoClickSec: 5, // effect 1 with oreo [DOC]
      bpsBoost: 2.0, bpsSec: 20,              // effect 2 [DOC]
      effect1Chance: 0.5           // [CHOSEN] 50/50 between the two effects
    },


    /* ================= v2 systems ================= */

    /* ---------- Ring Fusion [v2 plan] ---------- */
    // Board slots: 0 = centre, 1..6 around it (consecutive numbers are neighbours).
    // Only molecules with a Kekulé structure exist; every one is listed here (checked by script).
    ringsPerPrestige: 1,
    fusionBonusPow: 2,             // bps × (N_C / 6)^2
    mols: [
      { id: 'benzene',      name: 'Benzene',            rings: [0],             C: 6,  H: 6,  perk: '' },
      { id: 'naphthalene',  name: 'Naphthalene',        rings: [0, 1],          C: 10, H: 8,  perk: 'Golden benzene stays 18 s instead of 13 s.' },
      { id: 'anthracene',   name: 'Anthracene',         rings: [0, 1, 4],       C: 14, H: 10, perk: 'Every click also gives 3% of your bps.' },
      { id: 'phenanthrene', name: 'Phenanthrene',       rings: [0, 1, 3],       C: 14, H: 10, perk: 'Daniel upgrades are 10% stronger.' },
      { id: 'pyrene',       name: 'Pyrene',             rings: [0, 1, 2, 3],    C: 16, H: 10, perk: 'Golden benzene has a 25% chance to come in pairs. +1 reaction slot.' },
      { id: 'triphenylene', name: 'Triphenylene',       rings: [0, 1, 3, 5],    C: 18, H: 12, perk: 'Takeovers steal nothing up front and give back 10 points more.' },
      { id: 'perylene',     name: 'Perylene',           rings: [0, 1, 2, 4, 5], C: 20, H: 12, perk: 'Sugar Rush becomes +10% bps for 60 s.' },
      { id: 'bep',          name: 'Benzo[e]pyrene',     rings: [0, 1, 2, 3, 5], C: 20, H: 12, perk: 'Prestige goals grow ×1.5 instead of ×2.2 for the rest of the ascension.' },
      { id: 'bghip',        name: 'Benzo[ghi]perylene', rings: [0, 1, 2, 3, 4, 5], C: 22, H: 12, perk: '+2 eyes per prestige.' },
      { id: 'coronene',     name: 'Coronene',           rings: [0, 1, 2, 3, 4, 5, 6], C: 24, H: 12, perk: 'Your next ascend also gives coronene crystals.' }
    ],
    defaultRoute: [[1], [3], [2], [5], [4], [6]],   // auto-fuse fallback: phenanthrene route
    perks: { naphLife: 18, anthClick: 0.03, phenDaniel: 1.1, pyrenePair: 0.25, triReturn: 0.10,
             peryBuff: 0.10, perySec: 60, bepGrowth: 1.5, bghipEyes: 2 },

    /* ---------- Coronene crystals & the Lattice ---------- */
    crystalBase: 1, crystalExtraEvery: 2,   // c = 1 + floor((P - 21) / 2)
    lattice: [
      { id: 'nucleation', name: 'Nucleation',     cost: 1,  desc: 'Start every ascension with naphthalene already fused.' },
      { id: 'memory',     name: 'Memory ring',    cost: 2,  desc: 'Keep 1 spare ring through ascend.' },
      { id: 'bench',      name: 'Second bench',   cost: 2,  desc: '+1 reaction slot.' },
      { id: 'stacking',   name: 'π-stacking',     cost: 3,  desc: 'bps ×1.1 for every crystal you have ever earned (past 60, it counts 2√ of the extra).' },
      { id: 'heated',     name: 'Heated lattice', cost: 3,  desc: 'The Heated Cursor also buys Daniel upgrades (toggle in Automation).' },
      { id: 'autofuse',   name: 'Auto-fuse',      cost: 4,  desc: 'Fuses rings for you, following your last route.' },
      { id: 'den',        name: 'Panda den',      cost: 4,  desc: '+1 bamboo every ascend.' },
      { id: 'circum',     name: 'Circumcoronene', cost: 6,  desc: 'Opens the outer ring of the board: after coronene, fuse up to 12 more rings (1 ring each) toward circumcoronene, C54H18.' },
      // [v5] tier 2
      { id: 'circum2',    name: 'Circumcircumcoronene', cost: 12, tier: 2, desc: 'After circumcoronene, fuse up to 18 more rings (1 each) toward C96H24, the flake you lay down as a graphene tile. Every ascension also starts with circumcoronene already fused (coronene along your last route, then the outer ring).' },
      { id: 'pressure',   name: 'High pressure',  cost: 4, tier: 2, desc: 'Reagent plants work 50% faster.' },
      { id: 'doping',     name: 'Nitrogen doping', cost: 4, tier: 2, desc: 'Each N on your molecule gives +12% bps instead of +8%.' },
      { id: 'seed',       name: 'Seed crystal',   cost: 5, tier: 2, desc: 'Start every ascension with 3 spare rings.' },
      { id: 'twin',       name: 'Twinning',       cost: 6, tier: 2, desc: '+1 crystal on every ascend that gives crystals.' },
      { id: 'anneal',     name: 'Annealing',      cost: 2, tier: 2, repeat: true, desc: '+5% bps per level, forever. Each level costs one crystal more.' }
    ],
    stackingMult: 1.1, stackingSoftAt: 60,

    /* ---------- Notebook ---------- */
    chapterBps: 0.01,              // +1% bps per finished chapter (I–VI)
    branchBps: 0.02,               // +2% bps per finished achievement branch

    /* ---------- Reaction bench ---------- */
    bench: {
      costShare: 0.2, sec: 60, dur: 600, yMin: 0.60, yMax: 0.95, yRef: 0.8, catalystStep: 0.07,
      reactions: [
        { id: 'nitration', name: 'Nitration', reagent: 'HNO3 / H2SO4', product: 'nitro', pname: 'Nitrobenzene', group: 'NO2',
          effect: 'bpc', value: 1.00, desc: '+100% benzene per click' },
        { id: 'fc', name: 'Friedel–Crafts', reagent: 'CH3Cl / AlCl3', product: 'toluene', pname: 'Toluene', group: 'CH3',
          effect: 'bps', value: 0.25, desc: '+25% bps' },
        { id: 'chlorination', name: 'Chlorination', reagent: 'Cl2 / FeCl3', product: 'chloro', pname: 'Chlorobenzene', group: 'Cl',
          effect: 'gold', value: 0.50, desc: 'Golden benzene appears 50% more often' },
        { id: 'sulfonation', name: 'Sulfonation', reagent: 'fuming H2SO4', product: 'sulfonic', pname: 'Benzenesulfonic acid', group: 'SO3H',
          effect: 'cost', value: 0.10, desc: 'Store prices −10%' },
        { id: 'reduction', name: 'Reduction', reagent: 'Sn / HCl', product: 'aniline', pname: 'Aniline', group: 'NH2', needs: 'nitro',
          effect: 'both', value: 0.50, desc: 'Uses your nitrobenzene: +50% bps and +150% per click' }
      ]
    },

    /* ---------- Exam papers ---------- */
    // grade index: 7 = 5**, 6 = 5*, 5 = 5, 4 = 4, 3 = 3, 2 = 2, 1 = 1. Full reward needs grade 4+.
    gradeSteps: [1, 1.5, 2, 3, 4, 6],
    papers: [
      { id: 'p1', name: 'No calculator',        T: 600,  rule: 'Clicking is disabled. Idle only.',                 reward: '+10% bps forever' },
      { id: 'p2', name: 'Closed book',          T: 600,  rule: 'Daniel upgrades do nothing.',                      reward: 'Unlocks the upgrade robot' },
      { id: 'p3', name: 'Inflation',            T: 600,  rule: 'Each item copy costs 20% more instead of 12%.',    reward: 'Cost growth 12% → 11%' },
      { id: 'p4', name: 'Machines everywhere',  T: 600,  rule: 'A machinery takeover every 2 minutes, torch or not.', reward: 'Unlocks the auto-destroy robot' },
      { id: 'p5', name: 'Single ring',          T: 600,  rule: 'Fusion bonus and perks are switched off.',         reward: 'First fusion each ascension is free' },
      { id: 'p6', name: 'Practical',            T: 600,  rule: 'No golden benzene appears.',                       reward: 'Unlocks the auto-golden robot' },
      { id: 'p7', name: 'Mental arithmetic',    T: 600,  rule: 'bps ×0.1, but clicks ×10.',                         reward: 'Unlocks auto-prestige' },
      { id: 'p8', name: 'The real DSE',         T: 1800, rule: 'The goal is 1000× the prestige requirement.',     reward: 'A secret achievement' }
    ],
    p3Growth: 1.20, p4Cooldown: 120, p7Bps: 0.1, p7Bpc: 10, p8Target: 1000,

    /* ---------- Automation ---------- */
    machineLoad: 0.5,              // takeover cooldown = 600 / (1 + 0.5 L)
    autoBuyPerTick: 50,
    autoGoldenDelay: 1.0,
    historyEvery: 60,              // stats chart: one sample per minute of play

    achNormalBps: 0.005,           // [DOC]
    achSecretBps: 0.10,            // [DOC]

    /* ---------- [v6] Sound ---------- */
    // Loudness of one sound = event slider x group slider x All sound, each 0 to 1.
    // Your own files live in IndexedDB on this device (never in the save): per file and total limits below,
    // and only the first maxSec seconds of a file play. voices = most copies of one sound playing at once,
    // gapMs = the same sound can't restart sooner than this (fast clicking never crackles).
    sound: {
      all: 0.7, maxFileMB: 2, totalMB: 30, maxSec: 10, voices: 6, gapMs: 30,
      // [v6 batch 2] music: one looping file of your own (its own limit, not trimmed); mic recordings up to recSec;
      // pitch spread up to pitchMax (each play shifts by a random factor in [1 - p, 1 + p]); big moments duck the music to duck x
      musicMB: 15, music: 0.5, recSec: 2, pitchMax: 0.1, duck: 0.3, duckSec: 1.5,
      // molecule chords: each distinct bonding Hückel level x > 0 is one note, (3 - x) x semis semitones above base (MIDI),
      // snapped to the major pentatonic scale; a pyridine-type N gets h = 0.5 on the diagonal (alpha_N = alpha + 0.5 beta)
      chord: { base: 48, semis: 7, scale: [0, 2, 4, 7, 9], hN: 0.5, step: 0.08, max: 9 },
      types: ['mp3', 'ogg', 'wav', 'm4a'],
      groups: [
        { id: 'clicks', name: 'Clicks', vol: 0.5 },
        { id: 'store', name: 'Store', vol: 0.7 },
        { id: 'rewards', name: 'Rewards', vol: 0.8 },
        { id: 'big', name: 'Big moments', vol: 0.9 },
        { id: 'alerts', name: 'Alerts', vol: 0.85 }
      ],
      events: [
        { id: 'click', group: 'clicks', name: 'Click the benzene' },
        { id: 'res', group: 'clicks', name: 'Resonance hit' },
        { id: 'beat', group: 'clicks', name: 'On the beat' },
        { id: 'streakLost', group: 'clicks', name: 'Streak lost' },
        { id: 'tick', group: 'clicks', name: 'Beat tick', def: 'off' },
        { id: 'buy', group: 'store', name: 'Buy a building' },
        { id: 'milestone', group: 'store', name: '×2 milestone' },
        { id: 'upgrade', group: 'store', name: 'Upgrade, Daniel or panda' },
        { id: 'poor', group: 'store', name: 'Can\'t afford' },
        { id: 'goldSpawn', group: 'rewards', name: 'Golden benzene appears' },
        { id: 'gold', group: 'rewards', name: 'Golden benzene clicked' },
        { id: 'ach', group: 'rewards', name: 'Achievement' },
        { id: 'page', group: 'rewards', name: 'Notebook page' },
        { id: 'order', group: 'rewards', name: 'Lab order' },
        { id: 'reaction', group: 'rewards', name: 'Reaction' },
        { id: 'right', group: 'rewards', name: 'Right answer' },
        { id: 'dye', group: 'rewards', name: 'New dye' },
        { id: 'synth', group: 'rewards', name: 'Synthesis done' },
        { id: 'fuse', group: 'big', name: 'Fusion' },
        { id: 'prestige', group: 'big', name: 'Prestige' },
        { id: 'ascend', group: 'big', name: 'Ascend' },
        { id: 'tile', group: 'big', name: 'Graphene tile' },
        { id: 'takeover', group: 'alerts', name: 'Machinery takeover' },
        { id: 'destroy', group: 'alerts', name: 'Machines destroyed' },
        { id: 'wrong', group: 'alerts', name: 'Wrong or antiaromatic' }
      ]
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
