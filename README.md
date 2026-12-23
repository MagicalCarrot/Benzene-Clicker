# Benzene-Clicker
A benzene-themed incremental game, originally made by BillyLaw.

Play it on https://magicalcarrot.github.io/Benzene-Clicker/.

## How it plays
- **Click the benzene** and buy items in the **Store** (Cursor → Benzene Formula, plus Cola). Every 10 copies of an item double its output.
- **Golden benzene** appears now and then: a click frenzy (+50% of bps per click for 10s) or a surge (+200% bps for 20s), and rarely a Sextet (one building ×(1 + 0.1n) for 15s), a Kekulé flip (next lab order shard ×2) or a Ring storm (20 small rings, 3s of bps each). Press **G** to grab one.
- **Building upgrades** (v4): one-time buys at 1, 5, 25, 50 and 100 copies of each building, ×1.25 each, reset on prestige. Each Store row shows how long the next copy takes to pay back its price, and **Smart buy** (or B) keeps buying the fastest payback.
- **Prestige** at 400T benzene earned in a run (×2.2 each time, ×6 per ascension) for eyes → **Daniel store** (kept through prestige, lost on ascend). Going past the goal gives one extra eye per ×2.2, and each prestige adds +2% bps until you ascend.
- **Ascend** after 25 prestiges for bamboo (4, +1 per 5 prestiges above 25, counted up to 65) → **Red Panda store** (kept forever).
- **Machinery takeover**: with a torch, reaching 200T benzene makes your machines rebel. Destroy them quickly to get 125% / 120% / 105% back.
- **Lab (v2):** every prestige gives a ring. Fuse rings onto your molecule on a 7-hexagon board. Only real molecules (ones with a Kekulé structure) are allowed, and the k-th fusion costs k rings, so benzene to coronene costs $1+2+\dots+6=21$ rings. The fusion bonus is bps $\times (N_C/6)^2$, and every molecule on your route adds a perk.
- **Coronene crystals:** ascend while holding coronene for $c = 1 + \lfloor (P-21)/2 \rfloor$ crystals ($P$ = prestiges this ascension), spent on the **Lattice** (permanent nodes).
- **Reaction bench:** nitration, Friedel–Crafts, chlorination, sulfonation and reduction to aniline. Each costs 20% of your bank, takes 60s, lasts 10 min, with a random yield $Y$ that scales the boost by $Y/0.8$.
- **Exam papers:** after the first ascend, eight runs with one rule changed, graded 1 to 5** by time. They unlock robots (auto-buy, auto-golden, auto-destroy, auto-prestige) and permanent rewards. Robots add machine load $L$; takeover cooldown is $600/(1+0.5L)$ s.
- **Lab notebook:** 29 story pages that unlock as you play; chapters I–VI give +1% bps each.
- 47 achievements (+0.5% bps each) and 9 secret ones (+10% bps each), shown as a tree. Each finished branch gives +2% bps.
- **Stats dashboard:** bps over time (log scale) with prestige marks, run lengths, and where your multiplier comes from.

Saves go to `localStorage` every 10 seconds, with a backup copy and export/import in Settings.

