/* Benzene Clicker — interface. */
(function () {
  'use strict';
  var BZ = window.BZ, E = BZ.Engine, C = BZ.CONFIG;
  var S = null, D = null;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (x, o) { return BZ.fmt(x, o); };
  var storeRows = {}, danielRows = {}, pandaRows = {}, achEls = {};
  var lastLogic = 0, lastRender = 0, lastSave = 0, lastAch = 0, lastTitle = 0, lastBackup = -1e9;
  var goldens = [], activeTab = 'store', seenAch = 0;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function setText(node, v) { if (node && node.textContent !== v) node.textContent = v; }
  function toggleClass(node, c, on) { if (node.classList.contains(c) !== !!on) node.classList.toggle(c, !!on); }

  /* ---------------- save/load ---------------- */
  function storageGet() { try { return localStorage.getItem(C.saveKey); } catch (e) { return null; } }
  function storageSet(v) { try { localStorage.setItem(C.saveKey, v); return true; } catch (e) { return false; } }

  function save(manual) {
    var data = E.serialize(S);
    var ok = storageSet(data);
    if (ok && performance.now() - lastBackup > 300000) { // keep a backup copy every 5 minutes
      try { localStorage.setItem(C.saveKey + '-backup', data); lastBackup = performance.now(); } catch (e) {}
    }
    lastSave = performance.now();
    setText($('saveInfo'), ok ? 'Last saved ' + new Date().toLocaleTimeString() + '.' : 'Saving is blocked in this browser (private mode?).');
    if (manual) toast(ok ? 'Game saved' : 'Could not save', null, ok ? '' : 'danger');
  }

  function load() {
    var raw = storageGet(), away = 0;
    if (!raw) setTimeout(showHelp, 400); // first visit
    if (raw) {
      try { S = E.deserialize(raw); }
      catch (e) {
        var bak = null;
        try { bak = localStorage.getItem(C.saveKey + '-backup'); S = E.deserialize(bak); toast('Save was damaged', 'Loaded your backup from a few minutes earlier.', 'danger'); }
        catch (e2) {
          try { localStorage.setItem(C.saveKey + '-broken', raw); } catch (e3) {}
          S = E.newState(); toast('Save could not be read', 'Starting fresh. The old data was kept aside.', 'danger');
        }
      }
      away = (Date.now() - S.lastSeen) / 1000;
    } else S = E.newState();
    if (away > 10) {
      var r = E.offlineGain(S, away);
      if (r.gain > 0) {
        modal('Welcome back!', '<p>You were away for <b>' + BZ.fmtTime(away) + '</b>' +
          (away > r.sec ? ' (earnings capped at ' + C.offlineCapHours + 'h)' : '') +
          '.</p><p>Your lab made <b>' + fmt(r.gain) + '</b> benzene while you were gone.</p>' +
          (S.takeover.active ? '<p>⚠️ Your machines are still stealing. Destroy them!</p>' : ''),
          [{ label: 'Nice', cls: 'btn-primary' }]);
      }
    }
    S.lastSeen = Date.now();
  }

  /* ---------------- toasts & modal ---------------- */
  function toast(title, sub, cls) {
    var box = $('toasts');
    while (box.children.length >= 4) box.removeChild(box.firstChild);
    var t = el('div', 'toast ' + (cls || ''), '<b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : ''));
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, 3800);
  }

  var modalKeyHandler = null, modalReturnFocus = null;
  function closeModal() {
    $('modal').hidden = true;
    if (modalKeyHandler) document.removeEventListener('keydown', modalKeyHandler);
    modalKeyHandler = null;
    if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus();
  }
  function modal(title, html, actions) {
    if (modalKeyHandler) document.removeEventListener('keydown', modalKeyHandler);
    if ($('modal').hidden) modalReturnFocus = document.activeElement;
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = html;
    var box = $('modalActions'); box.innerHTML = '';
    (actions || [{ label: 'OK', cls: 'btn-primary' }]).forEach(function (a) {
      var b = el('button', 'btn ' + (a.cls || ''), esc(a.label));
      b.type = 'button';
      b.addEventListener('click', function () { var keep = a.fn && a.fn() === false; if (!keep) closeModal(); });
      box.appendChild(b);
    });
    $('modal').hidden = false;
    var btns = box.querySelectorAll('button');
    if (btns.length) btns[btns.length - 1].focus();
    modalKeyHandler = function (e) {
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') { // keep focus inside the dialog
        var f = $('modal').querySelectorAll('button, textarea, input');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', modalKeyHandler);
  }

  /* ---------------- build lists ---------------- */
  function buildStore() {
    var list = $('storeList');
    C.items.concat([C.cola]).forEach(function (def) {
      var row = el('div', 'row');
      var icon = el('div', 'row-icon', esc(def.icon));
      var main = el('div', 'row-main');
      var title = el('div', 'row-title');
      var name = el('span', 'row-name', esc(def.name));
      var owned = el('span', 'row-owned');
      title.appendChild(name); title.appendChild(owned);
      var desc = el('div', 'row-desc', def.id === 'cola'
        ? 'Clicking the benzene grants Sugar Rush: +1% bps for 30s (does not stack). One-time purchase.'
        : '+' + fmt(def.bps) + ' bps each');
      var quote = el('div', 'row-quote', '“' + esc(def.quote) + '”');
      var meta = el('div', 'row-meta');
      main.appendChild(title); main.appendChild(desc); main.appendChild(quote); main.appendChild(meta);
      var buy = el('button', 'row-buy'); buy.type = 'button';
      buy.addEventListener('click', function () { buyStore(def.id); });
      row.appendChild(icon); row.appendChild(main); row.appendChild(buy);
      list.appendChild(row);
      storeRows[def.id] = { row: row, name: name, owned: owned, desc: desc, quote: quote, meta: meta, buy: buy, icon: icon, def: def };
    });
  }

  function buildDaniel() {
    var list = $('danielList');
    C.daniel.forEach(function (def) {
      var row = el('div', 'row');
      row.innerHTML = '<div class="row-icon">' + esc(def.icon) + '</div>' +
        '<div class="row-main"><div class="row-title"><span>' + esc(def.name) + '</span><span class="row-owned"></span></div>' +
        '<div class="row-desc">' + esc(def.desc) + '</div><div class="row-quote">“' + esc(def.quote) + '”</div></div>';
      var buy = el('button', 'row-buy'); buy.type = 'button';
      buy.addEventListener('click', function () {
        if (E.buyDaniel(S, def.id)) { bump(buy); flash(row); sfx('buy'); afterPurchase(); }
      });
      row.appendChild(buy);
      list.appendChild(row);
      danielRows[def.id] = { row: row, owned: row.querySelector('.row-owned'), buy: buy, def: def };
    });
  }

  var PANDA = [
    { id: 'redPanda', name: 'Red Panda', icon: '🐼', quote: 'Very Kute' },
    { id: 'snack', name: 'Red Panda Snack', icon: '🍎', quote: 'Tasty treat',
      desc: '+15% red panda base effects, +25% bpc, +100% bps.' },
    { id: 'oreo', name: 'Bamboo Flavoured Oreo', icon: '🍪', quote: 'Sugar craze',
      desc: 'Golden benzene click frenzy becomes +1000% bps per click for 5s. +50% bps. +10% benzene back from machinery takeovers.' },
    { id: 'torch', name: 'Daniel Torch', icon: '🔦', quote: 'My eyes finally not benzene after there is light — Daniel probably',
      desc: '×1.25 bps per torch. The first torch unlocks Machinery Takeover.' },
    { id: 'heated', name: 'Heated Cursor', icon: '🔥', quote: 'Torch perk 2',
      desc: 'Automatically buys the most expensive normal-store item you can afford. Needs a torch.' }
  ];

  function pandaDesc(id) {
    if (id !== 'redPanda') return null;
    var n = S.panda.redPanda;
    var texts = [
      'Beginner’s Luck: start every run with 1M benzene. Panda’s ferocity: +50% bpc, +200% bps.',
      'Upgrade 1: +5% bpc and bps for every bamboo ever obtained.',
      'Upgrade 2: +600K base bps for every red panda snack.',
      'Upgrade 3: +800% bps for every red panda snack.'
    ];
    return n < 4 ? 'Next: ' + texts[n] : 'Next: +50% red panda base effects.';
  }

  function buildPanda() {
    var list = $('pandaList');
    PANDA.forEach(function (def) {
      var row = el('div', 'row');
      row.innerHTML = '<div class="row-icon">' + def.icon + '</div>' +
        '<div class="row-main"><div class="row-title"><span>' + esc(def.name) + '</span><span class="row-owned"></span></div>' +
        '<div class="row-desc"></div><div class="row-quote">“' + esc(def.quote) + '”</div></div>';
      var buy = el('button', 'row-buy'); buy.type = 'button';
      buy.addEventListener('click', function () { if (E.buyPanda(S, def.id)) { bump(buy); flash(row); sfx('buy'); afterPurchase(); } });
      row.appendChild(buy);
      var r = { row: row, owned: row.querySelector('.row-owned'), desc: row.querySelector('.row-desc'), buy: buy, def: def };
      if (def.id === 'heated') {
        var lab = el('label', 'row-toggle', '<input type="checkbox"> Auto-buy on');
        r.toggle = lab.querySelector('input');
        r.toggle.addEventListener('change', function () { S.heatedOn = r.toggle.checked; });
        row.querySelector('.row-main').appendChild(lab);
      }
      if (def.desc) r.desc.textContent = def.desc;
      list.appendChild(row);
      pandaRows[def.id] = r;
    });
  }

  function buildAch() {
    var grid = $('achGrid');
    BZ.ACHIEVEMENTS.forEach(function (a, i) {
      if (a.secret && !BZ.ACHIEVEMENTS[i - 1].secret) grid.appendChild(el('div', 'ach-sep', 'Secret achievements'));
      var t = el('div', 'ach' + (a.secret ? ' secret' : ''));
      t.innerHTML = '<div class="ach-name"></div><div class="ach-desc"></div>';
      grid.appendChild(t);
      achEls[a.id] = { el: t, name: t.firstChild, desc: t.lastChild, a: a };
    });
  }

  /* ---------------- actions ---------------- */
  function bump(node) { node.animate && !S.settings.reduceMotion && node.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 160 }); }
  function afterPurchase() { D = E.derive(S); checkAch(); render(true); }

  function buyStore(id) {
    var ok, before = S.items[id] || 0;
    if (id === 'cola') ok = E.buyCola(S);
    else {
      var amt = S.settings.buyAmt;
      ok = E.buyItem(S, id, amt === 'max' ? 'max' : +amt) > 0;
    }
    if (ok) {
      var r = storeRows[id], n = id === 'cola' ? 0 : (S.items[id] || 0);
      bump(r.buy); flash(r.row);
      var rect = r.buy.getBoundingClientRect();
      if (id !== 'cola' && Math.floor(n / C.milestoneEvery) > Math.floor(before / C.milestoneEvery)) {
        floatText(r.def.name + ' ×2!', rect.left + rect.width / 2, rect.top, 'gold');
      }
      sfx('buy');
      afterPurchase();
    }
  }
  function flash(node) {
    if (S.settings.reduceMotion) return;
    node.classList.remove('flash'); void node.offsetWidth; node.classList.add('flash');
  }

  function doClick(x, y) {
    var gain = E.click(S, D);
    D = E.derive(S);
    if (activeTab === 'store') renderStore(); // buttons light up the moment you can afford them
    floatText('+' + fmt(gain), x, y, D.gold1 ? 'gold' : '');
    if (S.settings.particles && !S.settings.reduceMotion) burst(x, y, D.gold1 ? '#ffcc4d' : null);
    sfx('click'); ripple();
    var b = $('bigBenzene');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    clearTimeout(doClick.t); doClick.t = setTimeout(function () { b.classList.remove('pop'); }, 90);
  }

  /* tiny synth sounds (off by default) */
  var actx = null;
  function sfx(kind) {
    if (!S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      var f = { click: 520 + Math.random() * 80, buy: 760, gold: 990, reset: 330, bad: 180 }[kind] || 600;
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (kind === 'bad' ? 0.6 : 1.5), t + 0.08);
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.13);
    } catch (e) { /* audio not available */ }
  }

  function ripple() {
    if (S.settings.reduceMotion) return;
    var w = $('bigBenzene').parentNode;
    if (w.querySelectorAll('.ripple').length > 4) return;
    var r = el('span', 'ripple');
    w.appendChild(r);
    setTimeout(function () { r.remove(); }, 600);
  }

  function floatText(text, x, y, cls) {
    var fx = $('fx');
    if (fx.childElementCount > 80) return;
    var f = el('div', 'float ' + (cls || ''));
    f.textContent = text;
    f.style.left = (x + (Math.random() * 30 - 15)) + 'px';
    f.style.top = (y - 20) + 'px';
    fx.appendChild(f);
    setTimeout(function () { f.remove(); }, 1000);
  }

  function burst(x, y, color) {
    var fx = $('fx');
    for (var i = 0; i < 6; i++) {
      if (fx.childElementCount > 90) return;
      var p = el('div', 'particle');
      var a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 50;
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.setProperty('--dx', Math.cos(a) * r + 'px');
      p.style.setProperty('--dy', Math.sin(a) * r + 'px');
      if (color) p.style.background = color;
      fx.appendChild(p);
      setTimeout((function (n) { return function () { n.remove(); }; })(p), 700);
    }
  }

  var GOLD_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,8 86,29 86,71 50,92 14,71 14,29" fill="#3a2b05" stroke="#ffd966" stroke-width="7" stroke-linejoin="round"/><circle cx="50" cy="50" r="19" fill="none" stroke="#ffcc4d" stroke-width="6"/></svg>';
  function spawnGolden() {
    if (goldens.length >= 3) return;
    var fx = $('fx');
    var g = el('button', 'golden', GOLD_SVG);
    g.type = 'button'; g.setAttribute('aria-label', 'Golden benzene! Click it');
    var w = window.innerWidth, h = window.innerHeight;
    g.style.left = (20 + Math.random() * Math.max(10, w - 114)) + 'px';
    g.style.top = (80 + Math.random() * Math.max(10, h - 180)) + 'px';
    var rec = { node: g, born: performance.now() };
    g.addEventListener('click', function (e) {
      var r = E.clickGolden(S);
      D = E.derive(S);
      var rect = g.getBoundingClientRect();
      var cx = e.clientX || rect.left + rect.width / 2, cy = e.clientY || rect.top + rect.height / 2;
      if (r.type === 1) {
        toast('Click frenzy!', '+' + fmt(r.share * 100) + '% of bps added to every click for ' + r.sec + 's', 'gold');
        floatText('Click frenzy!', cx, cy, 'gold');
      } else {
        toast('Benzene surge!', '+' + fmt(r.boost * 100) + '% bps for ' + r.sec + 's', 'gold');
        floatText('+200% bps!', cx, cy, 'gold');
      }
      if (!S.settings.reduceMotion) burst(cx, cy, '#ffcc4d');
      sfx('gold');
      removeGolden(rec, true);
      checkAch();
    });
    fx.appendChild(g);
    goldens.push(rec);
    announce('A golden benzene appeared. Press G to grab it.');
    rec.timer = setTimeout(function () { removeGolden(rec, false); }, C.golden.lifeSec * 1000);
  }
  function announce(msg) { var n = $('srLive'); n.textContent = ''; setTimeout(function () { n.textContent = msg; }, 30); }
  function removeGolden(rec, instant) {
    var i = goldens.indexOf(rec); if (i < 0) return;
    goldens.splice(i, 1); clearTimeout(rec.timer);
    if (instant) rec.node.remove();
    else { rec.node.classList.add('fading'); setTimeout(function () { rec.node.remove(); }, 1000); }
  }

  function showHelp() {
    modal('How to play', '<ul class="help-list">' +
      '<li><b>Click the benzene</b> to make benzene, then buy items in the <b>Store</b> that make it for you. Every 10 copies of an item double its output.</li>' +
      '<li><b>Golden benzene</b> sometimes appears. Grab it (or press G) for a click frenzy or a +200% surge.</li>' +
      '<li><b>Prestige</b> once you have made ' + fmt(C.prestigeBase) + ' benzene in a run. You restart, but earn 👁️ <b>eyes</b> for the <b>Daniel store</b>. Each prestige needs 1.6× more.</li>' +
      '<li><b>Ascend</b> after 25 prestiges for 🎋 <b>bamboo</b>. Red Panda items are kept forever. Prestiging up to 65 times first gives extra bamboo.</li>' +
      '<li>Own a <b>torch</b> and your machines may rebel at ' + fmt(C.takeover.threshold) + ' benzene. Destroy them fast to get back up to 125%.</li>' +
      '<li>Your game saves itself in this browser every ' + C.autosaveSeconds + ' seconds, and keeps earning for up to ' + C.offlineCapHours + ' hours while you are away.</li>' +
      '</ul>', [{ label: 'Let’s go', cls: 'btn-primary' }]);
  }

  function confirmPrestige() {
    if (!E.canPrestige(S)) return;
    var go = function () {
      var gain = E.prestige(S);
      if (gain) { toast('Prestiged!', '+' + gain + ' eyes. Spend them in the Daniel store.', 'eye'); afterPurchase(); save(); }
    };
    if (!S.settings.confirmReset) return go();
    modal('Prestige?', '<p>You will gain <b>' + E.eyesOnPrestige(S) + ' 👁️ eyes</b>.</p>' +
      '<p>Your benzene and normal-store items reset. Daniel upgrades, eyes and achievements stay.</p>' +
      '<p class="muted">Next requirement: ' + fmt(E.prestigeReq(S) * C.prestigeGrowth) + ' benzene.</p>',
      [{ label: 'Cancel' }, { label: 'Prestige', cls: 'btn-eye', fn: go }]);
  }
  function confirmAscend() {
    if (!E.canAscend(S)) return;
    var go = function () {
      var gain = E.ascend(S);
      if (gain) { toast('Ascended!', '+' + gain + ' bamboo. Visit the Red Panda store.', 'bamboo'); afterPurchase(); save(); }
    };
    if (!S.settings.confirmReset) return go();
    modal('Ascend?', '<p>You will gain <b>' + E.bambooOnAscend(S) + ' 🎋 bamboo</b>.</p>' +
      '<p>Prestiges, eyes and Daniel upgrades reset along with your run. Red Panda items and achievements stay.</p>',
      [{ label: 'Cancel' }, { label: 'Ascend', cls: 'btn-bamboo', fn: go }]);
  }

  function checkAch() {
    var got = E.checkAchievements(S, D);
    got.forEach(function (a) { toast((a.secret ? 'Secret achievement: ' : 'Achievement: ') + a.name, a.desc, a.secret ? 'eye' : 'gold'); });
    if (got.length) D = E.derive(S);
  }

  /* ---------------- rendering ---------------- */
  function renderStore() {
    var amt = S.settings.buyAmt, me = D.mostExpensive;
    C.items.forEach(function (def) {
      var r = storeRows[def.id], n = S.items[def.id] || 0;
      var revealed = n > 0 || S.prestigeTotal > 0 || S.runEarned >= def.cost * 0.4;
      var q = amt === 'max' ? Math.max(1, E.maxAffordable(S, def.id, me)) : +amt;
      var cost = E.itemCost(S, def.id, q, me);
      var can = cost <= S.benzene;
      toggleClass(r.row, 'can', can); toggleClass(r.row, 'locked', !revealed && !can);
      setText(r.name, revealed ? def.name : '???');
      setText(r.icon, revealed ? def.icon : '?');
      r.quote.hidden = !revealed;
      setText(r.owned, n ? '×' + n : '');
      var each = n ? D.itemBps[def.id] / n : def.bps;
      var nextM = (Math.floor(n / C.milestoneEvery) + 1) * C.milestoneEvery;
      var share = D.baseBps > 0 ? D.itemBps[def.id] / D.baseBps : 0;
      setText(r.desc, '+' + fmt(each, { small: 1 }) + ' base bps each' + (n ? ' · ' + fmt(D.itemBps[def.id]) + ' total (' + Math.round(share * 100) + '%)' : ''));
      var pct = ((n % C.milestoneEvery) / C.milestoneEvery) * 100;
      var html = '×2 at ' + nextM + '<span class="mbar"><i style="width:' + pct + '%"></i></span>' + (def.id === me && (S.daniel.coat || 0) >= 1 ? ' · T-shirt discount' : '');
      if (r.meta._h !== html) { r.meta.innerHTML = html; r.meta._h = html; }
      var sub = 'buy ' + (amt === 'max' ? (can ? q : 'max') : q);
      if (!can) sub = waitText(cost - S.benzene) || sub;
      var label = fmt(cost) + '<small>' + sub + '</small>';
      if (r.buy._h !== label) { r.buy.innerHTML = label; r.buy._h = label; }
      r.buy.disabled = !can;
      r.buy.setAttribute('aria-label', 'Buy ' + q + ' ' + def.name + ' for ' + fmt(cost) + ' benzene');
    });
    var cr = storeRows.cola, cc = E.colaCost(S), owned = S.cola >= 1;
    var crev = owned || S.prestigeTotal > 0 || S.runEarned >= C.cola.cost * 0.4;
    toggleClass(cr.row, 'can', !owned && cc <= S.benzene);
    toggleClass(cr.row, 'locked', !crev);
    toggleClass(cr.row, 'maxed', owned);
    setText(cr.name, crev ? C.cola.name : '???');
    setText(cr.icon, crev ? C.cola.icon : '?');
    cr.quote.hidden = !crev;
    setText(cr.owned, owned ? 'owned' : '');
    var sugarLeft = Math.max(0, S.buffs.sugar - S.time);
    setText(cr.meta, owned ? (sugarLeft > 0 ? 'Sugar Rush active: ' + Math.ceil(sugarLeft) + 's' : 'Click the benzene for a Sugar Rush') : '');
    var cl = owned ? 'Owned<small>✓</small>' : fmt(cc) + '<small>' + (cc > S.benzene ? waitText(cc - S.benzene) || 'buy 1' : 'buy 1') + '</small>';
    if (cr.buy._h !== cl) { cr.buy.innerHTML = cl; cr.buy._h = cl; }
    cr.buy.disabled = owned || cc > S.benzene;
  }

  // "in 42s" style hint for things you cannot afford yet (only when it is a reasonable wait)
  function waitText(missing) {
    var rate = S.takeover.active ? D.bps * (1 - C.takeover.bpsSteal) : D.bps;
    if (!(rate > 0)) return '';
    var sec = missing / rate;
    return sec < 86400 * 3 ? 'in ' + BZ.fmtTime(Math.ceil(sec)) : '';
  }

  function renderDaniel() {
    var any = false;
    C.daniel.forEach(function (def) {
      var r = danielRows[def.id], tier = S.daniel[def.id] || 0, maxed = tier >= def.max;
      var can = !maxed && S.eyes >= def.cost;
      any = any || can;
      toggleClass(r.row, 'can', can); toggleClass(r.row, 'maxed', maxed);
      toggleClass(r.row, 'locked', S.eyesTotal === 0 && S.ascends === 0);
      setText(r.owned, tier + ' / ' + def.max);
      var label = maxed ? 'Maxed<small>★</small>' : def.cost + ' 👁️<small>tier ' + (tier + 1) + '</small>';
      if (r.buy._h !== label) { r.buy.innerHTML = label; r.buy._h = label; }
      r.buy.disabled = !can;
      r.buy.setAttribute('aria-label', maxed ? def.name + ' maxed' : 'Buy ' + def.name + ' tier ' + (tier + 1) + ' for ' + def.cost + ' eyes');
    });
    setText($('danielHint'), S.eyesTotal === 0 && S.ascends === 0
      ? 'Prestige to earn eyes. Daniel upgrades stay through prestige and reset on ascend.'
      : 'Bought with eyes. Kept through prestige, lost on ascend. Each prestige gives ' + E.eyesOnPrestige(S) + ' eyes.');
    return any;
  }

  function renderPanda() {
    var any = false, locked = S.bambooTotal === 0;
    PANDA.forEach(function (def) {
      var r = pandaRows[def.id], n = S.panda[def.id] || 0, cost = E.pandaCost(S, def.id);
      var oneTime = def.id === 'heated', owned = oneTime && n >= 1;
      var can = isFinite(cost) && cost <= S.bamboo;
      any = any || can;
      toggleClass(r.row, 'can', can); toggleClass(r.row, 'locked', locked || (!isFinite(cost) && !owned));
      toggleClass(r.row, 'maxed', owned);
      setText(r.owned, oneTime ? (owned ? 'owned' : '') : (n ? '×' + n : ''));
      if (def.id === 'redPanda') setText(r.desc, pandaDesc('redPanda'));
      var label;
      if (owned) label = 'Owned<small>✓</small>';
      else if (!isFinite(cost)) label = '—<small>' + (def.id === 'heated' ? 'needs a torch' : 'needs a panda') + '</small>';
      else label = cost + ' 🎋<small>buy 1</small>';
      if (r.buy._h !== label) { r.buy.innerHTML = label; r.buy._h = label; }
      r.buy.disabled = !can;
      r.buy.setAttribute('aria-label', owned ? def.name + ' owned' : !isFinite(cost) ? def.name + ' locked' : 'Buy ' + def.name + ' for ' + cost + ' bamboo');
      if (r.toggle) { r.toggle.parentNode.hidden = !owned; r.toggle.checked = S.heatedOn; }
    });
    setText($('pandaHint'), locked ? 'Ascend (25 prestiges) to earn bamboo. Red Panda items are kept forever.' : 'Bought with bamboo. Kept forever.');
    var P = C.panda;
    var html = '🎋 Passive: each bamboo you hold gives +' + P.passiveBps * 100 + '% bps and +' + P.passiveBpc * 100 + '% bpc. ' +
      'Now: <b>+' + fmt(S.bamboo * P.passiveBps * 100) + '% bps</b>, <b>+' + fmt(S.bamboo * P.passiveBpc * 100) + '% bpc</b>.';
    var pp = $('pandaPassive');
    if (pp._h !== html) { pp.innerHTML = html; pp._h = html; }
    return any;
  }

  function renderAch() {
    var n = 0, sec = 0, allNormal = true;
    BZ.ACHIEVEMENTS.forEach(function (a) {
      var r = achEls[a.id], got = !!S.ach[a.id];
      if (got) { if (a.secret) sec++; else n++; } else if (!a.secret) allNormal = false;
      toggleClass(r.el, 'got', got);
      var hide = a.secret && !got;
      setText(r.name, hide ? '???' : a.name);
      setText(r.desc, hide ? 'A secret achievement.' : a.desc);
    });
    setText($('achCount'), n + ' / 47' + (sec ? ' · ' + sec + ' / 8 secret' : ''));
    setText($('achBonus'), 'Each achievement gives +0.5% bps, secret ones +10%. Current bonus: ×' + D.achMult.toFixed(3) + ' bps.');
    return n + sec;
  }

  function renderStats() {
    var rows = [
      ['Benzene this run', fmt(S.runEarned)], ['Benzene all time', fmt(S.totalEarned)],
      ['Benzene per second', fmt(D.bps)], ['Highest bps', fmt(S.highestBps)], ['Benzene per click', fmt(D.bpc)],
      ['Clicks', fmt(S.clicks)], ['Benzene from clicks', fmt(S.clickEarned)], ['Golden benzene clicked', fmt(S.goldenClicks)],
      ['Golden benzene rate', D.goldPerMin.toFixed(1) + ' / min'], ['Machinery takeovers', fmt(S.takeovers)],
      null,
      ['Prestiges (this ascension)', fmt(S.prestigeAsc)], ['Prestiges (all time)', fmt(S.prestigeTotal)],
      ['Eyes earned', fmt(S.eyesTotal)], ['Ascends', fmt(S.ascends)], ['Bamboo earned', fmt(S.bambooTotal)],
      null,
      ['Base bps from items', fmt(D.baseBps)], ['Daniel bonus', '×' + fmt(D.danielMult, { small: 2 })],
      ['Red panda bonus', '×' + fmt(D.pandaMult, { small: 2 })], ['Torch bonus', '×' + fmt(D.torchMult, { small: 2 })],
      ['Achievement bonus', '×' + D.achMult.toFixed(3)],
      null,
      ['Time this run', BZ.fmtTime(S.runTime)], ['Total play time', BZ.fmtTime(S.time)]
    ];
    var html = rows.map(function (r) { return r ? '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>' : '<div class="sep"></div>'; }).join('');
    var sl = $('statsList');
    if (sl._h !== html) { sl.innerHTML = html; sl._h = html; }
  }

  function renderBuffs() {
    var t = S.time, out = [];
    if (D.gold1) out.push('<span class="buff buff-gold">⚡ Click frenzy +' + fmt(S.buffs.gold1Share * 100) + '% bps/click <b>' + Math.ceil(S.buffs.gold1 - t) + 's</b></span>');
    if (D.gold2) out.push('<span class="buff buff-gold">✨ Surge +200% bps <b>' + Math.ceil(S.buffs.gold2 - t) + 's</b></span>');
    if (D.sugar) out.push('<span class="buff buff-sugar">🥤 Sugar Rush +1% <b>' + Math.ceil(S.buffs.sugar - t) + 's</b></span>');
    var html = out.join('');
    var b = $('buffs');
    if (b._h !== html) { b.innerHTML = html; b._h = html; }
    toggleClass($('bigBenzene'), 'gold-on', D.gold1 || D.gold2);
  }

  function renderReset() {
    var req = E.prestigeReq(S), prog = Math.min(1, S.runEarned / req);
    $('prestigeBar').style.width = (prog * 100).toFixed(1) + '%';
    setText($('prestigeCount'), S.prestigeAsc ? '(' + S.prestigeAsc + ' this ascension)' : '');
    setText($('prestigeSub'), E.canPrestige(S)
      ? 'Ready: +' + E.eyesOnPrestige(S) + ' eyes'
      : fmt(S.runEarned) + ' / ' + fmt(req) + ' this run' + (waitText(req - S.runEarned) ? ' · ' + waitText(req - S.runEarned) : ''));
    $('prestigeBtn').disabled = !E.canPrestige(S);
    toggleClass($('prestigeBtn'), 'ready', E.canPrestige(S));
    toggleClass($('ascendBtn'), 'ready', E.canAscend(S));
    var showAsc = S.prestigeAsc > 0 || S.ascends > 0;
    $('ascendRow').hidden = !showAsc;
    if (showAsc) {
      setText($('ascendSub'), E.canAscend(S) ? 'Ready: +' + E.bambooOnAscend(S) + ' bamboo' : S.prestigeAsc + ' / ' + C.ascendPrestiges + ' prestiges');
      $('ascendBtn').disabled = !E.canAscend(S);
    }
    var to = S.takeover, box = $('takeover');
    box.hidden = !to.active;
    if (to.active) {
      setText($('toStolen'), fmt(to.stolen));
      setText($('toPct'), Math.round(E.takeoverReturn(S) * 100) + '%');
    }
  }

  function setDot(tab, on) {
    var t = document.querySelector('.tab[data-tab="' + tab + '"]');
    var d = t.querySelector('.dot');
    if (on && !d) t.appendChild(el('span', 'dot'));
    else if (!on && d) d.remove();
  }

  function danielAffordable() {
    return C.daniel.some(function (def) { return (S.daniel[def.id] || 0) < def.max && S.eyes >= def.cost; });
  }
  function pandaAffordable() {
    return ['redPanda', 'snack', 'oreo', 'torch', 'heated'].some(function (id) { return E.pandaCost(S, id) <= S.bamboo; });
  }

  // Cheap counter refresh, run every animation frame so the numbers roll smoothly.
  function renderCounters() {
    // interpolate between 20 Hz logic ticks so the counter rolls instead of stepping
    var since = Math.min(0.1, (performance.now() - lastLogic) / 1000);
    var rate = D ? D.bps * (S.takeover.active ? 1 - C.takeover.bpsSteal : 1) : 0;
    var b = fmt(Math.floor(Math.min(Number.MAX_VALUE, S.benzene + rate * since)));
    setText($('benzene'), b);
    setText($('miniBenzene'), b);
  }

  // Full refresh (10× a second). Hidden tabs are skipped; their badges use cheap checks.
  function render() {
    D = D || E.derive(S);
    renderCounters();
    setText($('bps'), fmt(D.bps, { small: 1 }));
    setText($('bpc'), fmt(D.bpc, { small: 1 }));
    setText($('miniBps'), fmt(D.bps, { small: 1 }) + '/s');
    setText($('eyes'), fmt(S.eyes)); setText($('eyes2'), fmt(S.eyes));
    setText($('bamboo'), fmt(S.bamboo)); setText($('bamboo2'), fmt(S.bamboo));
    renderBuffs(); renderReset();
    if (activeTab === 'store') renderStore();
    else if (activeTab === 'daniel') renderDaniel();
    else if (activeTab === 'panda') renderPanda();
    else if (activeTab === 'ach') renderAch();
    else if (activeTab === 'stats') renderStats();
    setDot('daniel', activeTab !== 'daniel' && danielAffordable());
    setDot('panda', activeTab !== 'panda' && pandaAffordable());
    var achN = Object.keys(S.ach).length;
    if (activeTab === 'ach') seenAch = achN;
    setDot('ach', activeTab !== 'ach' && achN > seenAch);
  }

  /* ---------------- loop ---------------- */
  function logic() {
    var now = performance.now();
    var dt = (now - lastLogic) / 1000;
    lastLogic = now;
    if (dt <= 0) return;
    if (dt > 5) { // device slept or tab was frozen
      var r = E.offlineGain(S, dt);
      if (r.gain > 0) toast('While you were away', 'Made ' + fmt(r.gain) + ' benzene in ' + BZ.fmtTime(dt), '');
      D = E.derive(S);
      return;
    }
    var ev = E.tick(S, dt);
    D = E.derive(S);
    if (ev.takeover) {
      toast('Machinery takeover!', 'Your machines are stealing benzene. Destroy them fast for 125% back!', 'danger');
      sfx('bad');
    }
    if (Math.random() < E.goldenChance(S, dt, D)) spawnGolden();
    if (now - lastAch > 500) { lastAch = now; checkAch(); }
    if (now - lastSave > C.autosaveSeconds * 1000) save();
    if (now - lastTitle > 1000) { lastTitle = now; document.title = fmt(Math.floor(S.benzene)) + ' benzene · Benzene Clicker'; }
  }

  function frame() {
    var now = performance.now();
    if (now - lastRender > 100) { lastRender = now; render(); }
    else renderCounters();
    requestAnimationFrame(frame);
  }

  /* ---------------- wiring ---------------- */
  function switchTab(name) {
    activeTab = name;
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = t.dataset.tab === name;
      toggleClass(t, 'active', on); t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.tab-body').forEach(function (b) { b.hidden = b.id !== 'tab-' + name; });
    render(true);
  }

  function applySettings() {
    BZ.fmt.notation = S.settings.notation;
    $('setSci').checked = S.settings.notation === 'sci';
    $('setParticles').checked = S.settings.particles;
    $('setSound').checked = S.settings.sound;
    $('setMotion').checked = S.settings.reduceMotion;
    $('setConfirm').checked = S.settings.confirmReset;
    toggleClass(document.body, 'reduce-motion', S.settings.reduceMotion);
    document.querySelectorAll('#buyAmt button').forEach(function (b) { toggleClass(b, 'active', String(S.settings.buyAmt) === b.dataset.amt); });
  }

  function wire() {
    var big = $('bigBenzene');
    big.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      doClick(e.clientX, e.clientY);
    });
    big.addEventListener('click', function (e) {
      if (e.detail !== 0) return; // keyboard activation only; pointer handled above
      var r = big.getBoundingClientRect();
      doClick(r.left + r.width / 2, r.top + r.height / 3);
    });
    big.addEventListener('keydown', function (e) { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
    big.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // Mini clicker + compact counter once the big benzene scrolls away (phones)
    var mini = $('miniClick');
    mini.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault(); doClick(e.clientX, e.clientY - 30);
      mini.classList.remove('pop'); void mini.offsetWidth; mini.classList.add('pop');
    });
    mini.addEventListener('click', function (e) {
      if (e.detail !== 0) return;
      var r = mini.getBoundingClientRect(); doClick(r.left + r.width / 2, r.top);
    });
    mini.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { toggleClass(document.body, 'bank-off', !en[0].isIntersecting); }).observe($('benzene'));
      new IntersectionObserver(function (en) {
        mini.hidden = en[0].isIntersecting || window.innerWidth > 820;
      }).observe(big);
    }

    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { switchTab(t.dataset.tab); });
      t.addEventListener('keydown', function (e) { // arrow keys move between tabs
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -2;
        if (j === -2) return;
        e.preventDefault(); j = (j + tabs.length) % tabs.length;
        tabs[j].focus(); switchTab(tabs[j].dataset.tab);
      });
    });
    document.addEventListener('keydown', function (e) { // G grabs a golden benzene
      if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && $('modal').hidden && goldens.length &&
          !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) goldens[0].node.click();
    });
    document.querySelectorAll('#buyAmt button').forEach(function (b) {
      b.addEventListener('click', function () { S.settings.buyAmt = b.dataset.amt === 'max' ? 'max' : +b.dataset.amt; applySettings(); render(true); });
    });
    $('prestigeBtn').addEventListener('click', confirmPrestige);
    $('helpBtn').addEventListener('click', showHelp);
    $('ascendBtn').addEventListener('click', confirmAscend);
    $('toDestroy').addEventListener('click', function () {
      var pct = Math.round(E.takeoverReturn(S) * 100);
      var back = E.destroyMachines(S);
      if (back > 0) { toast('Machines destroyed!', 'Recovered ' + fmt(back) + ' benzene (' + pct + '%).', 'gold'); afterPurchase(); }
    });

    $('setSci').addEventListener('change', function (e) { S.settings.notation = e.target.checked ? 'sci' : 'short'; applySettings(); render(true); });
    $('setParticles').addEventListener('change', function (e) { S.settings.particles = e.target.checked; });
    $('setSound').addEventListener('change', function (e) { S.settings.sound = e.target.checked; sfx('buy'); });
    $('setMotion').addEventListener('change', function (e) { S.settings.reduceMotion = e.target.checked; applySettings(); });
    $('setConfirm').addEventListener('change', function (e) { S.settings.confirmReset = e.target.checked; });
    $('saveBtn').addEventListener('click', function () { save(true); });
    $('exportBtn').addEventListener('click', function () {
      var code = E.exportSave(S);
      modal('Export save', '<p>Copy this code somewhere safe.</p><textarea id="exportText" readonly>' + esc(code) + '</textarea>',
        [{ label: 'Copy', fn: function () {
          var ta = $('exportText'); ta.select();
          if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { toast('Copied to clipboard'); }, function () {});
          else { try { document.execCommand('copy'); toast('Copied to clipboard'); } catch (e) {} }
          return false;
        } }, { label: 'Done', cls: 'btn-primary' }]);
    });
    $('importBtn').addEventListener('click', function () {
      modal('Import save', '<p>Paste a save code. This replaces your current game.</p><textarea id="importText"></textarea>',
        [{ label: 'Cancel' }, { label: 'Import', cls: 'btn-primary', fn: function () {
          try {
            var ns = E.importSave($('importText').value);
            clearGoldens(); S = ns; S.lastSeen = Date.now(); D = E.derive(S); applySettings(); save(); render(true);
            toast('Save imported');
          } catch (e) { toast('That code did not work', 'Check that you copied all of it.', 'danger'); return false; }
        } }]);
    });
    $('resetBtn').addEventListener('click', function () {
      modal('Wipe your save?', '<p>This deletes <b>everything</b>: benzene, eyes, bamboo and achievements. It cannot be undone.</p>',
        [{ label: 'Keep my save', cls: 'btn-primary' }, { label: 'Wipe it', cls: 'btn-danger', fn: function () {
          clearGoldens(); S = E.newState(); D = E.derive(S); applySettings(); save(); render(true); toast('Save wiped', 'Fresh start.');
        } }]);
    });

    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('pagehide', function () { save(); });
  }
  function clearGoldens() { goldens.slice().forEach(function (g) { removeGolden(g, true); }); }

  function start() {
    buildStore(); buildDaniel(); buildPanda(); buildAch();
    load();
    D = E.derive(S);
    E.checkAchievements(S, D);
    seenAch = Object.keys(S.ach).length;
    applySettings(); wire();
    lastLogic = lastSave = performance.now();
    render(true);
    setInterval(logic, 1000 / C.tickRate);
    requestAnimationFrame(frame);
    BZ.debug = { state: function () { return S; }, spawnGolden: spawnGolden, save: save };
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
