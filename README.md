# Benzene-Clicker
A benzene-themed incremental game, inspired by Cookie Clicker, originally designed by [@BillyLawistaken](https://github.com/BillyLawistaken)
.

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
- `debug.html`, `js/debug.js`, `css/debug.css`: the developer kit.
- `tests/engine.test.js`: run `node tests/engine.test.js` (no dependencies). `tests/saves/`: saves made by v1, v2.2, v3.0 and v3.4, loaded by the tests.
- `tests/browser.js` + `.github/workflows/browser.yml`: opens the game in headless Chrome at phone and desktop sizes on every push and saves screenshots.