## Files
- `js/config.js`: every number in the game, in one place.
- `js/engine.js`: game logic (no DOM). `js/achievements.js`: the 56 achievements and the tree. `js/story.js`: notebook pages. `js/art.js`: drawn icons and molecule drawings. `js/scenes.js`: the building scenes in the Store.
- `js/ui.js`, `css/style.css`, `index.html`: the interface. `js/news.js`: the news line and number names. `js/sound.js`: sound (built-in sounds made with Web Audio, your own files in IndexedDB). `sw.js`: offline cache, `manifest.webmanifest` + `icons/`: install to home screen.
- `js/sim.js`: the balance bot (used by debug.html's Balance lab and the tests).
- `debug.html`, `js/debug.js`, `css/debug.css`: the developer kit (see v2.1 below).
- `tests/engine.test.js`: run `node tests/engine.test.js` (no dependencies). `tests/saves/`: saves made by v1, v2.2, v3.0 and v3.4, loaded by the tests.
- `tests/browser.js` + `.github/workflows/browser.yml`: opens the game in headless Chrome at phone and desktop sizes on every push and saves screenshots.

## Values the design doc left open
All of these live in `js/config.js`.

| Gap in the doc | What the game uses |
| --- | --- |
| Item price growth | Each copy costs 12% more than the last |
| Item scaling | Every 10 copies of an item double its output (without this, 100T took weeks in simulation) |
| "2× … effect" on Daniel upgrades | Tier *k* multiplies the item by 1 + k² (tier 1 = ×2). Literal ×2 per tier made every prestige after the third one instant |
| Daniel upgrade max tiers | 100 each, Benzene Machine 40, Mock Paper 13 (from the "Maximum efficiency" achievement) |
| Cola | One-time purchase; clicking refreshes Sugar Rush to 30s |
| "Most expensive item" (T-shirt challenge) | Whichever normal-store item currently costs the most |
| Red Panda "Bamboo cost: 4416" | Read as 4, 4, 16: pandas #2–#4 unlock Upgrades 1–3; #1 and #5+ cost 2 |
| Upgrade 2 "600k bps per snack" | +600K base bps per snack, all the time once unlocked |
| Daniel Torch effect and cost | 3 bamboo each, ×1.25 bps per torch; the first torch unlocks Machinery Takeover |
| Heated Cursor | Needs a torch; buys the most expensive item you can afford; can be switched off |
| Machinery Takeover | Machines grab 10% of your benzene, then 50% of bps until destroyed. 125% back within 15s, 120% within 45s, 105% after. At most once per 10 minutes |
| Golden benzene spawn | About 0.4 per minute, +0.1/min per Benzene Machine tier, 50/50 between the two effects, visible for 13s |
| Prestige requirement | Counts benzene earned this run (spending does not set you back) |
| Secret achievements | Hidden as ??? until earned, can be earned any time |
| Offline earnings | 100% of bps (without temporary boosts) for up to 24 hours |
| Animation section (empty) | Spinning molecule, click ripples, floating numbers, hexagon particles |

## Changelog: 10 improvement passes
1. **Balance:** tuned Daniel upgrade scaling by simulating a bot player. First prestige now takes about 50 minutes, 25 prestiges about 3 hours.
2. **Tests and bug fixes:** added a 78-check engine test suite; store buttons now light up the instant you can afford them; fixed stacked dialog key handlers.
3. **Numbers:** cleaner big-number names up to 10^300, then scientific; "in 42s" time-to-afford on locked buttons and the prestige bar.
4. **Feedback:** click ripples, row flashes, "×2!" milestone pops, glowing prestige/ascend buttons, optional sound effects.
5. **Phone layout:** floating mini benzene button and a compact counter in the top bar once you scroll down to the store.
6. **Accessibility:** arrow-key tabs, focus kept inside dialogs, screen-reader labels and announcements, G key for golden benzene, follows the system's reduced-motion setting.
7. **Performance:** only the open tab redraws; the benzene counter rolls smoothly at 60 fps.
8. **Saves and offline:** backup save slot, recovery from a damaged save, service worker so the game loads without internet.
9. **Onboarding:** how-to-play guide on the first visit and a ? button to reopen it.
10. **Final QA:** lint pass, long simulated runs to check pacing and that numbers stay finite near 1.8e308, README with every chosen value.

## Changelog: v2 (10 features)
1. Structural-formula clicker with both Kekulé structures; clicking a double bond is a resonance hit (+10%).
2. Ring Fusion board in the Lab, with route perks and coronene as the goal.
3. Coronene crystals and the Lattice.
4. Lab notebook storyline (prologue, six chapters, epilogue).
5. Reaction bench with five real benzene reactions and a Daniel Catalyst upgrade.
6. Exam papers with grades and permanent rewards.
7. Automation robots and machine load.
8. Achievement tree with branch bonuses.
9. Progress rail (prestige, rings, ascend, next goal with ETA) and a stats dashboard.
10. Hand-drawn line icon set replacing every emoji, new fonts, and a fix for the hidden top row of Stats on phones.

## Changelog: v2.1

- Fixed: the background glow repeated below the first screen and drew a seam. It is now one fixed backdrop.
- Fixed: fast repeated taps on a buy button sometimes did nothing. The button's text is redrawn several times a second, and a press that began on text that got replaced never became a click. Clicks now always land on the button itself, and taps no longer wait for a double-tap zoom.
- Fixed: the "Benzene C6H6" label sat left of centre because the hidden "resonance +10%" note took up space beside it. The note now floats above the label.
- New: Settings > "Spin the molecule when you click". Each click adds spin, friction slows it, then it eases forward to rest at the next symmetric angle (60° for benzene and coronene). Atom letters stay upright, and resonance hits still line up while it turns.
- Changed: the progress rail and the prestige box both showed the same prestige bar. They are now one Progress card: prestige bar and button, ring hexes, ascend pips and button, and the next goal.
- New: `debug.html`, a developer kit. It loads `index.html` and the same `js/` files (no copy of the game), then adds a DEV panel: add or set benzene, eyes, bamboo, rings and crystals; fill the prestige bar, prestige ×1/×5/to ascend, ascend ×1/×5; game speed 1×–1000×; skip 1 minute to 1 day using the real tick; +10/+100 of every item, max Daniel, all achievements, all notebook pages, spawn a golden benzene, clear a takeover; back up and restore, and edit the save as JSON. It uses the same save as the normal page, so back up first. It needs a web server (GitHub Pages works); opening it straight from a file will not.

## Changelog: v2.2 (tester report)

- Fixed: Paper 1 could not be started right after an ascend (no clicks, no income, first Cursor costs 15). Paper 1 now starts with enough benzene for one Cursor. It does not count toward the target.
- Fixed: line icons had no default size, so inside dialogs they drew as large as the dialog (the help and prestige dialogs grew taller than the screen). Icons now default to text size, and long dialogs scroll inside while their buttons stay in view.
- Fixed: reaction-bench boosts crossed the exam boundary both ways. A paper now starts with an empty bench, your regular bench comes back afterwards with its timers paused, and reactions made during the paper stay in the paper. The start dialog says so.
- Fixed: toasts in the corner caught clicks, so a click on a robot switch or Lattice button under a toast did nothing (keyboard still worked). Toasts now let clicks through, and robot switches are updated in place instead of being redrawn.
- Fixed: the Ascend toast left out crystals.
- Fixed: Auto-fuse could lose a completed route when a later ascension fused less (for example Nucleation's pre-fused naphthalene only). A completed route is kept until another completed route replaces it; an unfinished one is replaced only by a longer one. The Lab shows the saved route ("Coronene, 6/6 rings fused") with a Forget button.
- Changed: Store auto-buy and Daniel auto-buy start switched off when unlocked.
- New: next goal starts with "Buy your first Cursor", then points to 10 Cursors for the ×2 milestone.
- New: the fusion board marks hexagons that fuse alone (dashed) and ones that need a partner (dotted). After you pick one, its valid partners glow and the side panel names what they make.
- New: each active bench product shows its real effect at its yield (for example "Aniline 71%: +44% bps, +133% per click"). Reduction warns that it ends your Nitrobenzene boost as soon as it starts.

## Changelog: v3 (player-view plan, all six designs)
1. **Building scenes.** Every building fills its own scene in the Store as you buy: cursors orbit a ring, T-shirts hang on rails, iPads stack, blocks become a build, integrals fill blackboards, formulas grow a honeycomb, and the four new buildings line up as hoods, columns, plants and tanks. Scenes grow a step at each star. Settings > Compact store hides them.
2. **Four new buildings** (names are placeholders to rename): Fume Hood, Distillation Column, Cracking Plant, Aromatics Refinery. **Stars** at 25, 50, 100, 150 and 200 copies give that building ×1.2 each, on top of the old ×2 every 10.
3. **Lab orders.** Every 3 to 4 minutes a 45-second order appears under the benzene (make benzene, buy copies, land resonance hits, catch a golden). Rewards: bps ×3 for 30 s, or a ring shard; 3 shards make a ring.
4. **Ascend head start.** Ascending keeps ⌊n/10⌋ copies of every building.
5. **Notebook chapters VII to IX** (Running out of room, Orders, The machines' side), +1% bps each like the others.
6. **Small things.** A "Next building / Next star" line in the Store, a "While you were away" card that previews what your benzene can grow, and scene themes (Wood bench, Steel lab, Glassware) unlocked by finished award branches.

Balance (bot that clicks 5/s and buys best value, no fusion or pandas): prestige requirement raised from 100 T to 1 Qa and the takeover threshold from 200 T to 2 Qa. New buildings arrive at about 6, 9, 12 and 18 min; first prestige about 33 min (v2.2: 64 min with a 58-min gap of no new unlocks); one ascension about 6.8 h (v2.2: 6.7 h); first prestige after ascending about 26 min (was about 52).

## Changelog: v3.1 (scene feedback)
- Scenes sit between the building text and the buy button and take the row's full height (240×96 drawing). On narrow screens they drop under the text at full width. This follows the Store's own width (container query), not the window's.
- Cursors sit on three flat circular orbits. Settings > "Cursors orbit the ring" makes the orbits turn (off by default, off under Reduce motion).
- Display cap: a scene draws every copy up to 30, then $\mathrm{shown}(n) = \min\left(60,\ \mathrm{round}(60 - 900/n)\right)$ pictures, so it keeps growing a little but never past 60. Stars recolour the pictures (teal at 2 to 3 stars, gold at 4 to 5), so a full scene still shows progress. A scene only redraws when that picture count or its stars change.

## Changelog: v3.2 (debug.html for v3, released together with v3.3)
- The dev kit already loaded the v3 scripts and its old buttons cover the new buildings, the 1 Qa prestige requirement and the ascend head start, because they call the engine.
- New "v3" section: set every building to a count, jump each building to its next star, open a lab order, finish it, let it run out, add a ring shard, and preview the "Welcome back" card for 1 h or 8 h away.
- The readout also shows stars owned, ring shards, the current or next order, and the takeover threshold.

## Changelog: v3.3 (spin, Lab pictures, Daniel store, balance)
- **Spin:** a fused molecule turns about the centre of its carbon skeleton, and comes to rest at its own rotation symmetry ($360^\circ/n$ for $n$-fold symmetry: benzene and coronene 60°, triphenylene 120°, naphthalene, anthracene, pyrene and perylene 180°, the rest 360°), always forward, never back. With spin on, the drawing gets a square box so nothing is cut off while it turns.
- **Lab perk pictures:** bigger (84×64), thin even lines, and the ring that step added is highlighted, with the formula beside the name.
- **Daniel store:** four new boosters for the v3 buildings (Safety Goggles, Reflux Condenser, Zeolite, Pipeline), and "Daniel" dropped from every upgrade name. Tier $k$ now costs $k$ times the listed price.
- **Balance** (bot: 5 clicks/s, best-value buys, buys every Daniel tier it can afford, auto-fuses to coronene, buys red panda items; no orders, bench or achievements, so a real player is somewhat faster):
  - every 10 copies: ×2 → ×1.6; prestige goal $10^{13} \cdot 1.8^{p} \cdot 6^{a}$ (was $10^{15} \cdot 1.6^{p}$), where $p$ is prestiges this ascension and $a$ is ascensions done; takeover at 20 T.
  - Why: with ×2 per 10 copies and ×1.12 cost per copy, output grows like (benzene spent)$^{0.61}$, so a 1.6× higher goal took only about 20% longer, and 1-eye Daniel tiers (×$(1+k^2)$ each) piled up to 130 tiers by prestige 25. With ×1.6 it is about $X^{0.41}$.
  - Result: first ascension 52 min → 3.4 h; prestiges after the 5th 1 min apart → 3 to 10 min; ascensions 2 to 5 take 60, 140, 277 and 345 min (were about 20 min each).
  - Benzene Formula is not overpowered: it makes 6% of base bps at the first prestige and 1 to 2% later. The top building leads, as it should (Aromatics Refinery 44 to 65%).

## Changelog: v3.4 (cursor shells, help button, tester round)
- **Cursor scene:** five flat shells, each with smaller cursors than the one inside it (scale 0.8 down to 0.38), so up to 187 fit. Cursors get their own cap: every copy up to 60, then $187 - 127 \cdot 60/n$. With "Cursors orbit the ring" on, the inner shell turns once every $6\sqrt{1 + n/25}$ seconds (6 s for 1 cursor, 18 s for 200), and each outer shell is slower and alternates direction.
- **How to play button:** the "?" is centred in its circle (the button now centres its icon).
- **Tester (Dots) v3 review, checked against the code:**
  - Starting an exam really did delete an open lab order (the run reset cleared it). It is now put aside with the rest of the run and comes back paused, with the time it had left.
  - The Ascend dialog lists the buildings you keep (a tenth of each, rounded down), with a note that buying more first keeps more.
  - The away card rows are alternatives (each is worked out from your whole balance), so the card now says "Choose one of these".
  - The first lab order of a save gets 45 s extra, and resonance-hit orders get 60 s instead of 45 s.

## Changelog: v4 (Batch 1 of the v4 plan)
- **Building upgrades:** 50 one-time upgrades (5 per building) above the Store, ×1.25 each, reset on prestige.
- **Payback time** on every Store row and upgrade, a **best buy** tag, and a **Smart buy** button (B).
- **Aromatics Refinery** costs 60B instead of 200B, so the first run reaches it.
- **Overflow eyes** and a prestige preview; **+2% bps per prestige** this ascension.
- **Rebalance:** first prestige goal 400T (was 10T) and takeover at 800T, so the bot's first run (~36 min) and first ascension (~115 min) match v3.4 with upgrades in.
- **Rare golden benzene:** Sextet, Kekulé flip and Ring storm.
- **Lab orders:** no-shopping, buy an upgrade, start a reaction, catch two golden benzene.
- **News line** under the counter (50 lines), a short **lab report** on the away card, and **Smart buy now** there once auto-buy is unlocked.
- **Scenes react** to golden boosts, takeovers and new stars; tap a scene for its quote. A **number wave** the first time you reach each new number name.
- **Tab title alerts** in the background, **hotkeys** (1–0 buy, Shift buys 10, B, G, [ and ]).
- **Install as an app:** web manifest and icons.
- **Developer kit:** Balance lab (bot plays one ascension, flags any source over 50%) and v4 test buttons.
- **Tests:** saves from four older versions, upgrade/payback/smart buy/overflow/golden/order tests, a bot run; plus the real-browser check.

## Changelog: v4 Batch 2 (chemistry)
- **Clar sextets:** the Lab computes your molecule's Clar number (most rings you can circle, no shared carbon, the rest still a perfect matching) and draws the circles. +8% bps per sextet past the first (triphenylene and coronene: 3).
- **Hückel bench:** build C<sub>n</sub>H<sub>n</sub> rings with a charge. Flat with $4n+2$ π electrons: aromatic, +1% bps forever each (10 to find). Flat with $4n$: antiaromatic, −20% bps for 60 s. Cyclooctatetraene folds into a tub and [10]annulene is too crowded to be flat, so both are non-aromatic.
- **Second substitution:** put a second group on toluene, nitrobenzene, chlorobenzene or benzenesulfonic acid. CH₃ and Cl direct ortho/para, NO₂ and SO₃H direct meta. The main product gives +30% bps for 10 min (scaled by yield), a side product +5%.
- **Long syntheses:** aspirin, ferrocene, nylon-6,6, Kevlar and graphene take 1 to 8 real hours (they run while the game is closed) and give permanent rewards.
- **Building synergies** (every 10 copies of a partner building: +1%), **three more snacks** (lemon tea, instant noodles, pineapple bun), **Daniel builds A/B** and one full refund per ascension.
- **Chemist cards:** Faraday, Mitscherlich, Kekulé, Lonsdale, Pauling, Hückel and Clar, +1% bps each.
- **Resonance streak:** resonance hits one or two 0.5 s beats apart build a streak, +5% click power each, up to ×2. A gold ring pulses on the beat.
- **Machine sabotage:** tap the red sparks during a takeover; each cuts the steal by 10 points (up to 4).
- **Undo** for 5 s after any purchase, **number styles** (short, scientific, engineering, 萬/億), **save history** (last 5 hourly saves in Settings), **records** in Stats, and a **scene budget** that pauses scene motion if the game drops below 50 fps.
- **Rebalance:** prestige goals grow ×2.2 per prestige (was ×1.8). The bot that uses every chemistry system ascends in ~97 min; one that ignores them in ~136 min.

## Changelog: v4 Batch 3 (endgame)
- **Spin fix:** molecules with no rotation symmetry (phenanthrene, benzo[e]pyrene C<sub>20</sub>H<sub>12</sub>, benzo[ghi]perylene) now turn about the centre of their smallest enclosing circle, so they stay in place. Every molecule has a test and a real-Chrome check that the pivot is the middle of the picture.
- **Ascension rules:** from the second ascension on, the Ascend window offers three rules (Inflation, Quiet lab, Closed book, Practical, Machines everywhere, Thin ring). Play the next ascension under one for +1 to +3 extra bamboo when it ends. A chip shows the rule in play.
- **Spectrum puzzles:** a simplified ¹H NMR spectrum (one line per set of equivalent H, with its H count) of a xylene, dichlorobenzene or trimethylbenzene. Name the isomer for a ring shard; 5 min cooldown (2 min after a miss).
- **Circumcoronene:** the Lattice node opens 12 outer hexagons around coronene (1 ring each). A spot is allowed only if the molecule still has a Kekulé structure (found with a bipartite matching), so some spots need a partner. Fusion bonus past coronene is $16 \cdot C/24$, so circumcoronene C<sub>54</sub>H<sub>18</sub> gives ×36 and 2 extra crystals.
- **Heated reactions:** starting a bench reaction opens a hold-to-heat bar; the share of 6 s the needle stays in the green band sets the yield (catalyst widens the band). "Just run it" keeps the old random yield.
- **Lab wall:** 12 pieces of glassware, posters and plants appear above the Store as long-term goals are met.
- **Chapters X to XII,** with a one-time choice in chapter XII (Notes tab) that picks its last page.
- **Phone:** the tabs sit on the bottom edge; settings for vibration on golden benzene and stars (Android) and a colour-safe palette (blue/orange in place of green/red).

## Changelog: v4.3 (review fixes from SKY and Dots)
- **Spin:** molecules with no rotation symmetry turn about the centre of their central hexagon. The offline cache now loads the network copy first and reloads once when a new version takes over, so an update shows on the next visit instead of the one after.
- **Snacks:** instant noodles are a plain +25% per click, always on (a click-triggered click buff was pointless). The other snacks say they last 30 s after your last click; "reset on prestige" is gone.
- **Exams:** resonance hits, golden benzene and reactions made inside a paper no longer count toward the paused normal-run lab order.
- **Copy:** Help explains the fusion bonus past coronene ($16 \cdot C/24$, so circumcoronene ×36) and lists every golden benzene outcome; Daniel tiers show ×(1+k²); benzo[e]pyrene's perk quotes the real ×2.2; "The red pandas want"; order timers read 1:00; the takeover line reads "Stolen so far: X. Tap sparks to slow the theft."
- **Heat bar:** new instructions, a Target label and hatched zone that don't rely on colour, and a Cancel button.
- **Stars:** the floating star text is gone (the gold outline and the toast stay).

## Changelog: v5 Batch 1 (pacing and phone)
From the v5 plan. A bot played 14 ascensions on v4.3 and found long ascensions from the 7th on, and the real-Chrome check found a 9-tab phone bar that ran off the screen.
- **Softer goal after ascension 6:** prestige goals are $R_0 \cdot 6^{\min(a,6)} \cdot 3^{\max(0,a-6)}$ (was $6^a$). Bot without rule cards: ascensions 9 to 12 went from 181/297/330/577 min to 101/96/115/143 min.
- **Circumcoronene node 6 crystals** (was 10).
- **Ring bank:** once the board is full (coronene, or circumcoronene after its node), each spare ring is +1% bps until ascend, up to 50 rings.
- **Balance lab for many ascensions** in debug.html (Ascensions box): a bar and a row per ascension with crystals and rings left unspent. `BZ.Sim` takes `ascensions`.
- **Phone tab bar:** Store, Daniel, Lab, Exams and More; Panda, Notes, Awards, Stats and Settings open from the More sheet, which carries their dots.
- **Toast queue:** at most 2 toasts on screen; the same title merges into one with a ×N count.
- **Lab sub-tabs:** Fusion, Bench, Hückel, Syntheses and Spectra, one section at a time, only for sections you have unlocked.
- **Store on a phone:** the store hint starts folded, and scenes show as a strip that opens on the first tap.
- **Movable clicker button:** long-press the phone clicker button to move it; it snaps to the nearer bottom corner.
- **Number wave** is now a banner under the top bar instead of running across Store rows.
- Not in this batch: bulk prestige (SKY: only behind a third reset layer, planned for later).

## Changelog: v5 Batch 2 (chemistry and crystals)
- **Reagent plants:** reactions and the second substitution use one unit of reagent instead of 20% of your bank. Ammonia (Haber), nitric acid (Ostwald, uses NH₃), contact (SO₃) and chlor-alkali (Cl₂) plants make them over time, also while you are away. Level 1 is free; level $L \to L+1$ costs $0.02 \cdot R \cdot 4^{L-1}$ of the current prestige goal $R$. Kept forever.
- **N rings:** in Fusion, Place N swaps a CH for nitrogen (1 NH₃ each, at most 2, +8% bps each until ascend). An N can't sit on a carbon shared by two rings (that would be the quinolizinium cation). Names (pyridine, the diazines, quinoline, isoquinoline, quinoxaline, quinazoline, cinnoline, phthalazine, acridine, phenazine, phenanthridine, 1,10-phenanthroline) come from `tests/aza_table.py`, which builds every placement with RDKit; others get "aza"/"diaza" names.
- **Hückel bench:** one ring atom can be N, NH, O or S: pyridine, pyrrole, furan, thiophene and the pyrylium cation are aromatic finds (15 in all), 2H-pyran is not aromatic. A calorimeter measures benzene's resonance energy, $3 \times 120 - 208 = 152$ kJ/mol (+1% bps).
- **Azo dyes:** diazotise aniline (1 HNO₃), then couple within 60 s with phenol, N,N-dimethylaniline or 2-naphthol: 4-hydroxyazobenzene, butter yellow, Sudan I. A new dye is +2% bps forever and a scene colour in Settings; another batch is +10% bps for 5 min.
- **Lattice second row** (opens with 5 first-row nodes): High pressure, Nitrogen doping, Seed crystal, Twinning, and Annealing (+5% bps per level, cost $2 + \ell$).
- **Molecule gallery** on the Awards tab, **Download file / Open file** for saves, and three bench pages in the notebook.
- `tests/chem_check.py` checks every formula, aromaticity, balanced equation and the aza name table against RDKit, and runs in CI. Bot (no rule cards, 14 ascensions): 22.6 h on main, 20.3 h here, with crystals spent instead of piling up.

## Changelog: v5 Batch 3 (graphene and the world)
- **Circumcircumcoronene:** the Lattice node Circumcircumcoronene (12 crystals) opens a third ring of 18 hexagons, to C₉₆H₂₄ (37 hexagons, +3 crystals on ascend), and starts every ascension with circumcoronene already fused. The series $\mathrm{C}_{6n^2}\mathrm{H}_{6n}$ has $3n^2-3n+1$ hexagons and $\mathrm{H}/\mathrm{C} = 1/n$.
- **Graphene tiles (third reset layer):** with C₉₆H₂₄ fused and 5 ascensions since your last tile, lay it down as a tile: bps $\times 2$ per tile forever and +3 crystals. It resets everything an ascend does plus bamboo, red pandas and the ascension count; goals drop back by 2 ascensions; the Lattice and crystals stay. Tiles join edge to edge into one sheet (C₁₈₄H₃₈, C₂₇₂H₅₂, …, C₅₈₂H₆₆ at 7 tiles) whose $\mathrm{H}/\mathrm{C}$ falls toward 0. The tile order is chosen so every sheet along the way has a Kekulé structure.
- **Bulk prestige** (only after your first tile): Take all takes every prestige goal the run already passes, up to the ascension point.
- **π-stacking** now counts every crystal up to 60, then $60 + 2\sqrt{c-60}$, because the bigger board hands out crystals much faster.
- **Chapters XIII to XV** (no bonus): the third ring, the sheet, graphene.
- **Seasonal skins** (Settings > Seasonal skin, Auto/Off/pick): Lunar New Year, Mid-Autumn, December (the cursors' inner orbit becomes Kekulé's snake biting its tail) and April (DSE season).
- **Language:** Japanese and Traditional Chinese for the screen's fixed text, settings, Lab sub-tabs and the main dialogs. The notebook, news, help and most messages are still English.
- `tests/chem_check.py` now also checks the series for $n = 1$ to $4$ and the 1 to 3 tile sheets with RDKit, every sheet up to 37 tiles for overlaps and a Kekulé structure, and the festival days with `lunardate`. Bot (no rule cards): first tile at 35.8 h, then 41.2, 47.1, 56.7, 75 and 112.2 h; the 19 ascensions before the first tile take 25 to 237 min each.

## Changelog: v5.4 (guides and wiki)
- **First-unlock guides:** the first time a system opens (first building, golden benzene, Lab orders, prestige, Daniel store, fusion, bench, plants, N rings, Hückel, NMR, dyes, syntheses, cards, ascend and rule cards, red pandas, takeovers, exams, crystals and the Lattice, outer rings, graphene tiles, notebook), a small card says what it is and what to do. Got it hides it for good; Read more opens its wiki page. Older saves start with guides for what they already have marked as seen.
- **Wiki** (book button next to How to play): a page for every system with the real formulas, costs and unlock conditions, a contents list and search. Every number is read from `js/config.js`, and `tests/engine.test.js` checks the formulas against the engine and rebuilds the wiki with changed constants to make sure nothing is typed in by hand.
- Wiki titles, buttons and the guide card's labels are in Japanese and Traditional Chinese too; the page text and guide text are English.

## Changelog: v5.6.1 (Dots's retest)

- The spectrum puzzle now reads fully in 日本語 and 繁體中文: the question, the hint, the hydrogen counts under each drawing, the answer review and the drawing labels.
- The fusion board's labels (Fused, Can fuse on its own, Needs a partner hexagon) and its status lines are translated too, and pictures' own labels are now translated by the page.
- The 繁體中文 name of the game is now **苯環工坊** (title bar, browser tab and save-file messages). The browser tab's title is translated too.
- The Lab intro gives both prices: up to coronene the $k$-th fusion costs $k$ rings; past coronene each new hexagon costs 1 ring. A Fuse button you can't afford says "Need 1 more ring" (or "Need 2 more rings").

## Changelog: v5.6 (full Japanese and Chinese)

- **Everything is translated** into 日本語 and 繁體中文: the notebook story, news ticker, wiki pages, How to play, building quotes, upgrade names, achievements, pop-ups and the small lines. Chemical names, formulas and people's names stay as they are.
- **How it works:** `js/i18n.js` translates the page as it is drawn. Each block of text (with its bold and small tags) is looked up with every number, time and formula swapped for `{0}`, `{1}`..., so one line covers every number it can show, and a translation can put the numbers in its own order. The tables are `js/lang/ja.js` and `js/lang/zh.js` (1,331 lines each).
- Changing the language from Japanese or Chinese reloads the page (your save is written first).
- Tests: every translation keeps its tags and `{n}` slots; every notebook page, news line, achievement and building is translated; the browser check looks for English sentences on five tabs in both languages.

## Changelog: v5.5 (review fixes)
From SKY's v5 review and Dots's v5 playtest.
- **Fusion blocker fixed:** picking a hexagon at 7/19 or 19/37 now always shows the Fuse button (the "ring complete" message used to take its place). The preview uses the engine's bonus, so C₆₀ shows ×40, not ×100.
- **Auto-buy:** the Heated Cursor buys buildings; the Paper 2 robot now buys building **upgrades** instead (they used to do nearly the same job). **Smart buy** opens with your first prestige.
- **Desktop layout:** the left column scrolls on its own, so Prestige, Ascend and the graphene tile row are always in reach; on short screens the big benzene shrinks.
- **Spectrum puzzles:** a Hint button draws each choice with its hydrogens coloured by kind (one colour = one line), and after each answer a review shows which hydrogens make which line. The wiki explains the method. The symmetry classes are worked out from the name and tested against every spectrum.
- **Reagent plants:** the list no longer rebuilds 10 times a second (that ate clicks), and a second button buys every level you can afford at once. Reaction cards say **In-game cost** and **Real chemistry** separately.
- **Resonance:** during a streak, each click says On the beat, Too early, Too late or Missed the double bond.
- **Less text, key numbers highlighted:** store rows, Daniel tiers, plant levels, MAX badges, shorter Lab lines.
- **Wiki formulas in LaTeX:** typeset by KaTeX (vendored in `vendor/katex`, MIT), loaded when the wiki opens; the tests typeset all of them.
- **Japanese and Traditional Chinese:** rewritten to read naturally (Japanese katakana share 41% → about 17%), and now cover the store, progress panel, main Lab lines, the first-unlock guides and times. The notebook story, news ticker, wiki pages and How to play are still English.
- Unlock tips now sit at the top right on desktop, away from the Progress panel.

## Changelog: v6 Batch 1 (your own sounds)
- **Sound system** (`js/sound.js`): 24 sound events in 5 groups (Clicks, Store, Rewards, Big moments, Alerts). Loudness is $v = v_{\text{event}} \times v_{\text{group}} \times v_{\text{all}}$, each from 0 to 1. A sound plays at most 6 copies at once and can't restart within 30 ms, so fast clicking never crackles. Sound pauses in a hidden tab and starts after the first tap.
- **Built-in sounds** are made in code with the Web Audio API (glass taps, a pipette drop, chimes, bubbles, bells, an alarm), so there are no audio files to download or license. New games still start with sound off.
- **Your own files:** any event can use an mp3, ogg, wav or m4a file, up to 2 MB each and 30 MB in total; only the first 10 s plays. Files are test-played when added and kept in IndexedDB on this device (the save only holds volumes and which source each event uses, so Export save doesn't carry the files).
- **Settings in sections:** General, Sound and Save fold open and shut. A speaker button in the top bar and the M key turn sound on or off. Reset all sounds puts everything back.
- Sound guide card, wiki page and Japanese / Traditional Chinese text. Engine tests cover the event list, loudness, saves, file limits and translations; the browser check adds a real file, reloads and checks it is still there.

## Changelog: v6 Batch 2 (sounds you can play with)
- **Molecule chords:** fusing plays the molecule's own chord. Its Hückel levels are $E_k = \alpha + x_k\beta$ with $x_k$ the eigenvalues of the carbon adjacency matrix (Jacobi method in `js/sound.js`); each distinct bonding level $x_k > 0$ is one note, $(3 - x_k) \times 7$ semitones above C3, snapped to the major pentatonic scale. An N adds $h = 0.5$ on the diagonal. Tests check the $\pi$ energies against the textbook values (benzene $8\beta$, naphthalene $13.683\beta$, coronene $34.572\beta$) and that anthracene and phenanthrene sound different.
- **Beat tick:** a 25th sound event, off by default: a soft tick on each 0.5 s beat while a resonance streak runs.
- **More for a sound (⋯):** use your own file, record up to 2 s with the microphone, a pitch spread of up to ±10% per play, and start/end trim with a waveform.
- **Music:** one looping track of your own (up to 15 MB), with its own slider, ducked for 1.5 s under big moments.
- **Export sounds / Import sounds:** every file and slider in one `.bzsound` file, to move them to another device.

## Changelog: v6 Batch 3 (less clutter)
- **Next line:** the line under the counter now names something you can do right now (fuse, buy a Lattice node, a spectrum puzzle, a full reagent plant, ascend, lay a tile) before the next thing to save up for, and a tap opens the right Lab section. It can be switched off.
- **Simple view:** hides flavour quotes, the news line, tab explanations, finished syntheses and the dye list once every dye is made. Nothing is removed.
- **Save picture** (Stats): a 1200 × 630 PNG of your molecule, formula, prestiges, ascensions, tiles, bps and play time.
- **Phone pass:** the browser check now opens every Lab section at 390 px and fails on anything wider than the screen; the phone mini counter uses short numbers (665 K).

