# Benzene-Clicker
A benzene-themed incremental game, originally made by BillyLaw.

Play it by opening `index.html` in any browser (no build step, no internet needed), or on GitHub Pages once it is turned on.

## How it plays
- **Click the benzene** and buy items in the **Store** (Cursor → Benzene Formula, plus Cola). Every 10 copies of an item double its output.
- **Golden benzene** appears now and then: a click frenzy (+50% of bps per click for 10s) or a surge (+200% bps for 20s). Press **G** to grab one.
- **Prestige** at 100T benzene earned in a run (×1.6 each time) for 👁️ eyes → **Daniel store** (kept through prestige, lost on ascend).
- **Ascend** after 25 prestiges for 🎋 bamboo (4, +1 per 5 prestiges above 25, counted up to 65) → **Red Panda store** (kept forever).
- **Machinery takeover**: with a torch, reaching 200T benzene makes your machines rebel. Destroy them quickly to get 125% / 120% / 105% back.
- 47 achievements (+0.5% bps each) and 8 secret ones (+10% bps each).

Saves go to `localStorage` every 10 seconds, with a backup copy and export/import in Settings.

## Files
- `js/config.js`: every number in the game, in one place.
- `js/engine.js`: game logic (no DOM). `js/achievements.js`: the 55 achievements.
- `js/ui.js`, `css/style.css`, `index.html`: the interface. `sw.js`: offline cache.
- `tests/engine.test.js`: run `node tests/engine.test.js` (no dependencies).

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
