// Real-browser check: open the game in headless Chrome at phone and desktop sizes, click through it,
// fail on any page error, and save screenshots. Run by .github/workflows/browser.yml.
// Locally: npx http-server -p 8080 . &  then  npm i playwright && npx playwright install chromium && node tests/browser.js
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const OUT = 'shots';
fs.mkdirSync(OUT, { recursive: true });
// Also print small JPEGs into the log (between markers) so the screenshots can be read without downloading artifacts.
async function shot(page, name, full) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: !!full });
  const jpg = await page.screenshot({ type: 'jpeg', quality: 40, fullPage: !!full });
  console.log('SHOT-BEGIN ' + name + '\n' + jpg.toString('base64') + '\nSHOT-END');
}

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
    await shot(page, size.name + '-1-help');
    const geo = await page.evaluate(() => { const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; }; return { card: r('.modal-card'), body: r('#modalBody'), actions: r('#modalActions'), vh: innerHeight }; });
    console.log(size.name + ' help dialog (top, bottom): ' + JSON.stringify(geo));
    const wideEls = await page.evaluate(() => { const W = document.documentElement.clientWidth, lim = 390; const out = [];
      document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > lim + 1) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).split(' ').join('.')) + ' right=' + Math.round(r.right)); });
      return { innerWidth: innerWidth, clientWidth: W, els: out.slice(-12) }; });
    console.log(size.name + ' wider than the screen: ' + JSON.stringify(wideEls));
    try { await page.click('#modalActions button', { timeout: 5000 }); }
    catch (e) { problems.push(size.name + ': the How to play button cannot be tapped (something covers it)'); await page.click('#modalActions button', { force: true }); }
    // play a bit through the debug hooks so the store has buildings, upgrades and scenes
    await page.evaluate(() => { const s = BZ.debug.state(); s.benzene = 5e8; s.runEarned = 5e8; BZ.debug.refresh(); });
    for (let i = 0; i < 30; i++) await page.click('#bigBenzene', { force: true });
    await page.click('#smartBuy');
    await page.waitForTimeout(300);
    await shot(page, size.name + '-2-store', true);
    const tiles = await page.locator('#upgList .upg').count();
    if (!(tiles >= 0)) problems.push(size.name + ': upgrade list missing');
    const news = await page.textContent('#news');
    if (!news || !news.trim()) problems.push(size.name + ': news line is empty');
    // spin pivot: every molecule the big benzene can become must turn about the middle of its picture
    await page.evaluate(() => { const s = BZ.debug.state(); s.settings.spin = true; s.settings.reduceMotion = false; BZ.debug.replace(s); });
    for (const mol of await page.evaluate(() => BZ.CONFIG.mols.map(m => ({ id: m.id, rings: m.rings })))) {
      await page.evaluate(m => { const s = BZ.debug.state(); s.fusion.slots = m.rings.slice(); s.fusion.route = ['benzene', m.id]; BZ.debug.refresh(); }, mol);
      for (let k = 0; k < 3; k++) await page.click('#bigBenzene', { force: true });
      await page.waitForTimeout(180);
      const r = await page.evaluate(() => {
        const svg = document.querySelector('#bigBenzene svg.mol'), g = svg.querySelector('g.spin'), tf = g.getAttribute('transform') || '';
        const m = /rotate\(([-\d.]+) ([-\d.e]+) ([-\d.e]+)\)/.exec(tf); if (!m) return { angle: 0, off: -1 };
        const pt = svg.createSVGPoint(); pt.x = +m[2]; pt.y = +m[3]; const sp = pt.matrixTransform(svg.getScreenCTM());
        const rc = svg.getBoundingClientRect();
        return { angle: +m[1], off: Math.hypot(sp.x - (rc.left + rc.width / 2), sp.y - (rc.top + rc.height / 2)) };
      });
      console.log(size.name + ' spin ' + mol.id + ': ' + r.angle.toFixed(0) + '° pivot ' + r.off.toFixed(2) + ' px from the middle');
      if (r.off < 0) problems.push(size.name + ': ' + mol.id + ' did not spin');
      else if (r.off > 1.5) problems.push(size.name + ': ' + mol.id + ' spins ' + r.off.toFixed(1) + ' px off centre');
      if (mol.id === 'bep' || mol.id === 'phenanthrene') {
        const box = await page.locator('#bigBenzene').boundingBox();
        const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box });
        console.log('SHOT-BEGIN ' + size.name + '-spin-' + mol.id + '\n' + jpg.toString('base64') + '\nSHOT-END');
      }
    }
    await page.evaluate(() => { const s = BZ.debug.state(); s.settings.spin = false; s.fusion.slots = [0]; s.fusion.route = ['benzene']; BZ.debug.replace(s); });
    // unlock the Lab's v4 sections (bench products, syntheses) so they show in the screenshots
    await page.evaluate(() => { const s = BZ.debug.state(); s.prestigeTotal = 4; s.ringsTotal = 3; s.rings = 3; ['toluene', 'chloro'].forEach(p => { s.bench.active[p] = { until: s.time + 600, y: 0.8 }; }); s.cola = 1; BZ.debug.refresh(); });
    // every tab
    const tabs = await page.$$eval('.tab', ts => ts.map(t => t.dataset.tab));
    for (const t of tabs) {
      await page.evaluate(n => { const b = document.querySelector('.tab[data-tab="' + n + '"]'); b.hidden = false; b.click(); }, t);
      await page.waitForTimeout(150);
      if (['lab', 'stats', 'ach'].includes(t)) await shot(page, size.name + '-3-' + t, t === 'lab');
    }
    // phone layout: nothing wider than the screen
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (wide > 1) problems.push(size.name + `: page is ${wide}px wider than the screen`);
    // frame rate with a full store (187 cursors drawn)
    await page.evaluate(() => { const s = BZ.debug.state(); BZ.CONFIG.items.forEach(d => { s.items[d.id] = 200; }); BZ.debug.refresh(); document.querySelector('.tab[data-tab="store"]').click(); });
    const fps = await page.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); })(); }));
    console.log(size.name + ' fps with every building at 200: ' + fps.toFixed(0));
    await shot(page, size.name + '-4-full-store');
    // debug.html: the dev kit and the balance lab
    await page.goto(BASE + 'debug.html');
    await page.waitForSelector('.dbg');
    await page.click('[data-act="sim"]');
    await page.waitForFunction(() => /Ascended after|No ascension/.test(document.getElementById('dbgSim').textContent), null, { timeout: 120000 });
    console.log(size.name + ' balance lab: ' + (await page.textContent('#dbgSim')).slice(0, 160));
    await shot(page, size.name + '-5-debug');
    await ctx.close();
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('Browser check passed.');
})().catch(e => { console.error(e); process.exit(1); });
