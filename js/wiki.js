/* Benzene Clicker v5.4: the in-game wiki and the first-unlock guides.
 * Every number here is read from BZ.CONFIG (passed in as C), so the wiki changes when the balance does.
 * tests/engine.test.js builds the wiki with changed constants and checks that the text follows.
 * Each entry: id, title, group, when(s, E) = the moment its short guide pops up (null = no guide),
 * guide = 2 or 3 short sentences, body(C, E) = the full wiki page (HTML). */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {});

  function num(x) { return BZ.fmt ? BZ.fmt(x) : String(x); }
  function pct(x) { return (Math.round(x * 1000) / 10) + '%'; }
  // formulas are LaTeX, typeset by KaTeX when the wiki opens (vendor/katex); until then the TeX source shows
  function texEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function M(s) { return '<span class="tex" data-tex="' + texEsc(s) + '">' + texEsc(s) + '</span>'; }        // inline formula
  function D(s) { return '<div class="tex tex-block" data-tex="' + texEsc(s) + '">' + texEsc(s) + '</div>'; } // display formula
  function sci(x) { var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e); return (Math.abs(m - 1) < 1e-9 ? '' : (Math.round(m * 1000) / 1000) + ' \\times ') + '10^{' + e + '}'; }
  function time(sec) { return BZ.fmtTime ? BZ.fmtTime(sec) : sec + ' s'; }
  function list(a) { return '<ul>' + a.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
  function table(head, rows) {
    return '<table class="wiki-table"><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  }
  function any(o) { for (var k in o) if (o[k]) return true; return false; }

  function entries(C, E) {
    var P = C.panda, G = C.golden, O = C.orders, T = C.takeover, B = C.bench, H = C.huckel;
    return [
      { id: 'basics', group: 'Start', title: 'Clicking and benzene',
        when: null,
        guide: '',
        body: function () {
          return '<p>Click the big benzene ring to make benzene. Each click gives ' + M('b_{\\text{click}}') + ', which starts at ' + C.baseBpc + ' and grows with upgrades, red pandas and buffs. Benzene per second (bps) is what your buildings make.</p>' +
            '<p>A <b>resonance hit</b> is a click right on a double bond: ×' + C.resonanceMult + ' for that click. Your game saves every ' + C.autosaveSeconds + ' s and keeps earning for up to ' + C.offlineCapHours + ' h while you are away.</p>';
        } },
      { id: 'store', group: 'Start', title: 'Store and buildings',
        when: function (s) { return any(s.items); },
        guide: 'Buildings make benzene for you. Every ' + C.milestoneEvery + ' copies of one building multiply its output by ' + C.milestoneMult + ', and the upgrades above the list add more.',
        body: function () {
          return '<p>The ' + C.items.length + ' buildings, from ' + C.items[0].name + ' to ' + C.items[C.items.length - 1].name + ':</p>' +
            table(['Building', 'Base price', 'Base bps'], C.items.map(function (d) { return [d.name, num(d.cost), num(d.bps)]; })) +
            '<p>The price of copy ' + M('n + 1') + ' (when you own ' + M('n') + '):</p>' + D('\\text{price} = \\text{base} \\times ' + C.costGrowth + '^{n}') +
            '<p>Output of one building with ' + M('n') + ' copies, ' + M('s') + ' stars and ' + M('u') + ' upgrades:</p>' +
            D('\\text{bps} = n \\times \\text{base} \\times ' + C.milestoneMult + '^{\\lfloor n/' + C.milestoneEvery + ' \\rfloor} \\times ' + C.starMult + '^{s} \\times ' + C.upgrades.mult + '^{u}') +
            '<p><b>Stars</b> come at ' + C.stars.join(', ') + ' copies (×' + C.starMult + ' each) and grow the building\'s scene. <b>Upgrades</b> show up at ' + C.upgrades.need.join(', ') + ' copies and cost ' + C.upgrades.costMult.map(num).join(', ') + ' times the base price (×' + C.upgrades.mult + ' each, reset on prestige).</p>' +
            '<p><b>Synergies:</b> some buildings help others: +' + pct(C.synergyPer10) + ' for every 10 copies of the helper. "Pays back" is how long the next copy takes to earn its own price.</p>' +
            '<p><b>Smart buy</b> (B) opens after your first prestige: it keeps buying whatever pays back fastest. Two robots can help too: the <b>Heated Cursor</b> (Red Panda store) buys buildings, and the <b>upgrade robot</b> (Paper 2) buys building upgrades.</p>';
        } },
      { id: 'golden', group: 'Start', title: 'Golden benzene',
        when: function (s) { return s.goldenClicks >= 1; },
        guide: 'Golden benzene shows up now and then for ' + G.lifeSec + ' s. Tap it (or press G) for a click frenzy, a bps surge or something rarer.',
        body: function () {
          var R = C.goldenRare;
          return '<p>About ' + G.basePerMin + ' appear per minute at first, and each stays for ' + G.lifeSec + ' s. What you get:</p>' +
            list(['<b>Click frenzy</b> (' + pct(G.effect1Chance) + ' of normal ones): every click also gives ' + pct(G.clickBpsShare) + ' of your bps, for ' + G.clickSec + ' s.',
              '<b>Surge:</b> bps ×' + (1 + G.bpsBoost) + ' for ' + G.bpsSec + ' s.',
              '<b>Sextet</b> (rare): one building ×(1 + ' + R.sextetPer + ' per copy) for ' + R.sextetSec + ' s.',
              '<b>Kekulé flip</b> (rare): your next ring shard counts double.',
              '<b>Ring storm</b> (rarest): tap ' + R.stormRings + ' small rings, each worth ' + R.stormBpsSec + ' s of bps.']) +
            '<p>Pineapple buns, some Daniel items and Nylon-6,6 make golden benzene come more often.</p>';
        } },
      { id: 'resonance', group: 'Start', title: 'Resonance hits and streaks',
        when: function (s) { return s.resHits >= 1; },
        guide: 'You just clicked right on a double bond: a resonance hit gives ×' + C.resonanceMult + '. Keep hitting on a steady ' + C.streak.beat + ' s beat to build a streak.',
        body: function () {
          var S2 = C.streak;
          return '<p>A resonance hit is a click on one of the ring\'s double bonds. Hits on a steady beat of ' + S2.beat + ' s (give or take ' + S2.window + ' s) build a <b>streak</b>: each step adds +' + pct(S2.per) + ' to clicks, up to ' + S2.max + ' steps (+' + pct(S2.per * S2.max) + ').</p>';
        } },
      { id: 'orders', group: 'Start', title: 'Lab orders',
        when: function (s) { return !!s.order.kind || s.ordersDone >= 1; },
        guide: 'A Lab order asks for something small, like making benzene or buying copies. Finish it in time for a rush or a ring shard; three shards make a ring.',
        body: function () {
          return '<p>The first order comes after about ' + time(O.firstAt) + ', then one every ' + time(O.every) + ' (give or take ' + time(O.jitter) + '). Each has a timer. Kinds: make benzene in ' + O.makeSec + ' s, buy ' + O.buyN + ' copies, land ' + O.hits + ' resonance hits, or grab golden benzene.</p>' +
            '<p>Reward: a <b>rush</b> (bps ×' + O.rushMult + ' for ' + O.rushSec + ' s) or a <b>ring shard</b>. ' + O.shardsPerRing + ' shards make one ring for the Lab.</p>';
        } },
      { id: 'prestige', group: 'Resets', title: 'Prestige and eyes',
        when: function (s, E) { return s.prestigeTotal >= 1 || E.canPrestige(s); },
        guide: 'You have reached the prestige goal. Prestige restarts the run but gives eyes for the Daniel store and one ring for the Lab. After your first one, Smart buy (B) opens in the Store.',
        body: function () {
          return '<p>The goal for your ' + M('p') + '-th prestige of this ascension (' + M('p') + ' counts from 0):</p>' +
            D('R = ' + sci(C.prestigeBase) + ' \\times ' + C.prestigeGrowth + '^{p} \\times A') +
            '<p>where ' + M('A') + ' grows with ascensions (see Ascend). Prestiging gives <b>' + C.eyesPerPrestige + ' eyes</b>, plus one <b>overflow eye</b> for every extra ×' + C.prestigeGrowth + ' you earned past the goal:</p>' +
            D('\\text{eyes} = ' + C.eyesPerPrestige + ' + \\left\\lfloor \\log_{' + C.prestigeGrowth + '} \\frac{\\text{earned}}{R} \\right\\rfloor') +
            '<p>You also get ' + C.ringsPerPrestige + ' ring and +' + pct(C.prestigeAscBps) + ' bps (until you ascend). Benzene, buildings and upgrades reset; eyes, Daniel items and achievements stay.</p>';
        } },
      { id: 'daniel', group: 'Resets', title: 'Daniel store',
        when: function (s) { return s.eyesTotal > 0; },
        guide: 'Eyes buy Daniel items: boosts for each building, clicks and more. They stay through prestige but go away when you ascend.',
        body: function () {
          return '<p>Bought with eyes. Each item has tiers; tier ' + M('k + 1') + ' costs ' + M('(k + 1)') + ' times the first. Building boosts grow as ' + M('1 + k^{' + C.danielTierPow + '}') + ' for ' + M('k') + ' tiers.</p>' +
            table(['Item', 'First tier'], C.daniel.map(function (d) { return [d.name, d.cost + ' eye' + (d.cost === 1 ? '' : 's')]; })) +
            '<p><b>Loadouts</b> (A/B) save and restore a set of Daniel tiers. Kept through prestige, lost on ascend.</p>';
        } },
      { id: 'fusion', group: 'Lab', title: 'Ring fusion',
        when: function (s) { return s.ringsTotal > 0; },
        guide: 'Rings from prestige fuse onto your molecule in the Lab. Only shapes with a Kekulé structure are allowed, and bigger molecules multiply your bps.',
        body: function () {
          return '<p>Tap empty hexagons on the board. Some only work with a partner (a double fusion), so no carbon is left without a double bond. The ' + M('k') + '-th fusion costs ' + M('k') + ' rings; past coronene each hexagon costs ' + C.circum.ringCost + '.</p>' +
            '<p>Fusion bonus for a molecule with ' + M('C') + ' carbons:</p>' +
            D('\\text{bonus} = \\begin{cases} (C/6)^{' + C.fusionBonusPow + '} & C \\le 24 \\\\ ' + Math.pow(4, C.fusionBonusPow) + ' \\cdot C/24 & C > 24 \\end{cases}') +
            '<p>So coronene (C = 24) gives ×' + Math.pow(4, C.fusionBonusPow) + ' and circumcoronene (C = 54) ×' + Math.round(Math.pow(4, C.fusionBonusPow) * 54 / 24) + '. Each molecule on your route also adds a <b>perk</b>.</p>' +
            '<p><b>Clar sextets:</b> the most rings you can circle with no two sharing a carbon. Each one past the first gives +' + pct(C.clarBps) + ' bps.</p>';
        } },
      { id: 'bench', group: 'Lab', title: 'Reaction bench',
        when: function (s, E) { return E.benchUnlocked(s); },
        guide: 'The bench runs reactions on benzene. Each costs one reagent, takes ' + B.sec + ' s to set up and boosts you for ' + time(B.dur) + '. You can heat it yourself for a better yield.',
        body: function () {
          var H2 = C.heat;
          return '<p>Reactions: ' + B.reactions.map(function (r) { return r.name; }).join(', ') + '. Each one uses one unit of its reagent and lasts ' + time(B.dur) + '. Yield is between ' + pct(B.yMin) + ' and ' + pct(B.yMax) + '; catalyst tiers in the Daniel store raise the low end by ' + pct(B.catalystStep) + ' each.</p>' +
            '<p><b>Heating:</b> hold the button for ' + H2.sec + ' s and keep the needle in the zone (' + pct(H2.lo) + ' to ' + pct(H2.hi) + ' of the scale, wider with catalyst). The share of time in the zone sets the yield:</p>' +
            D('\\text{yield} = y_{\\min} + (y_{\\max} - y_{\\min}) \\cdot \\frac{t_{\\text{zone}}}{' + H2.sec + '\\,\\text{s}}') +
            '<p><b>Second substitution:</b> put a second group on a substituted ring. Toluene sends it ortho/para, nitro and sulfonic acid send it meta.</p>';
        } },
      { id: 'plants', group: 'Lab', title: 'Reagent plants',
        when: function (s, E) { return E.benchUnlocked(s); },
        guide: 'Reactions use reagents (HNO₃, SO₃, Cl₂, NH₃). The plants on the Bench tab make them over time, also while you are away; upgrade a plant to make them faster.',
        body: function () {
          return '<p>Plants: ' + C.plants.map(function (p) { return p.name; }).join(', ') + '. A level ' + M('L') + ' plant makes one unit every ' + M(C.plantSec + '/L') + ' s and stores up to ' + M(C.plantStockBase + ' + ' + C.plantStockPer + 'L') + '. Level 1 is free; the next level costs</p>' +
            D('\\text{price} = ' + C.plantCost + ' \\times R \\times ' + C.plantGrowth + '^{L-1}') +
            '<p>of the current prestige goal ' + M('R') + ', up to level ' + C.plantMax + '. The second button buys every level you can afford in one tap. Plants are kept forever. The Lattice node High pressure makes them ×' + C.pressureMult + ' faster.</p>';
        } },
      { id: 'aza', group: 'Lab', title: 'N rings (Place N)',
        when: function (s, E) { return E.benchUnlocked(s) && s.ringsTotal > 0; },
        guide: 'Place N swaps a CH on your molecule for nitrogen, like pyridine. Each N costs 1 NH₃ and gives +' + pct(C.aza.per) + ' bps until you ascend.',
        body: function () {
          return '<p>Up to ' + C.aza.max + ' N per molecule, +' + pct(C.aza.per) + ' bps each (+' + pct(C.aza.doped) + ' with the Lattice node Nitrogen doping). An N can only replace a CH, never a carbon shared by two rings. Names (pyridine, quinoline, acridine, and so on) were checked with RDKit.</p>';
        } },
      { id: 'huckel', group: 'Lab', title: 'Hückel bench',
        when: function (s, E) { return E.benchUnlocked(s); },
        guide: 'Build a ring of some size and charge and see if it is aromatic: ' + M('4n + 2') + ' π electrons in a flat ring. Each new aromatic find gives +' + pct(H.foundBps) + ' bps forever.',
        body: function () {
          return '<p>Ring sizes ' + H.sizes.join(', ') + ' with charges ' + H.charges.join(', ') + ', and one atom can be N, NH, O or S. A ring is aromatic when it has</p>' + D('\\pi\\text{ electrons} = 4n + 2') +
            '<p>Each new aromatic find gives +' + pct(H.foundBps) + ' bps. An antiaromatic ring (' + M('4n') + ' electrons) cuts bps by ' + pct(H.antiCut) + ' for ' + H.antiSec + ' s. The <b>calorimeter</b> measures benzene\'s resonance energy, ' + M('3 \\times ' + C.calor.alkene + ' - ' + C.calor.benzene + ' = ' + (3 * C.calor.alkene - C.calor.benzene)) + ' kJ/mol, for +' + pct(C.calor.bps) + ' bps.</p>';
        } },
      { id: 'nmr', group: 'Lab', title: 'Spectrum puzzles (NMR)',
        when: function (s, E) { return E.nmrUnlocked(s); },
        guide: 'The Spectra tab shows an NMR spectrum. Each kind of hydrogen gives one line, so count the lines and pick the isomer with that many kinds. Tap Hint to see the kinds coloured.',
        body: function () {
          return '<p><b>How to read it.</b> Each line in the spectrum is one <i>kind</i> of hydrogen. Two hydrogens are the same kind when turning or flipping the ring swaps them and leaves the molecule looking the same. The height of a line is how many hydrogens it stands for.</p>' +
            list(['Count the lines on the left (ring H) and on the right (CH₃ H).', 'For each choice, sort its ring H into kinds. The <b>Hint</b> button colours them for you: one colour per kind.', 'The choice with the same number of kinds, and the same heights, is the answer.']) +
            '<p>Example: in 1,4-dimethylbenzene (p-xylene) all four ring H are the same kind, so there is one ring line, ' + M('4\\mathrm{H}') + '. In 1,3-dimethylbenzene (m-xylene) there are three kinds, ' + M('1\\mathrm{H} : 2\\mathrm{H} : 1\\mathrm{H}') + '.</p>' +
            '<p>Families: ' + C.nmr.families.map(function (f) { return f.name; }).join(', ') + '. A right answer gives a ring shard. After each answer you see which hydrogens make which line; a new puzzle comes after ' + time(C.nmr.cooldown) + ' (' + time(C.nmr.wrongCooldown) + ' after a wrong one).</p>';
        } },
      { id: 'dyes', group: 'Lab', title: 'Azo dyes',
        when: function (s) { return !!(s.bench.active && s.bench.active.aniline) || s.dyesMade > 0; },
        guide: 'With aniline on the bench you can make an azo dye: diazotise it (1 HNO₃), then couple within ' + C.diazoSec + ' s. A new dye gives +' + pct(C.dyeBps) + ' bps forever.',
        body: function () {
          return '<p>Dyes: ' + C.dyes.map(function (d) { return d.name + ' (' + d.f + ')'; }).join(', ') + '. The diazonium salt falls apart after ' + C.diazoSec + ' s. A new dye is +' + pct(C.dyeBps) + ' bps forever and a scene colour in Settings; another batch gives +' + pct(C.dyeBuff) + ' bps for ' + time(C.dyeBuffSec) + '.</p>';
        } },
      { id: 'synth', group: 'Lab', title: 'Long syntheses',
        when: function (s, E) { return E.synthUnlocked(s); },
        guide: 'Syntheses are multi-step projects that run in the background. Each finished one gives a permanent bonus.',
        body: function () {
          return '<p>Open after ' + C.synthUnlockPrestiges + ' prestiges. Each step costs ' + pct(C.synthCostShare) + ' of your benzene.</p>' +
            table(['Synthesis', 'Reward'], C.synth.map(function (x) { return [x.name, x.reward || '']; }));
        } },
      { id: 'cards', group: 'Lab', title: 'Chemist cards',
        when: function (s) { return any(s.cards); },
        guide: 'You earned a chemist card (Awards tab). Each card is +' + pct(C.cardBps) + ' bps forever.',
        body: function () {
          return '<p>' + C.cards.length + ' cards: ' + C.cards.map(function (c) { return c.name; }).join(', ') + '. Each is +' + pct(C.cardBps) + ' bps forever.</p>';
        } },
      { id: 'ascend', group: 'Resets', title: 'Ascend, bamboo and rule cards',
        when: function (s, E) { return s.ascends >= 1 || E.canAscend(s); },
        guide: 'After ' + C.ascendPrestiges + ' prestiges you can ascend. It resets more, but gives bamboo for the Red Panda store, and you can pick a rule card for extra bamboo.',
        body: function () {
          return '<p>Ascend after ' + C.ascendPrestiges + ' prestiges in one ascension. Bamboo, with ' + M('p') + ' prestiges this ascension:</p>' +
            D('\\text{bamboo} = ' + C.bambooPerAscend + ' + \\left\\lfloor \\frac{\\min(p, ' + C.bambooBonusCap + ') - ' + C.ascendPrestiges + '}{' + C.bambooBonusEvery + '} \\right\\rfloor + \\text{rule card}') +
            '<p>Prestige goals get harder: with ' + M('a') + ' ascensions,</p>' +
            D('A = ' + C.ascendReqMult + '^{\\min(a,\\,' + C.ascendReqSoftAt + ')} \\times ' + C.ascendReqLate + '^{\\max(0,\\,a - ' + C.ascendReqSoftAt + ')}') +
            '<p>You keep ' + pct(C.ascendKeep) + ' of each building (rounded down). Eyes and Daniel items go.</p>' +
            '<p><b>Rule cards</b> make the next ascension harder for extra bamboo:</p>' +
            table(['Rule', 'What changes', 'Bamboo'], C.mods.map(function (m) { return [m.name, m.rule, '+' + m.bamboo]; }));
        } },
      { id: 'panda', group: 'Resets', title: 'Red Panda store',
        when: function (s) { return s.bambooTotal > 0; },
        guide: 'Bamboo buys red pandas and their items. They are kept forever (until a graphene tile).',
        body: function () {
          return list(['<b>Red panda:</b> costs ' + P.pandaCosts.join(', ') + ', then ' + P.pandaCostAfter + ' bamboo each. Boosts bps and clicks.',
            '<b>Bamboo snack:</b> ' + P.snackCost + ' bamboo.', '<b>Oreo:</b> ' + P.oreoCost + ' bamboo, makes takeovers steal less.',
            '<b>Torch:</b> ' + P.torchCost + ' bamboo, bps ×' + P.torchBpsMult + ', but your machines can rebel (see Machinery takeover).',
            '<b>Heated mantle:</b> ' + P.heatedCost + ' bamboo.']);
        } },
      { id: 'takeover', group: 'Resets', title: 'Machinery takeover',
        when: function (s) { return s.panda.torch > 0 || s.takeover.active; },
        guide: 'With a torch, your machines can rebel once you pass ' + num(T.threshold) + ' benzene. Destroy them fast to get back more than they stole.',
        body: function () {
          return '<p>When it starts they steal ' + pct(T.instantSteal) + ' of your benzene and ' + pct(T.bpsSteal) + ' of your bps. Destroy them within ' + T.fastSec + ' s to get ' + pct(T.returnFast) + ' of it back, within ' + T.midSec + ' s for ' + pct(T.returnMid) + ', later for ' + pct(T.returnSlow) + '. Tapping sparks slows the theft. The next one can come after ' + time(T.cooldownSec) + '.</p>';
        } },
      { id: 'exams', group: 'Resets', title: 'Exam papers',
        when: function (s, E) { return E.papersUnlocked(s); },
        guide: 'Exams are runs with one rule changed. Reach the goal fast for a grade and a permanent reward; your current run waits until the paper ends.',
        body: function () {
          var st = C.gradeSteps;
          return '<p>Grade by time, for a paper with time ' + M('T') + ': 5** under ' + M('T') + ', 5* under ' + M(st[1] + 'T') + ', 5 under ' + M(st[2] + 'T') + ', 4 under ' + M(st[3] + 'T') + '. Any grade gives half the reward; grade 4 or better gives all of it.</p>' +
            table(['Paper', 'Rule', 'Reward', 'T'], C.papers.map(function (p) { return [p.name, p.rule, p.reward, time(p.T)]; }));
        } },
      { id: 'crystals', group: 'Lattice', title: 'Coronene crystals and the Lattice',
        when: function (s) { return s.crystalsTotal > 0 || s.fusion.slots.length >= 7; },
        guide: 'Ascend with coronene fused to get crystals. Spend them on Lattice nodes in the Lab, which last forever.',
        body: function () {
          return '<p>Crystals on ascend (only with coronene or bigger), with ' + M('p') + ' prestiges this ascension:</p>' +
            D('\\text{crystals} = ' + C.crystalBase + ' + \\left\\lfloor \\frac{\\max(0,\\,p - 21)}{' + C.crystalExtraEvery + '} \\right\\rfloor + ' + C.circum.crystals + '_{[\\mathrm{C_{54}H_{18}}]} + ' + C.circum2.crystals + '_{[\\mathrm{C_{96}H_{24}}]}') +
            '<p>The second row opens with ' + C.latticeTier2At + ' first-row nodes. π-stacking gives ' + M('\\times' + C.stackingMult + '^{c}') + ' for ' + M('c') + ' crystals ever earned, counting every crystal up to ' + C.stackingSoftAt + ' and then ' + M(C.stackingSoftAt + ' + 2\\sqrt{c - ' + C.stackingSoftAt + '}') + '. Annealing can be bought again and again (+' + pct(C.annealBps) + ' bps per level).</p>' +
            table(['Node', 'Crystals', 'What it does'], C.lattice.map(function (n) { return [n.name + (n.tier === 2 ? ' (row 2)' : ''), n.repeat ? n.cost + ' + level' : n.cost, n.desc]; }));
        } },
      { id: 'outer', group: 'Lattice', title: 'Outer rings: circumcoronene and beyond',
        when: function (s) { return !!s.lattice.circum; },
        guide: 'The board grew: 12 more hexagons around coronene, to circumcoronene C₅₄H₁₈. Each costs ' + C.circum.ringCost + ' ring; some need a partner.',
        body: function () {
          return '<p>The flakes benzene, coronene, circumcoronene and circumcircumcoronene are the series</p>' + D('\\mathrm{C}_{6n^2}\\mathrm{H}_{6n}, \\quad 3n^2 - 3n + 1 \\text{ hexagons}, \\quad \\mathrm{H}/\\mathrm{C} = 1/n') +
            '<p><b>Circumcoronene</b> (Lattice, 12 more hexagons) adds +' + C.circum.crystals + ' crystals on ascend. <b>Circumcircumcoronene</b> (row 2, 18 more, 37 in all) adds +' + C.circum2.crystals + ' and starts every ascension with circumcoronene already fused. <b>Ring bank:</b> once the board is full, each spare ring gives +' + pct(C.ringBank.per) + ' bps until you ascend, up to ' + C.ringBank.cap + ' rings.</p>';
        } },
      { id: 'tiles', group: 'Lattice', title: 'Graphene tiles and bulk prestige',
        when: function (s) { return s.tiles > 0 || (!!s.lattice.circum2 && s.fusion.slots.length >= 19); },
        guide: 'Finish circumcircumcoronene and lay it down as a graphene tile: bps ×' + C.tile.mult + ' per tile forever. It resets bamboo, red pandas and your ascension count; the Lattice stays.',
        body: function () {
          var sh = E && E.sheetFormula ? [1, 2, 3, 7].map(function (t) { var f = E.sheetFormula(t); return t + ' → C<sub>' + f.C + '</sub>H<sub>' + f.H + '</sub>'; }).join(', ') : '';
          return '<p>Needs all ' + C.tile.need + ' hexagons fused and ' + C.tile.minAsc + ' ascensions since your last tile. A tile gives</p>' + D('\\text{bps} \\times ' + C.tile.mult + '^{t} \\quad (t \\text{ tiles})') +
            '<p>plus ' + C.tile.crystals + ' crystals. It resets everything an ascend does, plus bamboo, red pandas and the ascension count; goals drop back by ' + C.tile.goalBack + ' ascensions. Tiles join into one sheet: ' + sh + '. The H/C ratio falls toward 0, like real graphene.</p>' +
            '<p><b>Bulk prestige</b> (after your first tile): <b>Take all</b> takes every prestige goal the run already passes, up to the ascension point.</p>';
        } },
      { id: 'notebook', group: 'More', title: 'Notebook, achievements and gallery',
        when: function (s) { return any(s.story); },
        guide: 'A new page appeared in your Lab notebook (Notes tab). Finishing chapters I to VI gives +' + pct(C.chapterBps) + ' bps each.',
        body: function () {
          return '<p>The notebook tells the story. Chapters I to VI give +' + pct(C.chapterBps) + ' bps each when finished. Achievements give +' + pct(C.achNormalBps) + ' bps each, secret ones +' + pct(C.achSecretBps) + '. The Awards tab also has chemist cards, your records and the molecule gallery.</p>';
        } },
      { id: 'snacks', group: 'More', title: 'Snacks',
        when: null, guide: '',
        body: function () {
          return table(['Snack', 'Price', 'Effect'], C.snacks.map(function (x) { return [x.name, num(x.cost), x.effect === 'bps' ? '+' + pct(x.value) + ' bps for ' + x.sec + ' s' : x.effect === 'bpc' ? '+' + pct(x.value) + ' per click, until prestige' : 'golden benzene +' + pct(x.value) + ' for ' + x.sec + ' s']; })) +
            '<p>Cola (' + num(C.cola.cost) + '): +' + pct(C.cola.buffBps) + ' bps for ' + C.cola.buffSeconds + ' s.</p>';
        } },
      { id: 'sound', group: 'More', title: 'Sound',
        when: function (s) { return !!s.settings.sound; },
        guide: 'Each sound has its own slider in Settings → Sound. Tap ⋯ next to any sound to use your own mp3 or ogg file instead.',
        body: function () {
          var K = C.sound;
          return '<p>Turn sound on in <b>Settings → Sound</b>, with the speaker button in the top bar, or with the M key. New games start with sound off.</p>' +
            '<p>How loud one sound plays:</p>' + D('v = v_{\\text{event}} \\times v_{\\text{group}} \\times v_{\\text{all}}, \\quad 0 \\le v \\le 1') +
            table(['Group', 'Sounds'], K.groups.map(function (g) { return [g.name, K.events.filter(function (e) { return e.group === g.id; }).map(function (e) { return e.name; }).join(', ')]; })) +
            list(['<b>Built-in sounds</b> are made by the game itself, so they work offline and need no download.',
              '<b>Your own files:</b> tap ⋯ next to a sound, then Use my file, and pick an mp3, ogg, wav or m4a file, up to ' + K.maxFileMB + ' MB. Only the first ' + K.maxSec + ' s plays. All your files together can be up to ' + K.totalMB + ' MB.',
              '<b>Where they are kept:</b> in this browser on this device only. They are not uploaded anywhere and are not part of Export save, so add them again on another device.',
              '<b>If a file won\'t play:</b> the game tries each file when you add it. Some browsers can\'t play every format (some Safari versions can\'t play ogg), so try mp3 or wav.',
              '<b>Phones:</b> sound starts after your first tap. On an iPhone, the ring/silent switch can mute web sounds.',
              '<b>Fast clicking:</b> one sound plays at most ' + K.voices + ' copies at once and can\'t restart within ' + K.gapMs + ' ms, so it never crackles.',
              '<b>More for a sound (⋯):</b> use your own file, record up to ' + K.recSec + ' s with the microphone, set a pitch spread (each play shifts by a random amount up to ±' + Math.round(K.pitchMax * 100) + '%), and trim where your file starts and ends.',
              '<b>Beat tick:</b> switch it to Built-in and a soft tick plays on each ' + C.streak.beat + ' s beat while a resonance streak runs. Clicks on the beat ring higher as the streak grows.',
              '<b>Music:</b> one track of your own, up to ' + K.musicMB + ' MB, plays on a loop with its own slider. It gets quieter for ' + K.duckSec + ' s under big moments.',
              '<b>Export sounds</b> saves every file of yours and all the sliders in one file; <b>Import sounds</b> opens it on another device.',
              '<b>Reset all sounds</b> puts every sound back to built-in at its first volume and removes your files and music.']);
        } },
      { id: 'chords', group: 'More', title: 'Molecule chords',
        when: null, guide: '',
        body: function () {
          var Q = C.sound.chord, ex = BZ.Sound ? [[0], [0, 1], [0, 1, 2, 3], [0, 1, 2, 3, 4, 5, 6]].map(function (sl) { var c = BZ.Sound.chord(sl, []); return c ? ['C<sub>' + c.C + '</sub>H<sub>' + c.H + '</sub>', M(c.piEnergy.toFixed(3) + '\\beta'), c.notes.join(' ')] : null; }).filter(Boolean) : [];
          return '<p>When you fuse, the molecule plays its own chord, worked out from its Hückel ' + M('\\pi') + ' levels. With ' + M('n') + ' carbons and adjacency matrix ' + M('A') + ', the levels are</p>' +
            D('E_k = \\alpha + x_k \\beta, \\qquad x_k \\text{ an eigenvalue of } A, \\quad \\beta < 0') +
            '<p>Each different bonding level (' + M('x_k > 0') + ') is one note, the most stable one lowest. It sits ' + M('(3 - x_k) \\times ' + Q.semis) + ' semitones above the base note, snapped to the major pentatonic scale so every chord sounds good. An N in the ring adds ' + M('h = ' + Q.hN) + ' on its diagonal (' + M('\\alpha_N = \\alpha + ' + Q.hN + '\\beta') + '), so it changes the chord too.</p>' +
            (ex.length ? table(['Molecule', 'π energy ' + M('E_\\pi - n\\alpha'), 'Chord'], ex) : '');
        } },
      { id: 'settings', group: 'More', title: 'Settings, saves and keys',
        when: null, guide: '',
        body: function () {
          return list(['<b>Keys:</b> 1 to 9 and 0 buy buildings (Shift buys 10), B is Smart buy, G grabs golden benzene, M turns sound on or off, [ and ] switch tabs.',
            '<b>Seasonal skins:</b> ' + C.seasons.map(function (z) { return z.name; }).join(', ') + '. Auto picks by date.',
            '<b>Language:</b> English, 日本語 and 繁體中文. Everything is translated except chemical names, formulas and people\'s names.',
            '<b>Saves:</b> every ' + C.autosaveSeconds + ' s in this browser. Export/Import as text, Download/Open as a file, and Save history keeps recent copies.']);
        } }
    ];
  }

  BZ.Wiki = {
    entries: entries,
    // ids of guides whose moment has come and that the player has not seen yet, in wiki order
    pending: function (s, C, E) {
      var seen = s.guides || {};
      return entries(C, E).filter(function (e) { try { return e.when && e.guide && !seen[e.id] && e.when(s, E); } catch (x) { return false; } }).map(function (e) { return e.id; });
    },
    get: function (id, C, E) { return entries(C, E).filter(function (e) { return e.id === id; })[0] || null; },
    // the whole wiki as plain text (used for search and by the tests)
    text: function (C, E) {
      var ent = { '&times;': '×', '&nbsp;': ' ', '&minus;': '−', '&le;': '≤', '&middot;': '·', '&pi;': 'π', '&rarr;': '→', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };
      return entries(C, E).map(function (e) { return e.title + '\n' + e.guide + '\n' + e.body(); }).join('\n\n')
        .replace(/<span class="tex"[^>]*>|<div class="tex tex-block"[^>]*>/g, ' $').replace(/<\/span>|<\/div>/g, function (x) { return x; })
        .replace(/<[^>]+>/g, '').replace(/&[a-z0-9]+;/g, function (x) { return ent[x] || x; }).replace(/[ \t]+/g, ' ');
    },
    // every LaTeX formula in the wiki (the tests typeset each one with KaTeX)
    formulas: function (C, E) {
      var out = [];
      entries(C, E).forEach(function (e) { e.body().replace(/data-tex="([^"]*)"/g, function (m, x) { out.push(x.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')); return m; }); });
      return out;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
