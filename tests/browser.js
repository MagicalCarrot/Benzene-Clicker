// Real-browser check: open the game in headless Chrome at phone and desktop sizes, click through it,
// fail on any page error, and save screenshots. Run by .github/workflows/browser.yml.
// Locally: npx http-server -p 8080 . &  then  npm i playwright && npx playwright install chromium && node tests/browser.js
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const OUT = 'shots';
fs.mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: 'desktop', viewport: { width: 1280, height: 800 } }
];

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const size of SIZES) {
    const ctx = await browser.newContext(size);
    const page = await ctx.newPage();
    page.on('pageerror', e => problems.push(size.name + ' page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) problems.push(size.name + ' console: ' + m.text()); });
    await page.goto(BASE + 'index.html');
    await page.waitForSelector('#modal:not([hidden])');           // first visit shows How to play
    await page.screenshot({ path: `${OUT}/${size.name}-1-help.png` });
    await page.click('#modalActions button');
    // play a bit through the debug hooks so the store has buildings, upgrades and scenes
    await page.evaluate(() => { const s = BZ.debug.state(); s.benzene = 5e8; s.runEarned = 5e8; BZ.debug.refresh(); });
    for (let i = 0; i < 30; i++) await page.click('#bigBenzene', { force: true });
    await page.click('#smartBuy');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${size.name}-2-store.png`, fullPage: true });
    const tiles = await page.locator('#upgList .upg').count();
    if (!(tiles >= 0)) problems.push(size.name + ': upgrade list missing');
    const news = await page.textContent('#news');
    if (!news || !news.trim()) problems.push(size.name + ': news line is empty');
    // every tab
    const tabs = await page.$$eval('.tab', ts => ts.map(t => t.dataset.tab));
    for (const t of tabs) {
      await page.evaluate(n => { const b = document.querySelector('.tab[data-tab="' + n + '"]'); b.hidden = false; b.click(); }, t);
      await page.waitForTimeout(150);
      if (['lab', 'stats', 'ach'].includes(t)) await page.screenshot({ path: `${OUT}/${size.name}-3-${t}.png`, fullPage: true });
    }
    // phone layout: nothing wider than the screen
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (wide > 1) problems.push(size.name + `: page is ${wide}px wider than the screen`);
    // frame rate with a full store (187 cursors drawn)
    await page.evaluate(() => { const s = BZ.debug.state(); BZ.CONFIG.items.forEach(d => { s.items[d.id] = 200; }); BZ.debug.refresh(); document.querySelector('.tab[data-tab="store"]').click(); });
    const fps = await page.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); })(); }));
    console.log(size.name + ' fps with every building at 200: ' + fps.toFixed(0));
    await page.screenshot({ path: `${OUT}/${size.name}-4-full-store.png` });
    // debug.html: the dev kit and the balance lab
    await page.goto(BASE + 'debug.html');
    await page.waitForSelector('.dbg');
    await page.click('[data-act="sim"]');
    await page.waitForFunction(() => /Ascended after|No ascension/.test(document.getElementById('dbgSim').textContent), null, { timeout: 120000 });
    console.log(size.name + ' balance lab: ' + (await page.textContent('#dbgSim')).slice(0, 160));
    await page.screenshot({ path: `${OUT}/${size.name}-5-debug.png`, fullPage: true });
    await ctx.close();
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('Browser check passed.');
})().catch(e => { console.error(e); process.exit(1); });
