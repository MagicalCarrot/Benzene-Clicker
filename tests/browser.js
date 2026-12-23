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
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });   // [v6] a fake microphone for Record
  const problems = [];
  for (const size of SIZES) {
    const ctx = await browser.newContext(Object.assign({ permissions: ['microphone'], acceptDownloads: true }, size));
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
    // [v5.5] Smart buy waits for the first prestige
    if (await page.isVisible('#smartBuy')) problems.push(size.name + ': Smart buy shows on a new save');
    await page.evaluate(() => { const s = BZ.debug.state(); s.benzene = 5e8; s.runEarned = 5e8; s.prestigeTotal = 1; s.items.cursor = (s.items.cursor || 0) + 1; BZ.debug.refresh(); }); // a building in the same tick, so its guide comes before the prestige one
    for (let i = 0; i < 30; i++) await page.click('#bigBenzene', { force: true });
    await page.click('#smartBuy', { force: true });   // the store guide card may sit over it on a phone
    await page.waitForTimeout(300);
    await shot(page, size.name + '-2-store', true);
    // [v5.4] the first building brings up its guide card; Read more opens the wiki on that page
    try { await page.waitForSelector('#guideCard:not([hidden])', { timeout: 4000 }); } catch (e) { problems.push(size.name + ': no guide card after the first building'); }
    if (await page.isVisible('#guideCard')) {
      const gt = await page.textContent('#guideTitle'); if (!/Store and buildings/.test(gt)) problems.push(size.name + ': first guide is "' + gt + '"');
      await shot(page, size.name + '-18-guide');
      await page.click('#guideMore');
      await page.waitForSelector('#modal:not([hidden]) .wiki-sec');
      const wk = await page.evaluate(() => { const b = document.getElementById('modalBody'), st = document.getElementById('wiki-store'); return { title: document.getElementById('modalTitle').textContent, secs: document.querySelectorAll('.wiki-sec').length,
        storeTop: Math.round(st.getBoundingClientRect().top - b.getBoundingClientRect().top), seen: !!BZ.debug.state().guides.store, card: document.getElementById('guideCard').hidden,
        wide: Math.round(document.querySelector('.modal-card').getBoundingClientRect().width), vw: innerWidth }; });
      console.log(size.name + ' wiki: ' + JSON.stringify(wk));
      if (wk.title !== 'Wiki' || wk.secs < 25 || !wk.seen || !wk.card || Math.abs(wk.storeTop) > 60 || wk.wide > wk.vw) problems.push(size.name + ': wiki from the guide ' + JSON.stringify(wk));
      await shot(page, size.name + '-19-wiki');
      await page.fill('#wikiSearch', 'bamboo');
      const hits = await page.evaluate(() => [...document.querySelectorAll('.wiki-sec')].filter(x => !x.hidden).map(x => x.id));
      console.log(size.name + ' wiki search bamboo: ' + hits.join(','));
      if (!hits.includes('wiki-ascend') || !hits.includes('wiki-panda') || hits.includes('wiki-golden')) problems.push(size.name + ': wiki search for bamboo found ' + hits.join(','));
      await shot(page, size.name + '-20-wiki-search');
      await page.evaluate(() => { const b = document.querySelectorAll('#modalActions button'); b[b.length - 1].click(); });
    }
    // the rest of the check sets up states by hand, so every other guide counts as seen from here on
    await page.evaluate(() => { const s = BZ.debug.state(); BZ.Wiki.entries(BZ.CONFIG, BZ.Engine).forEach(e => { s.guides[e.id] = true; }); });
    await page.waitForFunction(() => document.getElementById('guideCard').hidden, null, { timeout: 3000 }).catch(() => problems.push(size.name + ': a guide marked as seen stays on screen'));
    const tb2 = await page.evaluate(() => ['wikiBtn', 'helpBtn'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return { id, l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }; }));
    console.log(size.name + ' top buttons: ' + JSON.stringify(tb2));
    if (tb2.some(x => x.l < 0 || x.r > (size.name === 'phone' ? 391 : 1281) || x.w < 28)) problems.push(size.name + ': Wiki or How to play button is off screen ' + JSON.stringify(tb2));
    await page.click('#wikiBtn'); await page.waitForSelector('#modal:not([hidden]) .wiki-toc');
    await page.evaluate(() => { const b = document.querySelectorAll('#modalActions button'); b[b.length - 1].click(); });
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
    const tabs = await page.$$eval('.tab:not(.tab-more)', ts => ts.map(t => t.dataset.tab));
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
    // [v4 batch 3] endgame screens
    await page.evaluate(() => { const s = BZ.debug.state(), E = BZ.Engine; s.items = {}; s.lattice.circum = true; s.fusion.slots = [0, 1, 2, 3, 4, 5, 6]; s.rings = 40; s.benzene = 1e9; s.ascends = 2; s.crystalsTotal = 1; s.benchRuns = 12; s.mod = 'thin';
      for (let k = 7; k <= 18; k++) { if (s.fusion.slots.length >= 11) break; if (E.molOf(s.fusion.slots.concat([k]))) E.fuse(s, [k]); }
      BZ.debug.refresh(); document.querySelector('.tab[data-tab="lab"]').click(); });
    await page.waitForTimeout(200);
    const b3 = await page.evaluate(() => ({ cells: document.querySelectorAll('#board polygon.cell').length, slots: BZ.debug.state().fusion.slots.length,
      rule: !!document.querySelector('.buff-rule'), wall: document.querySelectorAll('#labWall .wall-item').length, nmr: !document.getElementById('nmrBox').hidden }));
    console.log(size.name + ' batch 3: ' + JSON.stringify(b3));
    if (b3.cells !== 19 || b3.slots < 8) problems.push(size.name + ': outer ring board not shown (' + JSON.stringify(b3) + ')');
    if (!b3.rule || !b3.nmr) problems.push(size.name + ': rule chip or spectrum box missing');
    const bb = await page.$('#board'); await bb.scrollIntoViewIfNeeded();
    { const box = await bb.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-6-outer-board\n' + jpg.toString('base64') + '\nSHOT-END'); }
    await page.evaluate(() => { BZ.debug.state().settings.labSub = 'fusion'; document.querySelector('[data-sub-go="nmr"]').click(); });
    await page.click('[data-nmr="new"]');
    const nb = await page.$('#nmrBox'); await nb.scrollIntoViewIfNeeded();
    { const box = await nb.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-7-spectrum\n' + jpg.toString('base64') + '\nSHOT-END'); }
    await page.evaluate(() => { const s = BZ.debug.state(); document.querySelector('[data-nmr="' + s.nmr.ans + '"]').click(); });
    if (await page.evaluate(() => BZ.debug.state().nmrSolved) !== 1) problems.push(size.name + ': spectrum answer did not count');
    // heat a reaction: hold for a while, then let it finish
    const runs0 = await page.evaluate(() => BZ.debug.state().benchRuns);
    await page.evaluate(() => document.querySelector('[data-sub-go="bench"]').click());
    const rxBtn = await page.$('button.row-buy[data-rx]:not([disabled])');
    if (!rxBtn) problems.push(size.name + ': no reaction to heat');
    else {
      await rxBtn.scrollIntoViewIfNeeded(); await rxBtn.click();
      await page.waitForSelector('#heatBtn');
      const hb = await (await page.$('#heatBtn')).boundingBox();
      await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down();
      await page.waitForTimeout(1300); await shot(page, size.name + '-8-heat');
      await page.mouse.up(); await page.waitForTimeout(400); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up();
      await page.waitForFunction(r => BZ.debug.state().benchRuns > r, runs0, { timeout: 10000 }).catch(() => problems.push(size.name + ': heated reaction did not start'));
    }
    // [v5] Lab sub-tabs: one section at a time
    const subs = await page.evaluate(() => ({ btns: [...document.querySelectorAll('#labSubs button')].map(b => b.dataset.subGo),
      shown: [...document.querySelectorAll('#tab-lab section[data-sub]')].filter(n => !n.hidden && getComputedStyle(n).display !== 'none').map(n => n.id) }));
    console.log(size.name + ' lab sub-tabs: ' + JSON.stringify(subs));
    if (subs.btns.length < 4 || subs.shown.some(id => !/bench|disub|dye/i.test(id))) problems.push(size.name + ': Lab sub-tabs wrong ' + JSON.stringify(subs));
    // [v5 batch 2] reagent plants, azo dye, N on the board, hetero ring, gallery
    await page.evaluate(() => { const s = BZ.debug.state(); s.bench.active.aniline = { until: s.time + 600, y: 0.8 }; s.reag.hno3 = 5; s.reag.nh3 = 5; BZ.debug.refresh(); document.querySelector('[data-sub-go="bench"]').click(); });
    await page.waitForTimeout(150);
    const plants = await page.$$eval('#plantList .plant', x => x.length);
    if (plants !== 4) problems.push(size.name + `: ${plants} reagent plants shown, want 4`);
    await page.evaluate(() => document.querySelector('[data-diazo]').click());
    await page.waitForSelector('[data-dye="hab"]');
    await page.evaluate(() => document.querySelector('[data-dye="hab"]').click());
    if (!(await page.evaluate(() => BZ.debug.state().dyes.hab))) problems.push(size.name + ': azo dye was not made');
    { const db = await page.$('#dyeBox'); await db.scrollIntoViewIfNeeded(); const box = await db.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-12-dyes\n' + jpg.toString('base64') + '\nSHOT-END'); }
    { const pb = await page.$('#plantList'); await pb.scrollIntoViewIfNeeded(); const box = await pb.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-13-plants\n' + jpg.toString('base64') + '\nSHOT-END'); }
    await page.evaluate(() => document.querySelector('[data-sub-go="fusion"]').click());
    await page.evaluate(() => document.querySelector('[data-act="azaMode"]').click());
    const sites = await page.$$eval('#board .aza-site', x => x.length);
    if (!(sites > 0)) problems.push(size.name + ': no N sites on the board');
    else {
      await page.evaluate(() => document.querySelector('#board .aza-site').dispatchEvent(new MouseEvent('click', { bubbles: true })));
      const az = await page.evaluate(() => ({ n: BZ.debug.state().fusion.aza.length, label: document.querySelectorAll('#board text.atom-n').length, side: document.getElementById('fusionSide').textContent.slice(0, 80) }));
      console.log(size.name + ' N on the board: ' + JSON.stringify(az));
      if (az.n !== 1 || az.label < 1) problems.push(size.name + ': N not placed ' + JSON.stringify(az));
      const bb2 = await page.$('#board'); await bb2.scrollIntoViewIfNeeded(); const box = await bb2.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-14-n-board\n' + jpg.toString('base64') + '\nSHOT-END');
      await page.evaluate(() => document.querySelector('[data-act="azaMode"]').click());
    }
    await page.evaluate(() => { const s = BZ.debug.state(); s.huckelNext = 0; document.querySelector('[data-sub-go="huckel"]').click(); });
    for (const sel of ['[data-hkn="5"]', '[data-hkq="0"]', '[data-hkx="S"]', '[data-hkgo]']) await page.evaluate(q => document.querySelector(q).click(), sel);
    if (!(await page.evaluate(() => BZ.debug.state().huckel['h:thiophene']))) problems.push(size.name + ': thiophene not found on the Hückel bench');
    await page.evaluate(() => document.querySelector('[data-sub-go="fusion"]').click());
    await page.evaluate(() => { const b = document.querySelector('.tab[data-tab="ach"]'); b.hidden = false; b.click(); });
    await page.waitForTimeout(150);
    const gal = await page.$$eval('#galleryBox .gal', x => x.length);
    console.log(size.name + ' gallery cards: ' + gal);
    if (gal < 11) problems.push(size.name + `: gallery shows ${gal} cards`);
    { const gb = await page.$('#galleryBox'); await gb.scrollIntoViewIfNeeded(); const box = await gb.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-15-gallery\n' + jpg.toString('base64') + '\nSHOT-END'); }
    await page.evaluate(() => document.querySelector('.tab[data-tab="lab"]').click());
    // [v5] toast queue: at most 2 on screen, same titles merge
    await page.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 40000 }).catch(() => {});
    const tq = await page.evaluate(async () => { for (let i = 0; i < 5; i++) BZ.debug.toast('Test ' + i, 'x', ''); for (let i = 0; i < 3; i++) BZ.debug.toast('Test 0', 'y', '');
      return { shown: document.querySelectorAll('#toasts .toast:not(.out)').length, merged: [...document.querySelectorAll('#toasts .toast b')].map(b => b.textContent).join(' | ') }; });
    console.log(size.name + ' toast queue: ' + JSON.stringify(tq));
    if (tq.shown > 2 || !/×4/.test(tq.merged || '')) problems.push(size.name + ': toast queue wrong ' + JSON.stringify(tq));
    // ascend: three rule cards
    await page.evaluate(() => { const s = BZ.debug.state(); s.prestigeAsc = BZ.CONFIG.ascendPrestiges; s.settings.confirmReset = true; BZ.debug.refresh(); });
    await page.evaluate(() => { const b = document.getElementById('ascendBtn'); b.hidden = false; b.disabled = false; b.click(); });
    await page.waitForSelector('#modal:not([hidden]) .mods');
    const nm = await page.$$eval('.mod', x => x.length); if (nm !== 4) problems.push(size.name + `: ascend shows ${nm} rule rows, want 4`);
    await shot(page, size.name + '-9-ascend-rules');
    await page.evaluate(() => document.querySelector('#modalActions button').click());
    // [v5.5] Dots's blocker: a picked hexagon always shows Fuse, also at 7/19 and 19/37
    for (const at of [7, 19]) {
      await page.evaluate(n => { const s = BZ.debug.state(); s.paper = {}; s.lattice.circum = true; s.lattice.circum2 = true; s.fusion.slots = Array.from({ length: n }, (_, i) => i); s.fusion.aza = []; s.rings = 30; s.settings.labSub = 'fusion'; BZ.debug.refresh(); const b = document.querySelector('.tab[data-tab="lab"]'); b.hidden = false; b.click(); }, at);
      await page.waitForTimeout(300);
      const solo = await page.evaluate(() => { const c = document.querySelector('#board polygon.cell.can'); return c ? +c.dataset.slot : -1; });
      if (solo < 0) { problems.push(size.name + ': no solo hexagon offered at ' + at); continue; }
      await page.evaluate(x => document.querySelector('#board polygon[data-slot="' + x + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true })), solo);
      await page.waitForTimeout(250);
      const fb = await page.evaluate(() => { const b = document.querySelector('#fusionSide [data-act="fuse"]'); return b ? { txt: b.textContent, off: b.disabled } : null; });
      console.log(size.name + ' fuse at ' + at + ': ' + JSON.stringify(fb));
      if (!fb || fb.off) { problems.push(size.name + ': no Fuse button after picking a hexagon at ' + at); continue; }
      const r0 = await page.evaluate(() => BZ.debug.state().rings);
      await page.evaluate(() => document.querySelector('#fusionSide [data-act="fuse"]').click());
      await page.waitForTimeout(250);
      const after = await page.evaluate(() => ({ n: BZ.debug.state().fusion.slots.length, rings: BZ.debug.state().rings }));
      if (after.n !== at + 1 || after.rings !== r0 - 1) problems.push(size.name + ': fusing at ' + at + ' gave ' + JSON.stringify(after));
      if (at === 7) { const shot7 = await page.$('#fusionSide'); if (shot7) { const box = await shot7.boundingBox(); if (box) { const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-21-fusion-side\n' + jpg.toString('base64') + '\nSHOT-END'); } } }
    }
    // spectrum hint and review
    await page.evaluate(() => { const s = BZ.debug.state(); s.nmrNext = 0; BZ.Engine.nmrNew(s); s.settings.labSub = 'nmr'; BZ.debug.refresh(); const b = document.querySelector('[data-sub-go="nmr"]'); if (b) b.click(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-nmr="hint"]').click());
    await page.waitForTimeout(250);
    const hint = await page.evaluate(() => document.querySelectorAll('#nmrBox .iso-svg').length);
    if (hint < 3) problems.push(size.name + ': spectrum hint shows ' + hint + ' drawings');
    { const nb2 = await page.$('#nmrBox'); await nb2.scrollIntoViewIfNeeded(); const box = await nb2.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-22-nmr-hint\n' + jpg.toString('base64') + '\nSHOT-END'); }
    await page.evaluate(() => { const s = BZ.debug.state(); document.querySelector('[data-nmr="' + s.nmr.ans + '"]').click(); });
    await page.waitForTimeout(250);
    if (!(await page.evaluate(() => !!document.querySelector('#nmrBox .nmr-review')))) problems.push(size.name + ': no answer review after a spectrum');
    // desktop: the left column scrolls on its own, so the progress rail is reachable without scrolling the store
    if (size.name === 'desktop') {
      const col = await page.evaluate(() => { const p = document.querySelector('.clicker-panel'), r = p.getBoundingClientRect(); p.scrollTop = p.scrollHeight; const a = document.getElementById('progressBox').getBoundingClientRect(); return { ov: getComputedStyle(p).overflowY, bottom: Math.round(r.bottom), vh: innerHeight, rail: [Math.round(a.top), Math.round(a.bottom)], winY: scrollY }; });
      console.log('desktop left column: ' + JSON.stringify(col));
      if (col.ov !== 'auto' || col.bottom > col.vh + 1 || col.rail[1] > col.vh + 1) problems.push('desktop: progress rail not reachable on its own ' + JSON.stringify(col));
    }
    // KaTeX typesets the wiki
    await page.click('#wikiBtn'); await page.waitForSelector('#modal:not([hidden]) .wiki-toc');
    await page.waitForFunction(() => document.querySelectorAll('.tex.typeset').length > 30, null, { timeout: 8000 }).catch(() => problems.push(size.name + ': wiki formulas were not typeset'));
    await page.evaluate(() => { const st = document.getElementById('wiki-prestige'); st.scrollIntoView(); });
    await shot(page, size.name + '-23-wiki-latex');
    await page.evaluate(() => { const b = document.querySelectorAll('#modalActions button'); b[b.length - 1].click(); });
    // [v5 batch 3] the third ring, a graphene tile, bulk prestige, the December skin and the language switch
    await page.evaluate(() => { const s = BZ.debug.state(); s.paper = {}; s.lattice.circum = true; s.lattice.circum2 = true; s.fusion.slots = Array.from({ length: 37 }, (_, i) => i); s.fusion.aza = [];
      s.ascLayer = 5; s.prestigeAsc = 3; s.settings.labSub = 'fusion'; BZ.debug.refresh(); const b = document.querySelector('.tab[data-tab="lab"]'); b.hidden = false; b.click(); });
    await page.waitForTimeout(400);
    const b37 = await page.evaluate(() => ({ cells: document.querySelectorAll('#board polygon.cell').length, filled: document.querySelectorAll('#board polygon.cell.filled').length,
      side: document.getElementById('fusionSide').textContent, tile: !document.getElementById('tileBtn').disabled, row: !document.getElementById('tileRow').hidden }));
    console.log(size.name + ' third ring: ' + JSON.stringify({ cells: b37.cells, filled: b37.filled, tile: b37.tile, row: b37.row }));
    if (b37.cells !== 37 || b37.filled !== 37) problems.push(size.name + ': board shows ' + b37.cells + ' cells / ' + b37.filled + ' filled, want 37');
    if (!/Circumcircumcoronene/.test(b37.side)) problems.push(size.name + ': fusion side does not name circumcircumcoronene');
    if (!b37.tile || !b37.row) problems.push(size.name + ': Lay tile button is not ready');
    { const bb2 = await page.$('#board'); await bb2.scrollIntoViewIfNeeded(); const box = await bb2.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-14-third-ring\n' + jpg.toString('base64') + '\nSHOT-END'); }
    await page.evaluate(() => document.getElementById('tileBtn').click());
    await page.waitForSelector('#modal:not([hidden])');
    await shot(page, size.name + '-15-tile-confirm');
    await page.evaluate(() => { const b = document.querySelectorAll('#modalActions button'); b[b.length - 1].click(); });
    const tl = await page.evaluate(() => { const s = BZ.debug.state(); return { tiles: s.tiles, slots: s.fusion.slots.length, asc: s.ascLayer }; });
    if (tl.tiles !== 1 || tl.slots !== 19 || tl.asc !== 0) problems.push(size.name + ': laying a tile gave ' + JSON.stringify(tl));
    await page.evaluate(() => { const s = BZ.debug.state(), E = BZ.Engine; s.prestigeAsc = 0; s.runEarned = E.prestigeReq(s) * Math.pow(BZ.CONFIG.prestigeGrowth, 3) * 1.01; BZ.debug.refresh(); });
    await page.waitForTimeout(400);
    // the run keeps earning while the page runs, so it may pass more than the 4 goals set up here
    const bulk = await page.evaluate(() => { const b = document.getElementById('bulkBtn'); return { txt: b.hidden ? '' : b.textContent.trim(), k: +((b.textContent.match(/\d+/) || [0])[0]) }; });
    console.log(size.name + ' bulk: ' + JSON.stringify(bulk));
    if (!/^Take all \d+$/.test(bulk.txt) || bulk.k < 4) problems.push(size.name + ': bulk button reads "' + bulk.txt + '", want "Take all 4" or more');
    else { await page.evaluate(() => document.getElementById('bulkBtn').click()); await page.waitForSelector('#modal:not([hidden])');
      const kModal = await page.evaluate(() => +(document.getElementById('modalTitle').textContent.match(/\d+/) || [0])[0]);
      await page.evaluate(() => { const b = document.querySelectorAll('#modalActions button'); b[b.length - 1].click(); });
      const pa = await page.evaluate(() => BZ.debug.state().prestigeAsc); if (pa < kModal || kModal < 4) problems.push(size.name + ': bulk prestige of ' + kModal + ' left prestigeAsc at ' + pa); }
    await page.evaluate(() => { const s = BZ.debug.state(); s.items.cursor = 30; s.settings.compact = false; s.settings.season = 'kekule'; BZ.debug.replace(s); document.querySelector('.tab[data-tab="store"]').click(); });
    await page.waitForTimeout(600);
    const sea = await page.evaluate(() => ({ cls: document.body.classList.contains('season-kekule'), snake: !!document.querySelector('.snake') }));
    if (!sea.cls || !sea.snake) problems.push(size.name + ': December skin missing ' + JSON.stringify(sea));
    await page.evaluate(() => { document.getElementById('toasts').innerHTML = ''; const r = document.querySelector('.scene-svg'); if (r) r.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(300);
    { const row = await page.$('.scene-svg'); if (row) { const box = await row.boundingBox(); const jpg = await page.screenshot({ type: 'jpeg', quality: 50, clip: box }); console.log('SHOT-BEGIN ' + size.name + '-16-snake\n' + jpg.toString('base64') + '\nSHOT-END'); } }
    // [v5.6] a language change from Japanese or Chinese reloads the page (the save is written first)
    const setLang = async (l, reload) => {
      const nav = reload ? page.waitForNavigation({ waitUntil: 'load', timeout: 15000 }) : null;
      await page.evaluate(x => { const sel = document.getElementById('setLang'); sel.value = x; sel.dispatchEvent(new Event('change')); }, l);
      if (nav) { await nav; await page.waitForTimeout(1500); await page.evaluate(() => { const m = document.getElementById('modal'); if (m && !m.hidden) { const b = document.querySelectorAll('#modalActions button'); if (b.length) b[0].click(); } }); }
      await page.waitForTimeout(400);
    };
    let prevLang = 'en';
    for (const [lang, want] of [['ja', '転生'], ['zh', '轉生']]) {
      await setLang(lang, prevLang !== 'en'); prevLang = lang;
      // nothing on the visible page should still be an English sentence
      for (const tab of ['store', 'lab', 'notes', 'ach', 'settings']) {
        await page.evaluate(t => { const b = document.querySelector('.tab[data-tab="' + t + '"]'); if (b) b.click(); }, tab);
        await page.waitForTimeout(250);
        const eng = await page.evaluate(() => {
          const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
          while ((n = w.nextNode())) {
            const p = n.parentElement; if (!p || p.closest('script,style,svg,.tex,.katex,[hidden]') || !p.offsetParent) continue;
            const t = n.nodeValue.trim(); if (/\b(the|and|your|you|Buy|Next|with|for|from|each|until)\b/.test(t) && !/bicarburet|Aromatic Sextet|a xylene/.test(t)) out.push(t.slice(0, 80));
          }
          return out;
        });
        if (eng.length) problems.push(size.name + ' ' + lang + ' ' + tab + ': English left: ' + eng.slice(0, 3).join(' | '));
      }
      // [v5.6.1] the spectrum puzzle, end to end: question, hint, answer review
      if (lang === 'zh') {
        await page.evaluate(() => { const s = BZ.debug.state(); s.nmrNext = 0; s.nmr.fam = ''; BZ.debug.refresh(); document.querySelector('.tab[data-tab="lab"]').click(); });
        await page.waitForTimeout(200);
        await page.evaluate(() => { const b = [...document.querySelectorAll('#labSubs button')].find(x => x.dataset.lsub === 'nmr' || x.dataset.sub === 'nmr'); if (b) b.click(); });
        await page.waitForTimeout(200);
        const steps = [];
        for (const sel of ['[data-nmr="new"]', '[data-nmr="hint"]', '[data-nmr="0"]']) {
          const there = await page.evaluate(q => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel);
          await page.waitForTimeout(250);
          steps.push(await page.evaluate(() => { const box = document.getElementById('nmrBox'); return (box.innerText || '').split('\n').filter(t => /\b(the|line|lines|colour|methyl|sample|Which|was|Right|quite)\b/.test(t) && !/xylene|benzene/.test(t.replace(/\b[a-z0-9,-]*(xylene|benzene)\b/g, ''))).slice(0, 2); }));
          if (!there) problems.push(size.name + ' zh: spectrum step ' + sel + ' missing');
        }
        const left = steps.flat();
        console.log(size.name + ' zh spectrum: ' + JSON.stringify(left));
        if (left.length) problems.push(size.name + ' zh: spectrum still English: ' + left.join(' | '));
        await shot(page, size.name + '-24-spectrum-zh');
      }
      await page.evaluate(() => document.querySelector('.tab[data-tab="store"]').click());
      await page.waitForTimeout(300);
      const txt = await page.evaluate(() => ({ btn: document.getElementById('prestigeBtn').textContent.trim(), lang: document.documentElement.lang, store: document.querySelector('.tab[data-tab="store"]').textContent.trim() }));
      console.log(size.name + ' ' + lang + ': ' + JSON.stringify(txt));
      if (txt.btn !== want) problems.push(size.name + ': ' + lang + ' prestige button reads ' + txt.btn);
      await shot(page, size.name + '-17-lang-' + lang);
    }
    await setLang('en', true);
    await page.evaluate(() => { const s = BZ.debug.state(); s.settings.season = 'auto'; BZ.debug.replace(s); });
    await page.waitForTimeout(300);
    if (await page.evaluate(() => document.getElementById('prestigeBtn').textContent.trim()) !== 'Prestige') problems.push(size.name + ': switching back to English failed');
    // phone: tabs sit on the bottom edge
    if (size.name === 'phone') {
      const tb = await page.evaluate(() => { const r = document.querySelector('.side-panel .tabs').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight, pos: getComputedStyle(document.querySelector('.side-panel .tabs')).position }; });
      console.log('phone tabs: ' + JSON.stringify(tb));
      if (tb.pos !== 'fixed' || Math.abs(tb.bottom - tb.vh) > 1) problems.push('phone: tabs are not on the bottom edge ' + JSON.stringify(tb));
      await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById('setColorSafe').click(); });
      // [v5] five tabs and More: every visible tab fits the screen, Settings opens from the More sheet
      const fit = await page.evaluate(() => [...document.querySelectorAll('.side-panel .tab')].filter(t => getComputedStyle(t).display !== 'none' && !t.hidden).map(t => { const r = t.getBoundingClientRect(); return { tab: t.id, l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }; }));
      console.log('phone tab bar: ' + JSON.stringify(fit));
      if (fit.some(x => x.l < 0 || x.r > 391 || x.w < 44)) problems.push('phone: a tab is off screen or too small ' + JSON.stringify(fit));
      const moreLbl = await page.evaluate(() => ({ icon: !!document.querySelector('#tabbtn-more .icn svg'), text: document.getElementById('tabbtn-more').textContent.trim() }));
      if (!moreLbl.icon || moreLbl.text !== 'More') problems.push('phone: More button label wrong ' + JSON.stringify(moreLbl));
      const subRows = await page.evaluate(() => { const b = [...document.querySelectorAll('#labSubs button')]; return new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size; });
      if (subRows > 1) problems.push('phone: Lab sub-tabs wrap onto ' + subRows + ' rows');
      const hit = await page.evaluate(() => { const r = document.getElementById('tabbtn-more').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, el = document.elementFromPoint(x, y);
        const chain = []; for (let e = el; e && chain.length < 8; e = e.parentElement) { const cs = getComputedStyle(e); chain.push((e.id || e.className || e.tagName) + ':' + cs.position + ':' + cs.zIndex + ':' + cs.transform.slice(0, 12)); }
        const tr = document.getElementById('tileRow').getBoundingClientRect(); return { x, y, chain, tileRow: [Math.round(tr.top), Math.round(tr.bottom)], scrollY, vh: innerHeight, docH: document.documentElement.scrollHeight }; });
      console.log('phone More hit test: ' + JSON.stringify(hit));
      await page.click('#tabbtn-more');
      await page.waitForSelector('#moreSheet:not([hidden])');
      await shot(page, 'phone-11-more-sheet');
      await page.click('#moreSheet [data-go="settings"]');
      await page.waitForTimeout(700);
      if (await page.evaluate(() => document.getElementById('tab-settings').hidden)) problems.push('phone: Settings did not open from More');
      await shot(page, 'phone-10-bottom-tabs');
      if (!(await page.evaluate(() => document.body.classList.contains('color-safe')))) problems.push('phone: colour-safe did not apply');
    }
    // [v6] sound: Settings → Sound, your own file (kept in IndexedDB across a reload), a refused file, the mute button
    {
      if (size.name !== 'phone') await page.click('#tabbtn-settings');
      await page.waitForTimeout(200);
      await page.evaluate(() => { const d = document.getElementById('setSecSound'); d.open = true; d.scrollIntoView(); });
      if (!(await page.isChecked('#setSound'))) await page.click('#setSound');
      await page.click('[data-gtog="clicks"]');
      const wav = (() => { const n = 8820, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
        b.writeUInt32LE(44100, 24); b.writeUInt32LE(88200, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
        for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin(2 * Math.PI * 880 * i / 44100) * (1 - i / n)), 44 + i * 2); return b; })();
      const openMore = async id => { if (!(await page.isVisible('[data-sndfile="' + id + '"]'))) await page.click('[data-sndmore="' + id + '"]'); };
      const pick = async (name, mime, buffer, id) => { id = id || 'click'; await openMore(id); const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-sndfile="' + id + '"]')]); await fc.setFiles({ name, mimeType: mime, buffer }); };
      await pick('my-tap.wav', 'audio/wav', wav);
      try { await page.waitForFunction(() => /my-tap\.wav/.test(document.querySelector('[data-ev="click"]').textContent), null, { timeout: 8000 }); }
      catch (e) { problems.push(size.name + ': adding my own sound file failed: ' + await page.evaluate(() => document.getElementById('toasts').textContent)); }
      await page.click('[data-sndplay="click"]');
      for (let i = 0; i < 12; i++) await page.click('#bigBenzene', { force: true, position: { x: 30, y: 30 } }).catch(() => {});
      await pick('notes.txt', 'text/plain', Buffer.from('not a sound'));
      await page.waitForTimeout(400);
      const refused = await page.evaluate(() => /That file type can.t be used/.test(document.getElementById('toasts').textContent));
      if (!refused) problems.push(size.name + ': a text file was not refused as a sound');
      // [v6 batch 2] trim and pitch spread for my file, the molecule chord, a recording, music, and a sound pack round trip
      await openMore('click');
      const trim = await page.evaluate(() => ({ wave: !!document.getElementById('sndwave-click'), ts: !!document.querySelector('[data-sv="ts:click"]'), te: !!document.querySelector('[data-sv="te:click"]'), p: !!document.querySelector('[data-sv="p:click"]') }));
      if (!trim.wave || !trim.ts || !trim.te || !trim.p) problems.push(size.name + ': trim and pitch controls missing ' + JSON.stringify(trim));
      await page.evaluate(() => { const r = document.querySelector('[data-sv="p:click"]'); r.value = 5; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
      const chordOk = await page.evaluate(() => { const c = BZ.Sound.chord([0], []); return c.notes.join(' ') + ' | ' + BZ.debug.state().settings.snd.p.click; });
      if (chordOk !== 'G3 D4 | 0.05') problems.push(size.name + ': chord / pitch spread ' + chordOk);
      await openMore('res');
      await page.click('[data-sndrec="res"]');
      try { await page.waitForFunction(() => BZ.Sound.info('res') && BZ.debug.state().settings.snd.src.res === 'file', null, { timeout: 9000 }); }
      catch (e) { problems.push(size.name + ': recording with the (fake) microphone failed: ' + await page.evaluate(() => document.getElementById('toasts').textContent)); }
      console.log(size.name + ' recording: ' + JSON.stringify(await page.evaluate(() => BZ.Sound.info('res'))));
      { const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-music="file"]')]); await fc.setFiles({ name: 'loop.wav', mimeType: 'audio/wav', buffer: wav }); }
      try { await page.waitForFunction(() => BZ.Sound.musicInfo() && BZ.Sound.musicInfo().name === 'loop.wav', null, { timeout: 9000 }); } catch (e) { problems.push(size.name + ': adding music failed: ' + await page.evaluate(() => document.getElementById('toasts').textContent)); }
      await page.waitForTimeout(500);
      const mus = await page.evaluate(() => ({ playing: BZ.Sound.musicPlaying(), on: BZ.debug.state().settings.snd.musicOn }));
      console.log(size.name + ' music: ' + JSON.stringify(mus));
      if (!mus.on || !mus.playing) problems.push(size.name + ': music did not start ' + JSON.stringify(mus));
      if (await page.isVisible('[data-music="toggle"]')) { await page.click('[data-music="toggle"]'); await page.waitForTimeout(300); if (await page.evaluate(() => BZ.Sound.musicPlaying())) problems.push(size.name + ': music did not stop'); }
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sndExport')]);
      const packPath = await dl.path(), pack = fs.readFileSync(packPath, 'utf8'), pk = JSON.parse(pack);
      console.log(size.name + ' sound pack: ' + dl.suggestedFilename() + ' ' + pack.length + ' bytes, files ' + Object.keys(pk.files).join(','));
      if (!pk.files.click || !pk.files.music || pk.format !== 'benzene-clicker-sounds') problems.push(size.name + ': sound pack is missing files');
      await page.evaluate(() => BZ.Sound.resetAll());
      await page.evaluate(() => { BZ.debug.refresh(); });
      await page.setInputFiles('#sndPackFile', { name: 'pack.bzsound', mimeType: 'application/json', buffer: Buffer.from(pack) });
      try { await page.waitForFunction(() => BZ.Sound.info('click') && BZ.Sound.musicInfo() && BZ.debug.state().settings.snd.p.click === 0.05, null, { timeout: 9000 }); }
      catch (e) { problems.push(size.name + ': importing the sound pack failed: ' + await page.evaluate(() => document.getElementById('toasts').textContent)); }
      await page.evaluate(() => { BZ.debug.state().settings.snd.musicOn = false; BZ.Sound.musicSync(); });
      const snd = await page.evaluate(() => { const S = BZ.debug.state(), box = document.getElementById('soundBox'), r = box.getBoundingClientRect(), wide = [...box.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName);
        return { src: S.settings.snd.src.click, use: box.querySelector('.snd-use').textContent, right: Math.round(r.right), vw: innerWidth, wide: wide.slice(0, 5), rows: box.querySelectorAll('.snd-ev').length }; });
      const oneLine = await page.evaluate(() => [...document.querySelectorAll('#soundBox .snd-ctl')].every(c => new Set([...c.children].map(x => Math.round(x.getBoundingClientRect().top + x.getBoundingClientRect().height / 2))).size === 1));
      if (!oneLine) problems.push(size.name + ': a sound row\'s controls wrap onto two lines');
      console.log(size.name + ' sound settings: ' + JSON.stringify(snd));
      if (snd.src !== 'file' || !/Your files: 2/.test(snd.use) || snd.wide.length || snd.rows !== 5) problems.push(size.name + ': sound settings ' + JSON.stringify(snd));
      await shot(page, size.name + '-19-sound');
      // the mute button and the M key
      if (size.name === 'phone') { const bar = await page.evaluate(() => Math.round(document.getElementById('miniBank').getBoundingClientRect().width)); console.log('phone top bar with the mute button: mini counter ' + bar + ' px'); if (bar < 50) problems.push('phone: the mini counter is squeezed to ' + bar + ' px'); }
      const mute = await page.evaluate(() => { const b = document.getElementById('muteBtn'), r = b.getBoundingClientRect(); b.click(); const off = BZ.debug.state().settings.sound; b.click(); return { off, on: BZ.debug.state().settings.sound, pressed: b.getAttribute('aria-pressed'), right: Math.round(r.right), vw: innerWidth }; });
      if (mute.off !== false || mute.on !== true || mute.pressed !== 'false' || mute.right > mute.vw) problems.push(size.name + ': mute button ' + JSON.stringify(mute));
      // the file is still there after a reload (IndexedDB), and still chosen
      await page.evaluate(() => BZ.debug.save());
      await page.reload();
      await page.waitForTimeout(1200);
      const kept = await page.evaluate(() => ({ src: BZ.debug.state().settings.snd.src.click, info: BZ.Sound.info('click'), ready: BZ.Sound.ready('click') }));
      console.log(size.name + ' sound after reload: ' + JSON.stringify(kept));
      if (kept.src !== 'file' || !kept.info || kept.info.name !== 'my-tap.wav') problems.push(size.name + ': my sound file was lost on reload ' + JSON.stringify(kept));
      await page.evaluate(() => BZ.Sound.resetAll());
    }
    // [v6 batch 3] the Next line you can tap, Simple view, and the picture to share
    {
      await page.evaluate(() => { const s = BZ.debug.state(); s.ringsTotal = Math.max(1, s.ringsTotal); s.fusion.slots = [0]; s.fusion.route = ['benzene']; s.rings = 50; s.paper.id = ''; BZ.debug.refresh(); });
      await page.waitForTimeout(300);
      const ng = await page.evaluate(() => { const n = document.getElementById('nextGoal'); return { text: n.textContent, go: n.classList.contains('go'), hidden: n.hidden }; });
      console.log(size.name + ' next line: ' + JSON.stringify(ng));
      if (!/Fuse a ring in the Lab/.test(ng.text) || !ng.go) problems.push(size.name + ': the Next line does not point at a ready fusion ' + JSON.stringify(ng));
      else { await page.click('#nextGoal'); await page.waitForTimeout(300); if (await page.evaluate(() => document.getElementById('tab-lab').hidden)) problems.push(size.name + ': tapping the Next line did not open the Lab'); }
      await page.evaluate(() => { const c = document.getElementById('setSimple'); c.checked = true; c.dispatchEvent(new Event('change')); });
      await page.waitForTimeout(200);
      const simple = await page.evaluate(() => ({ cls: document.body.classList.contains('simple'), quote: [...document.querySelectorAll('.row-quote')].some(q => q.offsetParent), news: !!document.getElementById('news').offsetParent }));
      if (!simple.cls || simple.quote || simple.news) problems.push(size.name + ': Simple view ' + JSON.stringify(simple));
      await page.evaluate(() => { const c = document.getElementById('setSimple'); c.checked = false; c.dispatchEvent(new Event('change')); });
      const [pic] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('shareBtn').click())]);
      const png = fs.readFileSync(await pic.path());
      console.log(size.name + ' picture: ' + pic.suggestedFilename() + ' ' + png.length + ' bytes');
      if (pic.suggestedFilename() !== 'benzene-clicker.png' || png.length < 10000 || png.readUInt32BE(16) !== 1200) problems.push(size.name + ': share picture ' + pic.suggestedFilename() + ' ' + png.length);
      if (size.name === 'desktop') fs.writeFileSync(OUT + '/share-card.png', png);
      // phone pass: each Lab section fits a 390 px screen
      if (size.name === 'phone') {
        await page.evaluate(() => { const s = BZ.debug.state(); s.prestigeTotal = Math.max(30, s.prestigeTotal); s.ascends = Math.max(2, s.ascends); s.crystals = 40; BZ.debug.refresh(); });
        for (const sub of ['fusion', 'bench', 'huckel', 'synth', 'nmr']) {
          await page.evaluate(x => { BZ.debug.state().settings.labSub = x; BZ.debug.refresh(); }, sub);
          await page.evaluate(() => document.getElementById('tabbtn-lab').click());
          await page.evaluate(x => { const b = document.querySelector('#labSubs [data-sub-go="' + x + '"]'); if (b) b.click(); }, sub);
          await page.waitForTimeout(300);
          const wide = await page.evaluate(() => [...document.querySelectorAll('#tab-lab *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.board-wrap, svg'); }).map(e => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + '.' + String(e.className).split(' ')[0] + ' ' + Math.round(e.getBoundingClientRect().right)).slice(0, 6));
          console.log('phone lab ' + sub + ' wider than the screen: ' + JSON.stringify(wide));
          if (wide.length) problems.push('phone: Lab ' + sub + ' is wider than the screen ' + JSON.stringify(wide));
          await shot(page, 'phone-25-lab-' + sub, true);
        }
        await page.evaluate(() => window.scrollTo(0, 1200)); await page.waitForTimeout(300);
        const mini = await page.evaluate(() => ({ text: document.getElementById('miniBenzene').textContent, w: Math.round(document.getElementById('miniBank').getBoundingClientRect().width) }));
        console.log('phone mini counter: ' + JSON.stringify(mini));
        if (/,/.test(mini.text) && mini.text.length > 6) problems.push('phone: the mini counter shows a long number ' + JSON.stringify(mini));
      }
    }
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
