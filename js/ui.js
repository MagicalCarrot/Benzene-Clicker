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
  var ic = function (n, c) { return BZ.Art.icon(n, c); };
  var ITEM_IC = { tea: 'cola', noodle: 'flask', bun: 'snack', cursor: 'cursor', tshirt: 'tshirt', ipad: 'ipad', minecraft: 'minecraft', dirole: 'dirole', formula: 'formula', hood: 'hood', column: 'column', cracking: 'cracking', refinery: 'refinery', cola: 'cola' };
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
    if (ok) pushHistory(data);
    lastSave = performance.now();
    setText($('saveInfo'), ok ? 'Last saved ' + new Date().toLocaleTimeString() + '.' : 'Saving is blocked in this browser (private mode?).');
    if (manual) toast(ok ? 'Game saved' : 'Could not save', null, ok ? '' : 'danger');
  }

  // [v4] save history: up to 5 saves, at least an hour apart
  var HIST = C.saveKey + '-history';
  function readHistory() { try { var h = JSON.parse(localStorage.getItem(HIST) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return []; } }
  function pushHistory(data) {
    var h = readHistory(), now = Date.now();
    if (h.length && now - h[h.length - 1].t < 3600e3) return;
    h.push({ t: now, data: data }); while (h.length > 5) h.shift();
    try { localStorage.setItem(HIST, JSON.stringify(h)); } catch (e) { /* storage full: keep going without history */ }
  }
  function renderHistory() {
    var h = readHistory(), box = $('saveHistory');
    var html = h.length ? '<div class="muted">Older saves (one an hour, last 5):</div>' + h.slice().reverse().map(function (x, i) {
      var b = 0; try { b = JSON.parse(x.data).benzene; } catch (e) {}
      return '<div class="hist-row"><span>' + new Date(x.t).toLocaleString() + ' · ' + fmt(b) + ' benzene</span><button type="button" class="btn" data-hist="' + (h.length - 1 - i) + '">Restore</button></div>';
    }).join('') : '<div class="muted">Older saves appear here, one an hour (the last 5).</div>';
    setHTML(box, html);
  }
  function restoreHistory(i) {
    var x = readHistory()[i]; if (!x) return;
    modal('Restore this save?', '<p>Your game goes back to <b>' + new Date(x.t).toLocaleString() + '</b>. Your current progress is kept as a backup copy you can restore the same way.</p>',
      [{ label: 'Cancel' }, { label: 'Restore', cls: 'btn-primary', fn: function () {
        try { var ns = E.deserialize(x.data); var cur = E.serialize(S); var h = readHistory(); h.push({ t: Date.now(), data: cur }); while (h.length > 5) h.shift(); try { localStorage.setItem(HIST, JSON.stringify(h)); } catch (e) {} BZ.debug.replace(ns); toast('Save restored', null, ''); }
        catch (e) { toast('Could not restore', 'That save could not be read.', 'danger'); }
      } }]);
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
    if (BZ.Sound) BZ.Sound.init(S);   // [v6] loads your own sound files from IndexedDB
    if (away > 10) welcomeBack(away);
    S.lastSeen = Date.now();
  }

  // the "Welcome back" card: earnings while away, plus what they can grow now (debug.html calls this too)
  function welcomeBack(away) {
    var r = E.offlineGain(S, away);
    if (!(r.gain > 0)) return r;
    modal('Welcome back!', '<p>You were away for <b>' + BZ.fmtTime(away) + '</b>' +
      (away > r.sec ? ' (earnings capped at ' + C.offlineCapHours + 'h)' : '') +
      '.</p><p>Your lab made <b>' + fmt(r.gain) + '</b> benzene while you were gone.</p>' + labReport(away) + awayShopping() +
      (S.takeover.active ? '<p>' + ic('warn') + ' Your machines are still stealing. Destroy them!</p>' : ''),
      E.smartBuyUnlocked(S)
        ? [{ label: 'Later' }, { label: 'Smart buy now', cls: 'btn-primary', fn: function () { var n = E.smartBuy(S); if (n) toast('Smart buy', n === 1 ? L('Bought 1 thing with your offline benzene.') : LF('Bought {0} things with your offline benzene.', n), ''); afterPurchase(); } }]
        : [{ label: 'Nice', cls: 'btn-primary' }]);
    return r;
  }
  // [v4] two short lines of story about what the lab did while you were away
  var REPORT = [
    function () { var n = S.items.ipad || 0; return n ? 'Daniel reorganised ' + n + ' iPads by battery level.' : ''; },
    function () { var n = S.items.cursor || 0; return n ? n + ' cursors kept clicking. Nobody told them to stop.' : ''; },
    function () { return (S.items.minecraft || 0) ? 'The Minecraft server added a new wing to the lab.' : ''; },
    function () { return (S.items.dirole || 0) ? 'Someone solved an integral on the whiteboard and left it there.' : ''; },
    function () { return (S.items.hood || 0) ? 'The fume hoods ran all night. The air is very clean.' : ''; },
    function () { return (S.items.refinery || 0) ? 'Two tankers came and went.' : ''; },
    function () { return S.ascends ? 'The red pandas ate most of the bamboo snacks.' : ''; },
    function () { return 'Billy fell asleep on the bench and woke up with a hexagon print on his face.'; }
  ];
  function labReport(away) {
    var lines = REPORT.map(function (f) { return f(); }).filter(Boolean);
    if (away < 600 || !lines.length) return '';
    var a = lines[Math.floor(Math.random() * lines.length)], b = lines[Math.floor(Math.random() * lines.length)];
    return '<p class="muted">' + esc(a) + (b !== a ? ' ' + esc(b) : '') + '</p>';
  }
  // "While you were away": the buildings your new benzene can buy right now, with a preview of each scene
  function awayShopping() {
    var me = E.derive(S).mostExpensive, rows = [];
    C.items.forEach(function (def) {
      var n = S.items[def.id] || 0, q = E.maxAffordable(S, def.id, me);
      if (n > 0 && q > 0) rows.push({ def: def, n: n, q: q, v: E.itemCost(S, def.id, q, me) });
    });
    rows.sort(function (a, b) { return b.v - a.v; });
    if (!rows.length) return '';
    return '<p>Choose one of these: your benzene can buy any one of them, not all together.</p><div class="away-list">' + rows.slice(0, 3).map(function (r) {
      return '<div class="away-row"><div class="away-name">' + esc(r.def.name) + ' <span>+' + r.q + '</span></div>' +
        '<div class="row-scene away-scene">' + BZ.Scenes.svg(r.def.id, r.n + r.q) + '</div></div>';
    }).join('') + '</div>';
  }

  /* ---------------- toasts & modal ---------------- */
  // [v5] toast queue: at most 2 on screen; a toast with the same title as one showing or waiting is merged into it (×N)
  var toastQ = [], toastOn = [], TOAST_MAX = 2, TOAST_WAIT = 8;
  function toastHtml(x) { return '<b>' + esc(x.title) + (x.n > 1 ? ' <span class="toast-n">×' + x.n + '</span>' : '') + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : ''); }
  function toastShow(x) {
    var node = el('div', 'toast ' + (x.cls || ''), toastHtml(x));
    x.node = node; toastOn.push(x); $('toasts').appendChild(node);
    x.timer = setTimeout(function () { toastHide(x); }, toastQ.length ? 2600 : 3800);
  }
  function toastHide(x) {
    var i = toastOn.indexOf(x); if (i < 0) return;
    toastOn.splice(i, 1); x.node.classList.add('out');
    setTimeout(function () { x.node.remove(); }, 320);
    if (toastQ.length) toastShow(toastQ.shift());
  }
  function toast(title, sub, cls) {
    var same = toastOn.concat(toastQ).filter(function (x) { return x.title === title; })[0];
    if (same) {
      same.n++; same.sub = sub; if (cls === 'danger') same.cls = cls;
      if (same.node) { same.node.innerHTML = toastHtml(same); clearTimeout(same.timer); same.timer = setTimeout(function () { toastHide(same); }, 3800); }
      return;
    }
    var x = { title: title, sub: sub, cls: cls, n: 1 };
    if (toastOn.length < TOAST_MAX) { toastShow(x); return; }
    if (cls === 'danger') toastQ.unshift(x); else toastQ.push(x);
    while (toastQ.length > TOAST_WAIT) toastQ.splice(toastQ.length - 1, 1);
  }

  var modalKeyHandler = null, modalReturnFocus = null;
  function closeModal() {
    $('modal').hidden = true; toggleClass($('modal').querySelector('.modal-card'), 'modal-wide', false);
    if (modalKeyHandler) document.removeEventListener('keydown', modalKeyHandler);
    modalKeyHandler = null;
    if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus();
  }
  function modal(title, html, actions) {
    if (modalKeyHandler) document.removeEventListener('keydown', modalKeyHandler);
    if ($('modal').hidden) modalReturnFocus = document.activeElement;
    var tr = BZ.I18N ? BZ.I18N.t : function (x) { return x; };
    $('modalTitle').textContent = tr(title);
    $('modalBody').innerHTML = html;
    var box = $('modalActions'); box.innerHTML = '';
    (actions || [{ label: 'OK', cls: 'btn-primary' }]).forEach(function (a) {
      var b = el('button', 'btn ' + (a.cls || ''), esc(tr(a.label)));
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
    C.items.concat([C.cola]).concat(C.snacks).forEach(function (def) {
      var row = el('div', 'row');
      var icon = el('div', 'row-icon', ic(ITEM_IC[def.id]));
      var main = el('div', 'row-main');
      var title = el('div', 'row-title');
      var name = el('span', 'row-name', esc(def.name));
      var owned = el('span', 'row-owned');
      title.appendChild(name); title.appendChild(owned);
      var snk = E.snackDef(def.id);
      var desc = el('div', 'row-desc', def.id === 'cola'
        ? 'Clicking the benzene keeps Sugar Rush going: +1% bps for 30s after your last click. One-time purchase.'
        : snk ? snackDesc(snk) : '+' + fmt(def.bps) + ' bps each');
      var quote = el('div', 'row-quote', '“' + esc(def.quote) + '”');
      var meta = el('div', 'row-meta');
      var starsEl = el('span', 'row-stars');
      if (def.id !== 'cola' && !snk) title.appendChild(starsEl);
      main.appendChild(title); main.appendChild(desc); main.appendChild(quote); main.appendChild(meta);
      var buy = el('button', 'row-buy'); buy.type = 'button';
      buy.addEventListener('click', function () { withUndo('Bought ' + def.name, function () { buyStore(def.id); }); });
      row.appendChild(icon); row.appendChild(main); row.appendChild(buy);
      var scene = el('div', 'row-scene'); scene.hidden = true;
      if (def.id !== 'cola' && !snk) row.appendChild(scene);
      list.appendChild(row);
      storeRows[def.id] = { row: row, name: name, owned: owned, desc: desc, quote: quote, meta: meta, buy: buy, icon: icon, def: def, scene: scene, stars: starsEl };
    });
  }

  function snackDesc(sn) {
    if (!sn.sec) return (sn.effect === 'bpc' ? '+' + Math.round(sn.value * 100) + '% benzene per click' : '+' + Math.round(sn.value * 100) + '% bps') + ', always on. One-time purchase.';
    return 'Clicking the benzene keeps it going: ' + (sn.effect === 'bps' ? '+' + Math.round(sn.value * 100) + '% bps' : 'golden benzene ' + Math.round(sn.value * 100) + '% more often') +
      ' for ' + sn.sec + 's after your last click. One-time purchase.';
  }
  function buildDaniel() {
    var list = $('danielList');
    C.daniel.forEach(function (def) {
      var row = el('div', 'row');
      row.innerHTML = '<div class="row-icon">' + ic(def.id) + '</div>' +
        '<div class="row-main"><div class="row-title"><span>' + esc(def.name) + '</span><span class="row-owned"></span></div>' +
        '<div class="row-desc">' + esc(def.desc) + '</div><div class="row-quote">“' + esc(def.quote) + '”</div></div>';
      var buy = el('button', 'row-buy'); buy.type = 'button';
      buy.addEventListener('click', function () {
        if (withUndo('Bought ' + def.name, function () { return E.buyDaniel(S, def.id); })) { bump(buy); flash(row); sfx('upgrade'); afterPurchase(); }
      });
      row.appendChild(buy);
      list.appendChild(row);
      danielRows[def.id] = { row: row, owned: row.querySelector('.row-owned'), buy: buy, def: def };
    });
  }

  var PANDA = [
    { id: 'redPanda', name: 'Red Panda', icon: 'panda', quote: 'Very Kute' },
    { id: 'snack', name: 'Red Panda Snack', icon: 'snack', quote: 'Tasty treat',
      desc: '+15% red panda base effects, +25% bpc, +100% bps.' },
    { id: 'oreo', name: 'Bamboo Flavoured Oreo', icon: 'oreo', quote: 'Sugar craze',
      desc: 'Golden benzene click frenzy becomes +1000% bps per click for 5s. +50% bps. +10% benzene back from machinery takeovers.' },
    { id: 'torch', name: 'Daniel Torch', icon: 'torch', quote: 'My eyes finally not benzene after there is light — Daniel probably',
      desc: '×1.25 bps per torch. The first torch unlocks Machinery Takeover.' },
    { id: 'heated', name: 'Heated Cursor', icon: 'heated', quote: 'Torch perk 2',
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
      row.innerHTML = '<div class="row-icon">' + ic(def.icon) + '</div>' +
        '<div class="row-main"><div class="row-title"><span>' + esc(def.name) + '</span><span class="row-owned"></span></div>' +
        '<div class="row-desc"></div><div class="row-quote">“' + esc(def.quote) + '”</div></div>';
      var buy = el('button', 'row-buy'); buy.type = 'button';
      buy.addEventListener('click', function () { if (E.buyPanda(S, def.id)) { bump(buy); flash(row); sfx('upgrade'); afterPurchase(); } });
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

  var branchEls = {};
  function achCard(a) {
    var t = el('div', 'ach' + (a.secret ? ' secret' : ''));
    t.innerHTML = '<div class="ach-name"></div><div class="ach-desc"></div>';
    achEls[a.id] = { el: t, name: t.firstChild, desc: t.lastChild, a: a };
    return t;
  }
  // Achievements as a tree: a trunk of milestones, each with a side branch. A full branch gives +2% bps.
  function buildAch() {
    var grid = $('achGrid'), T = BZ.ACH_TREE, kids = E.branchKids(), byId = {};
    BZ.ACHIEVEMENTS.forEach(function (a) { byId[a.id] = a; });
    T.trunk.forEach(function (id, i) {
      var row = el('div', 'tnode-row' + (i === T.trunk.length - 1 ? ' last' : ''));
      var trunk = el('div', 'trunk', '<i></i>'), col = el('div', 'tcol');
      col.appendChild(achCard(byId[id]));
      if (kids[id]) {
        var br = el('div', 'branch');
        kids[id].forEach(function (k) { if (byId[k] && !byId[k].secret) br.appendChild(achCard(byId[k])); });
        var tag = el('div', 'done-tag'); br.appendChild(tag);
        col.appendChild(br);
        branchEls[id] = { el: br, tag: tag, kids: kids[id] };
      }
      row.appendChild(trunk); row.appendChild(col);
      achEls[id].trunk = trunk;
      grid.appendChild(row);
    });
    var gate = el('div', 'gate'); gate.id = 'achGate'; grid.appendChild(gate);
    var sg = el('div', 'secret-grid');
    BZ.ACHIEVEMENTS.forEach(function (a) { if (a.secret) sg.appendChild(achCard(a)); });
    grid.appendChild(sg);
  }

  // [v4] chemist cards on the Awards tab
  // [v5] molecule gallery: everything you have made, with its first date
  function renderGallery() {
    var box = $('galleryBox'), g = S.gallery, key = Object.keys(g).join(',');
    if (box._k === key) return; box._k = key;
    var day = function (ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var items = [];
    C.mols.forEach(function (m) {
      var got = m.id === 'benzene' || g[m.id];
      items.push('<div class="gal' + (got ? '' : ' lock') + '">' + (got ? BZ.Art.molecule(m.rings, { R: 9, pad: 3 }).svg : '<span class="gal-q">?</span>') +
        '<b>' + (got ? esc(m.name) : '???') + '</b><small>' + (got ? formula(m) + ' · ' + BZ.Art.clar(m.rings).count + ' Clar' + (g[m.id] ? ' · ' + day(g[m.id]) : '') : 'not made yet') + '</small></div>');
    });
    if (g.circumcoronene) items.push('<div class="gal"><span class="gal-q">C₅₄</span><b>Circumcoronene</b><small>C<sub>54</sub>H<sub>18</sub> · ' + day(g.circumcoronene) + '</small></div>');
    if (g.circumcircumcoronene) items.push('<div class="gal"><span class="gal-q">C₉₆</span><b>Circumcircumcoronene</b><small>C<sub>96</sub>H<sub>24</sub> · ' + day(g.circumcircumcoronene) + '</small></div>');
    if (S.tiles > 0) { var sh = E.sheetFormula(S.tiles); items.push('<div class="gal"><span class="gal-q">▦</span><b>Graphene sheet</b><small>' + S.tiles + ' tile' + (S.tiles === 1 ? '' : 's') + ' · C<sub>' + sh.C + '</sub>H<sub>' + sh.H + '</sub> · H/C ' + (sh.H / sh.C).toFixed(3) + '</small></div>'); }
    Object.keys(g).filter(function (k) { return k.indexOf('aza:') === 0; }).sort().forEach(function (k) {
      items.push('<div class="gal"><span class="gal-q gal-n">N</span><b>' + esc(k.slice(4)) + '</b><small>N ring · ' + day(g[k]) + '</small></div>'); });
    C.dyes.forEach(function (d) { if (g['dye:' + d.id]) items.push('<div class="gal"><i class="sw gal-sw" style="background:' + d.color + '"></i><b>' + esc(d.name) + '</b><small>' + esc(d.f) + ' · ' + day(g['dye:' + d.id]) + '</small></div>'); });
    var nAza = Object.keys(g).filter(function (k) { return k.indexOf('aza:') === 0; }).length;
    box.innerHTML = '<h3>' + ic('ring') + ' Molecule gallery</h3><p class="muted">Every molecule you have made, with its formula, its Clar sextets and the day you first made it. Named N rings: ' + nAza +
      ' of 14, dyes: ' + countOwn(S.dyes) + ' of ' + C.dyes.length + '.</p><div class="gallery">' + items.join('') + '</div>';
  }
  function countOwn(m) { var n = 0; for (var k in m) if (m[k]) n++; return n; }
  function renderCards() {
    var box = $('cardsBox'), n = Object.keys(S.cards).length;
    var key = Object.keys(S.cards).sort().join();
    if (box._k === key) return; box._k = key;
    box.innerHTML = '<div class="cards-head"><b>Chemist cards</b><span class="muted">' + n + ' / ' + C.cards.length + ' · +' + n + '% bps</span></div><div class="cards">' +
      C.cards.map(function (c) {
        var got = S.cards[c.id];
        return '<div class="card' + (got ? ' got' : '') + '"><div class="card-y">' + (got ? c.year : '????') + '</div><div class="card-n">' + (got ? esc(c.name) : '???') + '</div><div class="card-f">' + esc(got ? c.fact : c.how) + '</div></div>';
      }).join('') + '</div>';
  }

  /* ---------------- actions ---------------- */
  function bump(node) { node.animate && !S.settings.reduceMotion && node.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 160 }); }
  function afterPurchase() { D = E.derive(S); checkAch(); render(true); }
  // [v4] Undo for the last purchase, for 5 s
  var undoRec = null;
  function withUndo(label, fn) {
    var snap = E.buySnapshot(S), r = fn(), u = E.makeUndo(snap, S);
    if (u) {
      undoRec = u; setText($('undoText'), label);
      var pill = $('undoPill'); pill.hidden = false;
      clearTimeout(withUndo.t); withUndo.t = setTimeout(function () { pill.hidden = true; undoRec = null; }, 5000);
    }
    return r;
  }
  function doUndo() {
    if (!undoRec) return;
    E.applyUndo(S, undoRec); undoRec = null; $('undoPill').hidden = true;
    toast('Purchase undone', null, ''); afterPurchase();
  }

  function buyStore(id) {
    var ok, before = S.items[id] || 0;
    if (id === 'cola') ok = E.buyCola(S);
    else if (E.snackDef(id)) ok = E.buySnack(S, id);
    else {
      var amt = S.settings.buyAmt;
      ok = E.buyItem(S, id, amt === 'max' ? 'max' : +amt) > 0;
    }
    if (ok) {
      var r = storeRows[id], n = id === 'cola' ? 0 : (S.items[id] || 0);
      bump(r.buy); flash(r.row);
      var rect = r.buy.getBoundingClientRect();
      if (id !== 'cola' && E.starsOf(n) > E.starsOf(before)) {
        toast(LF('{0}: star {1}', L(r.def.name), E.starsOf(n)), LF('Its scene grows a step and the building makes ×{0} more.', C.starMult), 'gold');
      } else if (id !== 'cola' && Math.floor(n / C.milestoneEvery) > Math.floor(before / C.milestoneEvery)) {
        floatText(r.def.name + ' ×' + C.milestoneMult + '!', rect.left + rect.width / 2, rect.top, 'gold');
      }
      if (r.scene && !S.settings.reduceMotion) { r.scene.classList.remove('grow'); void r.scene.offsetWidth; r.scene.classList.add('grow'); }
      sfx(id !== 'cola' && (E.starsOf(n) > E.starsOf(before) || Math.floor(n / C.milestoneEvery) > Math.floor(before / C.milestoneEvery)) ? 'milestone' : 'buy');
      afterPurchase();
    } else sfx('poor');
  }
  function flash(node) {
    if (S.settings.reduceMotion) return;
    node.classList.remove('flash'); void node.offsetWidth; node.classList.add('flash');
  }

  function doClick(x, y, pointer) {
    var res = !!pointer && resonanceHit(x, y), s0 = S.streak, now = performance.now() / 1000;
    var timing = beatTiming(res, now, s0);
    var gain = E.click(S, D, { resonance: res, t: now });
    showStreak(s0, timing);
    flipResonance(); spinKick();
    if (res) { var rh = $('resHit'); if (rh) { rh.classList.add('on'); clearTimeout(doClick.r); doClick.r = setTimeout(function () { rh.classList.remove('on'); }, 500); } }
    if (!gain && E.inPaper(S, 'p1')) { floatText('No clicking in Paper 1', x, y, ''); return; }
    D = E.derive(S);
    if (activeTab === 'store') renderStore(); // buttons light up the moment you can afford them
    floatText('+' + fmt(gain), x, y, res ? 'res' : D.gold1 ? 'gold' : '');
    if (S.settings.particles && !S.settings.reduceMotion) burst(x, y, D.gold1 ? '#ffcc4d' : null);
    if (timing === 'beat' && S.streak >= 2) sfx('beat', { n: S.streak }); else sfx(res ? 'res' : 'click');
    ripple();
    var b = $('bigBenzene');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    clearTimeout(doClick.t); doClick.t = setTimeout(function () { b.classList.remove('pop'); }, 90);
  }

  // [v4] resonance streak tag and the beat ring (pulses every 0.5 s from your last hit)
  // [v5.5] while a streak runs, say how the click landed against the 0.5 s beat: on the beat, early, late, or off the bond
  function beatTiming(res, now, s0) {
    if (!(s0 >= 1)) return '';
    if (!res) return 'missed';
    var K = C.streak, dt = now - S.streakT, k = Math.round(dt / K.beat), off = dt - k * K.beat;
    if (k >= 1 && k <= 2 && Math.abs(off) <= K.window) return 'beat';
    return k < 1 || off < 0 ? 'early' : 'late';
  }
  var TIMING = { beat: 'On the beat', early: 'Too early', late: 'Too late', missed: 'Missed the double bond' };
  function showStreak(before, timing) {
    var tag = $('streakTag'), ring = $('beatRing'), st = S.streak;
    if (timing && timing !== 'beat') { tag.hidden = false; tag.textContent = BZ.I18N.t(TIMING[timing]) + (before >= 2 ? ' · ' + BZ.I18N.t('streak lost') : ''); tag.className = 'streak-tag miss'; clearTimeout(showStreak.t); showStreak.t = setTimeout(function () { tag.className = 'streak-tag'; if (S.streak < 2) tag.hidden = true; }, 900); }
    else tag.className = 'streak-tag';
    if (!(timing && timing !== 'beat')) tag.hidden = st < 2;
    if (st >= 2 && !(timing && timing !== 'beat')) tag.textContent = 'Streak ' + st + ' · clicks ×' + (1 + C.streak.per * Math.min(st, C.streak.max)).toFixed(2) + (st === S.streakBest && st >= 5 ? ' · best!' : '');
    if (st >= 1 && st !== before && !S.settings.reduceMotion) { ring.classList.remove('on'); void ring.offsetWidth; ring.classList.add('on'); }
    if (st === 0) ring.classList.remove('on');
    if (before >= 5 && st === 0) { floatText('Streak lost', window.innerWidth / 2, 160, ''); sfx('streakLost'); }
  }

  // [v4] short vibration (Android browsers; others ignore it)
  function buzz(ms) { if (S.settings.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }

  /* [v6] sounds: js/sound.js plays the event (built-in, your own file or off), at its slider levels */
  function sfx(id, o) { if (BZ.Sound) BZ.Sound.play(id, o); }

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
    sfx('goldSpawn');
    g.type = 'button'; g.setAttribute('aria-label', L('Golden benzene! Click it'));
    var w = window.innerWidth, h = window.innerHeight;
    g.style.left = (20 + Math.random() * Math.max(10, w - 114)) + 'px';
    g.style.top = (80 + Math.random() * Math.max(10, h - 180)) + 'px';
    var rec = { node: g, born: performance.now() };
    g.addEventListener('click', function (e) {
      var r = E.clickGolden(S);
      D = E.derive(S);
      var rect = g.getBoundingClientRect();
      var cx = e.clientX || rect.left + rect.width / 2, cy = e.clientY || rect.top + rect.height / 2;
      if (r.type === 3) {
        var sd = E.itemDef(r.item);
        toast(LF('Sextet: {0}!', L(sd.name)), LF('{0} gives ×{1} for {2} s (+10% per copy you own)', L(sd.name), fmt(r.mult, { small: 1 }), r.sec), 'gold');
        floatText('Sextet!', cx, cy, 'gold');
      } else if (r.type === 4) {
        toast('Kekulé flip!', 'Your next ring shard counts double (from a lab order or a spectrum puzzle).', 'gold');
        floatText('Kekulé flip!', cx, cy, 'gold');
      } else if (r.type === 5) {
        toast('Ring storm!', 'Tap the small golden rings. Each one gives ' + C.goldenRare.stormBpsSec + 's of bps.', 'gold');
        floatText('Ring storm!', cx, cy, 'gold');
        ringStorm(r.rings, r.sec);
      } else if (r.type === 1) {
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
    alertTitle('Golden benzene!'); buzz(30);
    announce('A golden benzene appeared. Press G to grab it.');
    rec.timer = setTimeout(function () { removeGolden(rec, false); }, E.goldenLife(S) * 1000);
  }
  // [v4] Ring storm: small golden rings pop up one after another for a few seconds
  var STORM_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill="none" stroke="#ffd966" stroke-width="10" stroke-linejoin="round"/></svg>';
  function ringStorm(count, sec) {
    var fx = $('fx'), hits = 0, total = 0, made = 0, left = count;
    var every = sec * 1000 / count;
    var timer = setInterval(function () {
      if (made >= count) { clearInterval(timer); return; }
      made++;
      var b = el('button', 'storm-ring', STORM_SVG); b.type = 'button'; b.setAttribute('aria-label', L('Golden ring'));
      b.style.left = (20 + Math.random() * Math.max(10, window.innerWidth - 80)) + 'px';
      b.style.top = (90 + Math.random() * Math.max(10, window.innerHeight - 200)) + 'px';
      var gone = function () { if (b.parentNode) b.remove(); if (--left === 0) { if (hits > S.stormBest) S.stormBest = hits; toast('Ring storm over', hits + ' of ' + count + ' rings: +' + fmt(total) + ' benzene.', 'gold'); } };
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault(); if (b._hit) return; b._hit = true;
        var g = E.stormHit(S, D); hits++; total += g;
        floatText('+' + fmt(g), e.clientX, e.clientY, 'gold'); sfx('gold'); gone();
      });
      b.addEventListener('click', function (e) { if (e.detail === 0 && !b._hit) { b._hit = true; var g = E.stormHit(S, D); hits++; total += g; gone(); } });
      fx.appendChild(b);
      setTimeout(function () { if (!b._hit) { b._hit = true; gone(); } }, 1600);
    }, every);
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
      '<li><b>Click the benzene</b> to make benzene, then buy items in the <b>Store</b> that make it for you. Every 10 copies of an item multiply its output by ' + C.milestoneMult + '. Clicking right on a double bond is a <b>resonance hit</b> for +10%.</li>' +
      '<li><b>Golden benzene</b> sometimes appears. Grab it (or press G). Most of the time it gives a <b>click frenzy</b> (part of your bps added to every click) or a <b>+200% bps surge</b>. Now and then it is rarer: a <b>Sextet</b> (one building ×(1 + 0.1 per copy) for ' + C.goldenRare.sextetSec + 's), a <b>Kekulé flip</b> (your next ring shard counts double) or a <b>Ring storm</b> (tap ' + C.goldenRare.stormRings + ' small rings, ' + C.goldenRare.stormBpsSec + 's of bps each).</li>' +
      '<li><b>Building upgrades</b> appear above the Store at 1, 5, 25, 50 and 100 copies (×' + C.upgrades.mult + ' each, reset on prestige). Each row shows how fast the next copy <b>pays back</b> its price; after your first prestige, <b>Smart buy</b> (or B) keeps buying the fastest payback.</li>' +
      '<li>Each building fills its own <b>scene</b> as you buy. At 25, 50, 100, 150 and 200 copies it earns a <b>star</b> and the scene grows a step.</li>' +
      '<li><b>Lab orders</b> pop up under the benzene now and then. Finish one in time for a rush or a ring shard (three shards make a ring).</li>' +
      '<li><b>Prestige</b> once you have made ' + fmt(C.prestigeBase) + ' benzene in a run. You restart, but earn ' + ic('eye') + ' <b>eyes</b> for the <b>Daniel store</b> and one ' + ic('ring') + ' <b>ring</b> for the <b>Lab</b>. Going past the goal pays an extra eye for every ×' + C.prestigeGrowth + ', and each prestige adds +' + Math.round(C.prestigeAscBps * 100) + '% bps until you ascend.</li>' +
      '<li>In the <b>Lab</b>, fuse rings onto your molecule. Bigger molecules multiply bps by (C/6)² for C carbons, up to ×16 at coronene (C = 24); past coronene each carbon adds less, 16 × C/24, so circumcoronene (C = 54) gives ×36. Clar sextets add their own bonus on top, and each molecule on your route adds a perk. Six fusions make <b>coronene</b>.</li>' +
      '<li><b>Ascend</b> after 25 prestiges for ' + ic('bamboo') + ' <b>bamboo</b>. Ascend with coronene to also get ' + ic('crystal') + ' <b>crystals</b> for the Lattice. Each ascension makes prestige goals ×' + C.ascendReqMult + ', and after your ' + C.ascendReqSoftAt + 'th only ×' + C.ascendReqLate + '.</li>' +
      '<li><b>Chemistry (v5):</b> reactions use <b>reagents</b> (HNO₃, SO₃, Cl₂, NH₃) from the <b>reagent plants</b> on the Bench tab. In Fusion, <b>Place N</b> swaps a CH for nitrogen (1 NH₃, +' + Math.round(C.aza.per * 100) + '% bps each, up to ' + C.aza.max + '). The Hückel bench builds pyridine, pyrrole, furan and thiophene, and has a calorimeter. Aniline makes <b>azo dyes</b>. The Lattice has a second row, and the Awards tab has your <b>molecule gallery</b>.</li>' +
      '<li><b>Ring bank:</b> once your board is full (coronene, or circumcoronene after its Lattice node), each spare ring gives +' + Math.round(C.ringBank.per * 100) + '% bps until you ascend, up to ' + C.ringBank.cap + ' rings.</li>' +
      '<li><b>Graphene (v5):</b> the Lattice node <b>Circumcircumcoronene</b> opens a third ring of 18 hexagons, to C<sub>96</sub>H<sub>24</sub>, and starts each ascension with circumcoronene already fused. With all 37 fused and ' + C.tile.minAsc + ' ascensions since your last tile, lay it down as a <b>graphene tile</b>: bps ×' + C.tile.mult + ' per tile forever, at the cost of bamboo, red pandas and your ascension count. Tiles join edge to edge into one sheet, and its H/C ratio drops toward 0, like real graphene. After your first tile, <b>Take all</b> takes every prestige goal a run already passes at once.</li>' +
      '<li>After your first ascend, <b>Exams</b> open: runs with one rule changed that unlock robots and permanent rewards.</li>' +
      '<li>Own a <b>torch</b> and your machines may rebel at ' + fmt(C.takeover.threshold) + ' benzene. Destroy them fast to get back up to 125%.</li>' +
      '<li><b>Chemistry (v4):</b> your molecule\'s <b>Clar sextets</b> add bps; the <b>Hückel bench</b>, <b>second substitution</b> and <b>long syntheses</b> are in the Lab; <b>chemist cards</b> are on the Awards tab. Resonance hits on a steady 0.5 s beat build a <b>streak</b> that boosts clicks.</li>' +
      '<li><b>Endgame (v4):</b> pick a <b>rule</b> when you ascend for extra bamboo, solve <b>spectrum puzzles</b> in the Lab for shards, <b>heat</b> reactions yourself for better yields, and the Lattice node Circumcoronene opens <b>12 more hexagons</b> on the board.</li>' +
      '<li>Every system has a page in the <b>Wiki</b> (the book button at the top), with the exact formulas. A short guide also pops up the first time something new unlocks.</li>' +
      '<li><b>Keys:</b> 1 to 9 and 0 buy buildings (Shift buys 10), B is Smart buy, G grabs golden benzene, [ and ] switch tabs.</li>' +
      '<li>Your game saves itself in this browser every ' + C.autosaveSeconds + ' seconds, and keeps earning for up to ' + C.offlineCapHours + ' hours while you are away.</li>' +
      '</ul>', [{ label: 'Let’s go', cls: 'btn-primary' }]);
  }

  /* ---- [v5.4] first-unlock guides and the wiki ---- */
  var guideCheckAt = 0, guideId = '';
  function checkGuides() {
    var now = Date.now(); if (now - guideCheckAt < 1000) return; guideCheckAt = now;
    if (!BZ.Wiki) return;
    if (!S.guidesInit) { BZ.Wiki.pending(S, C, E).forEach(function (id) { S.guides[id] = true; }); S.guidesInit = true; }
    if (guideId && S.guides[guideId]) { guideId = ''; $('guideCard').hidden = true; }   // marked seen elsewhere
    if (guideId || !$('modal').hidden) return;   // one card at a time, and never behind an open dialog
    var p = BZ.Wiki.pending(S, C, E); if (!p.length) return;
    var e = BZ.Wiki.get(p[0], C, E); guideId = e.id;
    setText($('guideTitle'), BZ.I18N.t('New:') + ' ' + BZ.I18N.t(e.title));
    $('guideText').innerHTML = BZ.I18N.guide(e.id, C) || e.guide;
    $('guideCard').hidden = false;
  }
  function closeGuide(open) {
    if (!guideId) return;
    var id = guideId; S.guides[id] = true; guideId = ''; $('guideCard').hidden = true; save();
    if (open) showWiki(id);
  }
  function showWiki(focusId) {
    var es = BZ.Wiki.entries(C, E), groups = [];
    es.forEach(function (e) { if (groups.indexOf(e.group) < 0) groups.push(e.group); });
    var tr = BZ.I18N.t;
    var toc = groups.map(function (g) {
      return '<div class="wiki-toc-group"><b>' + esc(tr(g)) + '</b>' + es.filter(function (e) { return e.group === g; }).map(function (e) {
        return '<button type="button" class="wiki-link" data-wiki="' + e.id + '">' + esc(tr(e.title)) + '</button>'; }).join('') + '</div>'; }).join('');
    var secs = es.map(function (e) {
      var seen = !e.when || S.guides[e.id] || (function () { try { return e.when(S, E); } catch (x) { return false; } })();
      return '<section class="wiki-sec" id="wiki-' + e.id + '" data-text="' + esc((e.title + ' ' + e.guide + ' ' + e.body().replace(/<[^>]+>/g, ' ')).toLowerCase()) + '">' +
        '<h4>' + esc(tr(e.title)) + (seen ? '' : ' <span class="wiki-later">' + esc(tr('not unlocked yet')) + '</span>') + '</h4>' +
        (e.guide ? '<p class="wiki-guide">' + e.guide + '</p>' : '') + e.body() + '</section>';
    }).join('');
    modal('Wiki', '<input type="search" id="wikiSearch" class="wiki-search" placeholder="' + esc(tr('Search the wiki')) + '" autocomplete="off">' +
      '<nav class="wiki-toc" id="wikiToc">' + toc + '</nav><div id="wikiNone" class="muted" hidden>' + esc(tr('Nothing matches.')) + '</div><div class="wiki-body">' + secs + '</div>',
      [{ label: 'Close', cls: 'btn-primary' }]);
    toggleClass($('modal').querySelector('.modal-card'), 'modal-wide', true);
    var body = $('modalBody');
    body.querySelectorAll('[data-wiki]').forEach(function (b) {
      b.addEventListener('click', function () { var sec = $('wiki-' + b.dataset.wiki); if (sec) { sec.hidden = false; body.scrollTop = sec.offsetTop - body.offsetTop - 8; } });
    });
    $('wikiSearch').addEventListener('input', function (ev) {
      var q = ev.target.value.trim().toLowerCase(), n = 0;
      body.querySelectorAll('.wiki-sec').forEach(function (sec) {
        if (sec._shown == null) sec._shown = sec.textContent.toLowerCase();   // the translated page, read once
        var hit = !q || sec.dataset.text.indexOf(q) >= 0 || sec._shown.indexOf(q) >= 0; sec.hidden = !hit; if (hit) n++; });
      $('wikiToc').hidden = !!q; $('wikiNone').hidden = n > 0;
    });
    typeset(body, function () { if (focusId) { var sec = $('wiki-' + focusId); if (sec) body.scrollTop = sec.offsetTop - body.offsetTop - 8; } });
    if (focusId) { var sec = $('wiki-' + focusId); if (sec) setTimeout(function () { body.scrollTop = sec.offsetTop - body.offsetTop - 8; }, 0); }
  }
  // [v5.5] LaTeX in the wiki: KaTeX (vendor/katex, MIT) is loaded the first time the wiki opens
  var katexP = null;
  function loadKatex() {
    if (window.katex) return Promise.resolve(window.katex);
    if (katexP) return katexP;
    katexP = new Promise(function (res, rej) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/katex/katex.min.css'; document.head.appendChild(l);
      var sc = document.createElement('script'); sc.src = 'vendor/katex/katex.min.js'; sc.onload = function () { res(window.katex); }; sc.onerror = function () { katexP = null; rej(); };
      document.head.appendChild(sc);
    });
    return katexP;
  }
  function typeset(root, done) {
    loadKatex().then(function (K) {
      root.querySelectorAll('.tex[data-tex]').forEach(function (n) {
        try { K.render(n.dataset.tex, n, { displayMode: n.classList.contains('tex-block'), throwOnError: false }); n.classList.add('typeset'); } catch (e) {}
      });
      if (done) done();
    }, function () {});
  }
  function confirmPrestige() {
    if (!E.canPrestige(S)) return;
    var go = function () {
      var gain = E.prestige(S);
      if (gain) { sfx('prestige'); toast(L('Prestiged!'), '+' + gain + ' eyes. Spend them in the Daniel store.', 'eye'); afterPurchase(); save(); }
    };
    if (!S.settings.confirmReset) return go();
    modal('Prestige?', '<p>You will gain <b>' + E.eyesOnPrestige(S) + ' eyes</b> ' + ic('eye') + ' and <b>1 ring</b> ' + ic('ring') + ' for the Lab.</p>' + overflowLine() +
      '<p>Your benzene and normal-store items reset. Daniel upgrades, eyes and achievements stay.</p>' +
      '<p class="muted">Next requirement: ' + fmt(E.prestigeReq(S) * E.nextPrestigeGrowth(S)) + ' benzene.</p>',
      [{ label: 'Cancel' }, { label: 'Prestige', cls: 'btn-eye', fn: go }]);
  }
  // [v4] overflow eyes: how far to the next one
  function overflowLine() {
    var at = E.nextEyeAt(S), w = waitText(at - S.runEarned), ov = E.overflowEyes(S);
    return '<p class="muted">' + (ov ? 'That includes <b>' + ov + ' overflow eye' + (ov === 1 ? '' : 's') + '</b> for going past the goal. ' : '') +
      'One more eye at ' + fmt(at) + ' this run' + (w ? ' (' + w + ')' : '') + '. Each prestige also adds +' + Math.round(C.prestigeAscBps * 100) + '% bps until you ascend.</p>';
  }
  // [v3.4] the Ascend dialog says which buildings you keep (a tenth of each, rounded down)
  function keptLine() {
    var k = E.keptOnAscend(S), parts = [];
    C.items.forEach(function (d) { if (k.items[d.id]) parts.push(k.items[d.id] + ' ' + esc(d.name)); });
    if (!k.total) return '<p>You keep <b>no buildings</b>: you keep a tenth of each, rounded down, so buy at least 10 of a building first to keep any.</p>';
    return '<p>You keep <b>' + k.total + ' building' + (k.total === 1 ? '' : 's') + '</b> (a tenth of each, rounded down): ' + parts.join(', ') + '. Buying more before you ascend keeps more.</p>';
  }
  // [v4] pick a rule for the next ascension, for extra bamboo at its end
  function modPicker() {
    if (S.ascends < 1) return '';
    return '<div class="mods"><b>Rule for the next ascension</b> <span class="muted">(optional, pays extra bamboo when you next ascend)</span>' +
      '<label class="mod"><input type="radio" name="ascMod" value="" checked><span><b>No rule</b></span></label>' +
      E.modChoices(S).map(function (id) { var m = E.modDef(id); return '<label class="mod"><input type="radio" name="ascMod" value="' + id + '"><span><b>' + esc(m.name) + '</b> +' + m.bamboo + ' ' + ic('bamboo') + '<small>' + esc(m.rule) + '</small></span></label>'; }).join('') + '</div>';
  }
  // [v5] bulk prestige: take every goal this run already passes, in one go
  function confirmBulk() {
    var k = E.bulkCount(S); if (k < 2) return;
    var go = function () {
      var r = E.bulkPrestige(S);
      if (r.k) { sfx('prestige'); toast('Took ' + r.k + ' prestiges', '+' + r.eyes + ' eyes, +' + r.k + ' rings.', 'eye'); afterPurchase(); save(); }
    };
    if (!S.settings.confirmReset) return go();
    modal('Take ' + k + ' prestiges at once?', '<p>This run already passes the next <b>' + k + '</b> prestige goals. You get the eyes and rings for all of them, and your benzene and normal-store items reset once.</p>' +
      '<p class="muted">Overflow eyes only count on the last one.</p>',
      [{ label: 'Cancel' }, { label: 'Take all ' + k, cls: 'btn-eye', fn: go }]);
  }
  // [v5] lay the finished C96H24 flake down as a graphene tile (the third reset layer)
  function confirmTile() {
    if (!E.canTile(S)) return;
    var t1 = BZ.Engine.sheetFormula(S.tiles + 1);
    var go = function () {
      if (E.layTile(S)) { sel = []; sfx('tile'); toast('Graphene tile laid', 'Your sheet is now C' + t1.C + 'H' + t1.H + '. bps ×' + fmt(Math.pow(C.tile.mult, S.tiles), { small: 0 }) + ' forever.', 'crystal'); afterPurchase(); save(); }
    };
    modal('Lay a graphene tile?', '<p>Your circumcircumcoronene joins your graphene sheet as tile ' + (S.tiles + 1) + '. The sheet becomes <b>C<sub>' + t1.C + '</sub>H<sub>' + t1.H + '</sub></b> (H/C = ' + (t1.H / t1.C).toFixed(3) + ').</p>' +
      '<p>You get <b>bps ×' + C.tile.mult + ' forever</b>, +' + C.tile.crystals + ' crystals, and <b>bulk prestige</b>: when a run passes several goals, take them all in one go.</p>' +
      '<p>This resets everything an ascend resets, plus bamboo, red pandas and your ascension count (the next tile needs ' + C.tile.minAsc + ' more ascensions). Goals drop back by ' + C.tile.goalBack + ' ascensions. You keep the Lattice, crystals, exam rewards, plants, finds, dyes, cards, achievements, the notebook and the gallery.</p>',
      [{ label: 'Cancel' }, { label: 'Lay tile', cls: 'btn-primary', fn: go }]);
  }
  function confirmAscend() {
    if (!E.canAscend(S)) return;
    var go = function () {
      var c0 = S.crystalsTotal, pickEl = document.querySelector('input[name="ascMod"]:checked');
      var gain = E.ascend(S, pickEl ? pickEl.value : '');
      if (gain) { sel = []; sfx('ascend'); toast(L('Ascended!'), '+' + gain + ' bamboo' + (S.crystalsTotal > c0 ? ', +' + (S.crystalsTotal - c0) + ' crystals' : '') + '.', 'bamboo'); afterPurchase(); save(); }
    };
    if (!S.settings.confirmReset && S.ascends < 1) return go();
    var cr = E.crystalsOnAscend(S);
    modal('Ascend?', '<p>You will gain <b>' + E.bambooOnAscend(S) + ' bamboo</b> ' + ic('bamboo') + (cr ? ' and <b>' + cr + ' coronene crystal' + (cr === 1 ? '' : 's') + '</b> ' + ic('crystal') : '') + '.</p>' +
      keptLine() +
      '<p>Prestiges, eyes, Daniel upgrades, rings and your fused molecule reset along with your run. Red Panda items, crystals, the Lattice and achievements stay.</p>' +
      (cr ? '' : '<p class="muted">Fuse all the way to coronene before ascending to earn crystals.</p>') + modPicker(),
      [{ label: 'Cancel' }, { label: 'Ascend', cls: 'btn-bamboo', fn: go }]);
  }

  function checkAch() {
    var got = E.checkAchievements(S, D);
    got.forEach(function (a) { toast(LF(a.secret ? 'Secret achievement: {0}' : 'Achievement: {0}', L(a.name)), L(a.desc), a.secret ? 'eye' : 'gold'); });
    E.checkCards(S).forEach(function (c) { toast(LF('Chemist card: {0}', c.name), c.year + ': ' + L(c.fact), 'gold'); got.push(c); });
    var pg = E.checkStory(S);
    if (got.length) sfx('ach'); else if (pg.length) sfx('page');
    pg.forEach(function (x) { newPages[x.page.id] = 1; toast(L('New notebook page'), x.page.title, 'eye'); });
    if (got.length || pg.length) D = E.derive(S);
  }

  /* ---------------- rendering ---------------- */
  function renderStore() {
    var amt = S.settings.buyAmt, me = D.mostExpensive, best = E.bestBuy(S, D, false);
    renderUpgrades(best); renderWall();
    var list = $('storeList');
    toggleClass(list, 'fx-gold', D.gold1 || D.gold2 || D.orderRush);
    toggleClass(list, 'fx-takeover', S.takeover.active);
    C.items.forEach(function (def) {
      var r = storeRows[def.id], n = S.items[def.id] || 0;
      var revealed = n > 0 || S.prestigeTotal > 0 || S.runEarned >= def.cost * 0.4;
      var q = amt === 'max' ? Math.max(1, E.maxAffordable(S, def.id, me)) : +amt;
      var cost = E.itemCost(S, def.id, q, me);
      var can = cost <= S.benzene;
      toggleClass(r.row, 'can', can); toggleClass(r.row, 'locked', !revealed && !can);
      setText(r.name, revealed ? L(def.name) : '???');
      setIcon(r.icon, revealed ? ITEM_IC[def.id] : null);
      r.quote.hidden = !revealed;
      setText(r.owned, n ? '×' + n : '');
      var st = E.starsOf(n), starTxt = n ? new Array(st + 1).join('★') + new Array(C.stars.length - st + 1).join('☆') : '';
      setText(r.stars, starTxt); r.stars.title = st + ' of ' + C.stars.length + ' stars';
      if (r._st != null && st > r._st) { buzz([20, 40, 20]); if (!S.settings.reduceMotion) { r.row.classList.remove('starpop'); void r.row.offsetWidth; r.row.classList.add('starpop'); } }
      r._st = st;
      toggleClass(r.row, 'fx-sextet', D.sextetId === def.id);
      var showScene = n > 0 && revealed && !S.settings.compact, sk = showScene ? BZ.Scenes.key(def.id, n) : '';
      if (r.scene._k !== sk) { r.scene._k = sk; r.scene.hidden = !showScene; toggleClass(r.row, 'has-scene', showScene); r.scene.innerHTML = showScene ? BZ.Scenes.svg(def.id, n) : ''; }
      var each = n ? D.itemBps[def.id] / n : def.bps;
      var nextM = (Math.floor(n / C.milestoneEvery) + 1) * C.milestoneEvery;
      var share = D.baseBps > 0 ? D.itemBps[def.id] / D.baseBps : 0;
      setHTML(r.desc, LF('{0} bps each', '+' + fmt(each, { small: 1 })) + (n ? ' · ' + LF('{0} total ({1})', fmt(D.itemBps[def.id]), '<b class="hl">' + Math.round(share * 100) + '%</b>') : ''));
      var pct = ((n % C.milestoneEvery) / C.milestoneEvery) * 100;
      var ns = E.nextStar(n);
      var pb = revealed ? E.payback(S, D, def.id, false) : Infinity;
      var ut = E.upgTier(S, def.id), umax = C.upgrades.need.length;
      var html = LF('×{0} at {1}', '<b class="hl">' + C.milestoneMult + '</b>', nextM) + '<span class="mbar"><i style="width:' + pct + '%"></i></span>' + (ns ? ' · ' + LF('★ at {0}', '<b class="hl">' + ns + '</b>') : ' · <span class="badge-max">★ MAX</span>') + (def.id === me && (S.daniel.coat || 0) >= 1 ? ' · ' + L('T-shirt discount') : '') +
        (isFinite(pb) ? ' · ' + LF('pays back {0}', '<b class="hl">' + BZ.fmtTime(Math.max(1, Math.ceil(pb))) + '</b>') : '') + (best && !best.upgrade && best.id === def.id ? ' <span class="best-tag">' + L('best buy') + '</span>' : '') +
        (ut ? ' · ' + LF('upgrades {0}', ut >= umax ? '<span class="badge-max">MAX</span>' : '<b class="hl">' + ut + '</b>/' + umax) : '') + synergyText(def.id);
      if (r.meta._h !== html) { r.meta.innerHTML = html; r.meta._h = html; }
      var sub = LF('buy {0}', amt === 'max' ? (can ? q : L('Max')) : q);
      if (!can) sub = waitText(cost - S.benzene) || sub;
      var label = fmt(cost) + '<small>' + sub + '</small>';
      if (r.buy._h !== label) { r.buy.innerHTML = label; r.buy._h = label; }
      r.buy.disabled = !can;
      r.buy.setAttribute('aria-label', LF('Buy {0} {1} for {2} benzene', q, L(def.name), fmt(cost)));
    });
    renderNextUnlock(me);
    var cr = storeRows.cola, cc = E.colaCost(S), owned = S.cola >= 1;
    var crev = owned || S.prestigeTotal > 0 || S.runEarned >= C.cola.cost * 0.4;
    toggleClass(cr.row, 'can', !owned && cc <= S.benzene);
    toggleClass(cr.row, 'locked', !crev);
    toggleClass(cr.row, 'maxed', owned);
    setText(cr.name, crev ? C.cola.name : '???');
    setIcon(cr.icon, crev ? 'cola' : null);
    cr.quote.hidden = !crev;
    setText(cr.owned, owned ? 'owned' : '');
    var sugarLeft = Math.max(0, S.buffs.sugar - S.time);
    setText(cr.meta, owned ? (sugarLeft > 0 ? 'Sugar Rush active: ' + Math.ceil(sugarLeft) + 's' : 'Click the benzene for a Sugar Rush') : '');
    var cl = owned ? 'Owned<small>' + ic('check') + '</small>' : fmt(cc) + '<small>' + (cc > S.benzene ? waitText(cc - S.benzene) || 'buy 1' : 'buy 1') + '</small>';
    if (cr.buy._h !== cl) { cr.buy.innerHTML = cl; cr.buy._h = cl; }
    cr.buy.disabled = owned || cc > S.benzene;
    C.snacks.forEach(function (sn) { // [v4] more snacks, shown once Cola is owned
      var r = storeRows[sn.id], own = (S.snacks[sn.id] || 0) >= 1, c = E.snackCost(S, sn.id);
      var rev = S.cola >= 1 && (own || S.prestigeTotal > 0 || S.runEarned >= sn.cost * 0.4);
      r.row.hidden = S.cola < 1 && !own;
      toggleClass(r.row, 'can', !own && c <= S.benzene); toggleClass(r.row, 'locked', !rev); toggleClass(r.row, 'maxed', own);
      setText(r.name, rev ? sn.name : '???'); setIcon(r.icon, rev ? ITEM_IC[sn.id] : null); r.quote.hidden = !rev;
      setText(r.owned, own ? 'owned' : '');
      var left = Math.max(0, S.buffs[sn.id] - S.time);
      setText(r.meta, own ? (left > 0 ? 'Active: ' + Math.ceil(left) + 's' : 'Click the benzene to start it') : '');
      var l = own ? 'Owned<small>' + ic('check') + '</small>' : fmt(c) + '<small>' + (c > S.benzene ? waitText(c - S.benzene) || 'buy 1' : 'buy 1') + '</small>';
      if (r.buy._h !== l) { r.buy.innerHTML = l; r.buy._h = l; }
      r.buy.disabled = own || c > S.benzene;
    });
  }

  // [v4] lab wall: glassware, posters and plants that appear as long-term goals are finished
  var WALL = [
    { t: 'Erlenmeyer flask', w: function () { return D.branches >= 1; }, svg: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>' },
    { t: 'Beaker', w: function () { return D.branches >= 2; }, svg: '<path d="M5 4h13M6 4v15a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V4"/><path d="M6 12h11"/>' },
    { t: 'Test tube rack', w: function () { return D.branches >= 3; }, svg: '<path d="M3 13h18M5 13v6M19 13v6"/><path d="M8 4v8a1.5 1.5 0 0 0 3 0V4M13 4v8a1.5 1.5 0 0 0 3 0V4"/>' },
    { t: 'Round-bottom flask', w: function () { return D.branches >= 4; }, svg: '<path d="M10 3h4M10.5 3v5a6 6 0 1 0 3 0V3"/>' },
    { t: 'Periodic table poster', w: function () { return D.chapters >= 3; }, svg: '<rect x="3" y="5" width="18" height="13" rx="1"/><path d="M6 8h2M6 11h2M16 8h2M16 11h2M9 14h9"/>' },
    { t: 'Kekulé poster', w: function () { return D.chapters >= 6; }, svg: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M12 6l5 3v6l-5 3-5-3V9z"/>' },
    { t: 'Potted fern', w: function () { return S.ascends >= 1; }, svg: '<path d="M8 15h8l-1 6H9z"/><path d="M12 15V8M12 10c-2-3-5-3-6-2M12 9c2-3 5-3 6-2M12 12c-2-1-4 0-5 1M12 12c2-1 4 0 5 1"/>' },
    { t: 'Bunsen burner', w: function () { return S.benchRuns >= 10; }, svg: '<path d="M10 21h4M9 21l1-9h4l1 9"/><path d="M12 9c-2-2 0-4 0-6 1 2 3 3 1 6"/>' },
    { t: 'Chemist portraits', w: function () { return Object.keys(S.cards).length >= 4; }, svg: '<rect x="3" y="5" width="8" height="10" rx="1"/><rect x="13" y="5" width="8" height="10" rx="1"/><circle cx="7" cy="9" r="1.6"/><circle cx="17" cy="9" r="1.6"/>' },
    { t: 'Crystal display', w: function () { return S.crystalsTotal >= 1; }, svg: '<path d="M12 3l5 6-5 12-5-12z"/><path d="M7 9h10"/>' },
    { t: 'NMR magnet', w: function () { return S.nmrSolved >= 5; }, svg: '<rect x="5" y="6" width="14" height="14" rx="7"/><path d="M12 3v4M9 13h6"/>' },
    { t: 'Graphene model', w: function () { return S.fusion.slots.length >= 19 || !!S.choice; }, svg: '<path d="M6 7l3-2 3 2v3l-3 2-3-2zM12 7l3-2 3 2v3l-3 2-3-2zM9 12l3-2 3 2v3l-3 2-3-2z"/>' }
  ];
  function renderWall() {
    var on = WALL.filter(function (w) { try { return w.w(); } catch (e) { return false; } }), box = $('labWall');
    box.hidden = !on.length;
    setHTML(box, on.map(function (w) { return '<span class="wall-item" title="' + esc(w.t) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + w.svg + '</svg></span>'; }).join('') +
      (on.length < WALL.length ? '<span class="wall-more">' + on.length + ' / ' + WALL.length + '</span>' : ''));
  }
  // [v4] "+3% from Minecraft" for each partner building that boosts this one
  function synergyText(id) {
    var out = [];
    C.synergies.forEach(function (sy) {
      var k = Math.floor((S.items[sy.from] || 0) / 10);
      if (sy.to === id && k > 0) out.push(LF('+{0}% from {1}', Math.round(k * C.synergyPer10 * 100), esc(L(E.itemDef(sy.from).name))));
    });
    return out.length ? ' · ' + out.join(', ') : '';
  }
  // [v4] building upgrades: one tile per building whose next upgrade is unlocked, cheapest first
  function renderUpgrades(best) {
    var ups = E.availableUpgrades(S), box = $('upgList');
    var key = ups.map(function (u) { return u.id + u.tier + (u.cost <= S.benzene ? 1 : 0) + (best && best.upgrade && best.id === u.id ? 'b' : ''); }).join(',');
    if (box._k === key) return;
    box._k = key;
    box.hidden = !ups.length;
    box.innerHTML = ups.map(function (u) {
      var d = E.itemDef(u.id), can = u.cost <= S.benzene, pb = E.payback(S, D, u.id, true);
      return '<button type="button" class="upg' + (can ? ' can' : '') + '" data-id="' + u.id + '" aria-label="' + esc(LF('Buy {0}: {1} ×{2} for {3}', L(u.name), L(d.name), C.upgrades.mult, fmt(u.cost))) + '">' +
        '<span class="upg-ic">' + ic(ITEM_IC[u.id]) + '</span><span class="upg-t">' + esc(u.name) +
        (best && best.upgrade && best.id === u.id ? ' <span class="best-tag">best</span>' : '') + '</span>' +
        '<small>' + esc(d.name) + ' ×' + C.upgrades.mult + ' · ' + fmt(u.cost) + (isFinite(pb) ? ' · pays back in ' + BZ.fmtTime(Math.max(1, Math.ceil(pb))) : '') + '</small></button>';
    }).join('');
  }
  function doSmartBuy() {
    if (!E.smartBuyUnlocked(S)) return;   // [v5.5] opens with your first prestige
    var n = withUndo('Smart buy', function () { return E.smartBuy(S); });
    if (n) { toast('Smart buy', 'Bought ' + n + ' thing' + (n === 1 ? '' : 's') + ', cheapest payback first.', ''); sfx('buy'); afterPurchase(); }
    else toast('Smart buy', 'Nothing you can afford yet.', '');
  }

  // "in 42s" style hint for things you cannot afford yet (only when it is a reasonable wait)
  function waitText(missing) {
    var rate = S.takeover.active ? D.bps * (1 - C.takeover.bpsSteal) : D.bps;
    if (!(rate > 0)) return '';
    var sec = missing / rate;
    return sec < 86400 * 3 ? LF('in {0}', BZ.fmtTime(Math.ceil(sec))) : '';
  }

  // one line that always says what you are saving for: the next building, else the nearest star
  function renderNextUnlock(me) {
    var txt = '';
    for (var i = 0; i < C.items.length; i++) {
      var def = C.items[i];
      if ((S.items[def.id] || 0) === 0) {
        var c = E.itemCost(S, def.id, 1, me), w = c > S.benzene ? waitText(c - S.benzene) : L('ready now');
        txt = LF('Next building: {0} for {1}', '<b>' + (S.runEarned >= def.cost * 0.4 || S.prestigeTotal > 0 ? esc(L(def.name)) : '???') + '</b>', fmt(c)) + (w ? ' · ' + w : '');
        break;
      }
    }
    if (!txt) {
      var best = null;
      C.items.forEach(function (def) {
        var n = S.items[def.id] || 0, ns = E.nextStar(n);
        if (ns && (!best || ns - n < best.left)) best = { def: def, ns: ns, left: ns - n };
      });
      txt = best ? LF('Next star: {0} at {1} ({2} to go)', '<b>' + esc(L(best.def.name)) + '</b>', best.ns, best.left) : L('Every building has all its stars.');
    }
    setHTML($('nextUnlock'), ic('spark') + ' ' + txt);
  }

  /* ---------------- lab orders [v3] ---------------- */
  var ORDER_TITLE = { make: 'needs stock', buy: 'wants more', hits: 'wants clean technique', golden: 'spotted something gold',
    nobuy: 'says stop shopping', upgrade: 'wants better kit', bench: 'needs a reaction' };
  function orderText(o) {
    if (o.kind === 'make') return 'Make ' + fmt(o.target) + ' benzene before the timer ends';
    if (o.kind === 'buy') { var d = E.itemDef(o.item); return LF('Buy {0} more {1}', o.target, esc(L(d ? d.name : o.item))); }
    if (o.kind === 'hits') return 'Land ' + o.target + ' resonance hits (click right on a double bond)';
    if (o.kind === 'nobuy') return 'Make ' + fmt(o.target) + ' benzene without buying anything';
    if (o.kind === 'upgrade') return 'Buy a building upgrade';
    if (o.kind === 'bench') return 'Start a reaction on the bench (Lab tab)';
    return o.target > 1 ? 'Catch ' + o.target + ' golden benzene' : 'Catch the next golden benzene';
  }
  function renderOrder() {
    var o = S.order, card = $('orderCard');
    card.hidden = !o.kind;
    if (!o.kind) return;
    var left = Math.max(0, Math.ceil(o.until - S.time));
    setText($('orderTime'), Math.floor(left / 60) + ':' + (left % 60 < 10 ? '0' : '') + (left % 60));
    var ot = ORDER_TITLE[o.kind];
    if (/^The /.test(o.from)) ot = ot.replace(/^(need|want|say)s\b/, '$1'); // "The red pandas want", not "wants"
    setText($('orderTitle'), o.from + ' ' + ot);
    setHTML($('orderText'), orderText(o));
    $('orderBar').style.width = Math.round(E.orderProgress(S) * 100) + '%';
    toggleClass(card, 'rush', o.reward === 'rush');
    setHTML($('orderReward'), o.reward === 'rush'
      ? 'Reward<b>bps ×' + C.orders.rushMult + ', ' + C.orders.rushSec + 's</b>'
      : 'Reward<b>' + ic('ring') + ' ring shard</b><small>' + S.shards + ' / ' + C.orders.shardsPerRing + '</small>');
  }
  function orderEvent(ev) {
    if (ev.done) {
      if (ev.order.reward === 'rush') toast('Order done: rush!', 'bps ×' + C.orders.rushMult + ' for ' + C.orders.rushSec + 's.', 'gold');
      else if (ev.ring) toast('Order done: a whole ring!', 'Three shards fit together. +1 ring for the Lab.', 'gold');
      else toast(ev.shards > 1 ? LF('Order done: {0} ring shards', ev.shards) : L('Order done: ring shard'), LF('{0} of {1} toward your next ring.', S.shards, C.orders.shardsPerRing), 'gold');
      sfx('order');
    } else if (ev.missed && ev.order.kind === 'nobuy') toast('Order missed', 'You bought something, so the no-shopping order failed.', '');
    else if (ev.started) { alertTitle('New lab order'); }
  }

  /* ---------------- scene themes [v3] ---------------- */
  function themeOpen(t) { return E.branchesDone(S) >= t.branches; }
  function buildThemes() {
    var sel = $('setTheme'), h = '';
    C.themes.forEach(function (t) {
      h += '<option value="' + t.id + '"' + (themeOpen(t) ? '' : ' disabled') + '>' + esc(t.name) + (themeOpen(t) ? '' : ' (finish ' + t.branches + ' award branch' + (t.branches > 1 ? 'es' : '') + ')') + '</option>';
    });
    if (sel._h !== h) { sel.innerHTML = h; sel._h = h; }
    var cur = C.themes.filter(function (t) { return t.id === S.settings.theme && themeOpen(t); })[0] || C.themes[0];
    sel.value = cur.id;
    $('storeList').setAttribute('data-theme', cur.id);
  }

  function renderDaniel() {
    var any = false;
    C.daniel.forEach(function (def) {
      var r = danielRows[def.id], tier = S.daniel[def.id] || 0, maxed = tier >= def.max;
      var dc = E.danielCost(S, def.id), can = !maxed && S.eyes >= dc;
      any = any || can;
      toggleClass(r.row, 'can', can); toggleClass(r.row, 'maxed', maxed);
      toggleClass(r.row, 'locked', S.eyesTotal === 0 && S.ascends === 0);
      var oh = maxed ? '<span class="badge-max">MAX</span>' : '<b class="hl">' + tier + '</b> / ' + def.max;
      if (r.owned._h !== oh) { r.owned.innerHTML = oh; r.owned._h = oh; }
      var label = maxed ? 'Maxed<small>max</small>' : dc + ' ' + ic('eye') + '<small>tier ' + (tier + 1) + '</small>';
      if (r.buy._h !== label) { r.buy.innerHTML = label; r.buy._h = label; }
      r.buy.disabled = !can;
      r.buy.setAttribute('aria-label', maxed ? LF('{0} maxed', L(def.name)) : LF('Buy {0} tier {1} for {2} eyes', L(def.name), tier + 1, dc));
    });
    renderLoadouts();
    setText($('danielHint'), S.eyesTotal === 0 && S.ascends === 0
      ? 'Prestige to earn eyes. Daniel upgrades stay through prestige and reset on ascend.'
      : 'Bought with eyes. Kept through prestige, lost on ascend. Each prestige gives ' + E.eyesOnPrestige(S) + ' eyes.');
    return any;
  }

  // [v4] two saved Daniel builds, and one full refund per ascension
  function renderLoadouts() {
    var bar = $('loadoutBar'), show = S.eyesTotal > 0 || S.ascends > 0;
    bar.hidden = !show; if (!show) return;
    var h = [0, 1].map(function (i) {
      var n = 0, L = S.loadouts[i]; for (var k in L) n += L[k];
      return '<div class="lo"><b>Build ' + 'AB'[i] + '</b><span class="muted">' + (n ? n + ' tiers' : 'empty') + '</span><button type="button" class="btn" data-lo="save" data-i="' + i + '">Save</button>' +
        '<button type="button" class="btn" data-lo="load" data-i="' + i + '"' + (n ? '' : ' disabled') + '>Load</button></div>';
    }).join('') + '<button type="button" class="btn" data-lo="refund"' + (S.refundUsed || !E.danielSpent(S) ? ' disabled' : '') + '>Refund all' + (S.refundUsed ? ' (used)' : '') + '</button>';
    setHTML(bar, h);
  }
  function loadoutAction(e) {
    var b = e.target.closest('[data-lo]'); if (!b) return;
    var i = +b.dataset.i;
    if (b.dataset.lo === 'save') { E.saveLoadout(S, i); toast(LF('Build {0} saved', 'AB'[i]), L('Load it after a prestige to buy toward it in one tap.'), ''); render(true); }
    else if (b.dataset.lo === 'load') { var n = E.loadLoadout(S, i); toast(LF('Build {0}', 'AB'[i]), n ? (n === 1 ? L('Bought 1 tier toward it.') : LF('Bought {0} tiers toward it.', n)) : L('Nothing to buy: it is done, or you need more eyes.'), ''); if (n) afterPurchase(); }
    else if (b.dataset.lo === 'refund') {
      modal('Refund every Daniel upgrade?', '<p>You get back all <b>' + fmt(E.danielSpent(S)) + ' eyes</b> you spent this ascension. This works once per ascension.</p>',
        [{ label: 'Cancel' }, { label: 'Refund', cls: 'btn-eye', fn: function () { var back = E.refundDaniel(S); if (back) { toast('Refunded', '+' + fmt(back) + ' eyes.', 'eye'); afterPurchase(); save(); } } }]);
    }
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
      if (owned) label = 'Owned<small>' + ic('check') + '</small>';
      else if (!isFinite(cost)) label = '—<small>' + (def.id === 'heated' ? 'needs a torch' : 'needs a panda') + '</small>';
      else label = cost + ' ' + ic('bamboo') + '<small>buy 1</small>';
      if (r.buy._h !== label) { r.buy.innerHTML = label; r.buy._h = label; }
      r.buy.disabled = !can;
      r.buy.setAttribute('aria-label', owned ? LF('{0} owned', L(def.name)) : !isFinite(cost) ? LF('{0} locked', L(def.name)) : LF('Buy {0} for {1} bamboo', L(def.name), cost));
      if (r.toggle) { r.toggle.parentNode.hidden = !owned; r.toggle.checked = S.heatedOn; }
    });
    setText($('pandaHint'), locked ? 'Ascend (25 prestiges) to earn bamboo. Red Panda items are kept forever.' : 'Bought with bamboo. Kept forever.');
    var P = C.panda;
    var html = ic('bamboo') + ' Passive: each bamboo you hold gives +' + P.passiveBps * 100 + '% bps and +' + P.passiveBpc * 100 + '% bpc. ' +
      'Now: <b>+' + fmt(S.bamboo * P.passiveBps * 100) + '% bps</b>, <b>+' + fmt(S.bamboo * P.passiveBpc * 100) + '% bpc</b>.';
    var pp = $('pandaPassive');
    if (pp._h !== html) { pp.innerHTML = html; pp._h = html; }
    return any;
  }

  function renderAch() {
    var n = 0, sec = 0, nSec = 0;
    BZ.ACHIEVEMENTS.forEach(function (a) {
      var r = achEls[a.id], got = !!S.ach[a.id];
      if (a.secret) nSec++;
      if (got) { if (a.secret) sec++; else n++; }
      toggleClass(r.el, 'got', got);
      if (r.trunk) toggleClass(r.trunk, 'got', got);
      var hide = a.secret && !got;
      setText(r.name, hide ? '???' : a.name);
      setText(r.desc, hide ? 'A secret achievement.' : a.desc);
    });
    var nNorm = BZ.ACHIEVEMENTS.length - nSec;
    for (var id in branchEls) {
      var b = branchEls[id], done = !!S.ach[id] && b.kids.every(function (k) { return S.ach[k]; });
      toggleClass(b.el, 'done', done);
      setText(b.tag, done ? 'Branch complete: +2% bps' : '');
    }
    setText($('achGate'), n >= nNorm ? 'All ' + nNorm + ' found. The secret vault is open: ' + sec + ' / ' + nSec + ' secrets.'
      : 'Secret vault: ' + sec + ' / ' + nSec + ' found. It opens fully at ' + nNorm + ' / ' + nNorm + ' (' + n + ' so far).');
    setText($('achCount'), n + ' / ' + nNorm + (sec ? ' · ' + sec + ' / ' + nSec + ' secret' : ''));
    setText($('achBonus'), 'Each achievement gives +0.5% bps, secret ones +10%, and each complete branch +2% (' + D.branches + ' / ' + Object.keys(branchEls).length + '). Current bonus: ×' + (D.achMult * D.branchMult).toFixed(3) + ' bps.');
    return n + sec;
  }

  function renderStats() {
    renderDash();
    var rows = [
      ['Benzene this run', fmt(S.runEarned)], ['Benzene all time', fmt(S.totalEarned)],
      ['Benzene per second', fmt(D.bps)], ['Highest bps', fmt(S.highestBps)], ['Benzene per click', fmt(D.bpc)],
      ['Clicks', fmt(S.clicks)], ['Benzene from clicks', fmt(S.clickEarned)], ['Golden benzene clicked', fmt(S.goldenClicks)],
      ['Golden benzene rate', D.goldPerMin.toFixed(1) + ' / min'], ['Machinery takeovers', fmt(S.takeovers)],
      null,
      ['Record: fastest prestige', S.rec.fastPrestige ? BZ.fmtTime(S.rec.fastPrestige) : '—'], ['Record: fastest ascension', S.rec.fastAscend ? BZ.fmtTime(S.rec.fastAscend) : '—'],
      ['Record: best resonance streak', fmt(S.streakBest)], ['Record: best Ring storm', S.stormBest + ' / ' + C.goldenRare.stormRings + ' rings'],
      ['Record: longest session', BZ.fmtTime(S.rec.session)], ['Sparks tapped', fmt(S.sparks)],
      null,
      ['Prestiges (this ascension)', fmt(S.prestigeAsc)], ['Prestiges (all time)', fmt(S.prestigeTotal)],
      ['Eyes earned', fmt(S.eyesTotal)], ['Ascends', fmt(S.ascends)], ['Bamboo earned', fmt(S.bambooTotal)],
      null,
      ['Base bps from items', fmt(D.baseBps)], ['Daniel bonus', '×' + fmt(D.danielMult, { small: 2 })],
      ['Red panda bonus', '×' + fmt(D.pandaMult, { small: 2 })], ['Torch bonus', '×' + fmt(D.torchMult, { small: 2 })],
      ['Achievement bonus', '×' + (D.achMult * D.branchMult).toFixed(3)], ['Ring fusion bonus', '×' + fmt(D.fusionMult, { small: 2 })],
      ['Notebook bonus', '×' + D.storyMult.toFixed(2)], ['Exam bonus', '×' + D.examMult.toFixed(2)], ['Lattice bonus', '×' + fmt(D.latticeMult, { small: 2 })],
      null,
      ['Rings earned', fmt(S.ringsTotal)], ['Coronene crystals earned', fmt(S.crystalsTotal)], ['Reactions run', fmt(S.benchRuns)],
      ['Radical attempts', fmt(S.fusionTries)], ['Exam papers passed', Object.keys(S.papers).filter(function (k) { return S.papers[k] > 0; }).length + ' / ' + C.papers.length],
      null,
      ['Time this run', BZ.fmtTime(S.runTime)], ['Total play time', BZ.fmtTime(S.time)]
    ];
    var html = rows.map(function (r) { return r ? '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>' : '<div class="sep"></div>'; }).join('');
    var sl = $('statsList');
    if (sl._h !== html) { sl.innerHTML = html; sl._h = html; }
  }

  function renderBuffs() {
    var t = S.time, out = [];
    if (D.gold1) out.push('<span class="buff buff-gold">' + ic('bolt') + ' Click frenzy +' + fmt(S.buffs.gold1Share * 100) + '% bps/click <b>' + Math.ceil(S.buffs.gold1 - t) + 's</b></span>');
    if (D.gold2) out.push('<span class="buff buff-gold">' + ic('spark') + ' Surge +200% bps <b>' + Math.ceil(S.buffs.gold2 - t) + 's</b></span>');
    if (D.sextet) out.push('<span class="buff buff-gold">' + ic('spark') + ' Sextet: ' + esc(E.itemDef(D.sextetId).name) + ' <b>' + Math.ceil(S.buffs.sextet - t) + 's</b></span>');
    C.snacks.forEach(function (sn) { if (sn.sec && D.snackOn && D.snackOn[sn.id]) out.push('<span class="buff buff-sugar">' + ic(ITEM_IC[sn.id]) + ' ' + esc(sn.name) + ' <b>' + Math.ceil(S.buffs[sn.id] - t) + 's</b></span>'); });
    if (D.diOn) out.push('<span class="buff buff-rx">' + ic('flask') + ' ' + esc(S.di.name) + ' +' + Math.round(S.di.v * 100) + '% <b>' + BZ.fmtTime(Math.ceil(S.di.until - t)) + '</b></span>');
    if (D.antiOn) out.push('<span class="buff buff-bad">' + ic('warn') + ' Antiaromatic fumes −' + Math.round(C.huckel.antiCut * 100) + '% bps <b>' + Math.ceil(S.buffs.anti - t) + 's</b></span>');
    if (S.mod) { var md = E.modDef(S.mod); out.push('<span class="buff buff-rule">' + ic('exam') + ' Rule: ' + esc(md.name) + ' <b>+' + md.bamboo + ' bamboo</b></span>'); }
    if (S.buffs.flip) out.push('<span class="buff buff-gold">' + ic('ring') + ' ' + L('Kekulé flip: next shard ×2') + '</span>');
    if (D.orderRush) out.push('<span class="buff buff-gold">' + ic('spark') + ' Order rush ×' + C.orders.rushMult + ' bps <b>' + Math.ceil(S.buffs.order - t) + 's</b></span>');
    if (D.sugar) out.push('<span class="buff buff-sugar">' + ic('cola') + ' Sugar Rush +' + (E.hasPerk(S, 'perylene') ? 10 : 1) + '% <b>' + Math.ceil(S.buffs.sugar - t) + 's</b></span>');
    C.bench.reactions.forEach(function (rx) {
      var a = S.bench.active[rx.product];
      if (a && a.until > t) out.push('<span class="buff buff-rx">' + ic('flask') + ' ' + esc(rx.pname) + ' <b>' + BZ.fmtTime(Math.ceil(a.until - t)) + '</b></span>');
    });
    var html = out.join('');
    var b = $('buffs');
    if (b._h !== html) { b.innerHTML = html; b._h = html; }
    toggleClass($('bigBenzene'), 'gold-on', D.gold1 || D.gold2);
  }

  function renderReset() {
    var req = E.prestigeReq(S), prog = Math.min(1, S.runEarned / req);
    $('prestigeBar').style.width = (prog * 100).toFixed(1) + '%';
    setText($('prestigePct'), Math.floor(prog * 100) + '%');
    setText($('prestigeCount'), S.prestigeAsc ? LF('({0} this ascension)', S.prestigeAsc) : '');
    var nextEye = E.canPrestige(S) ? waitText(E.nextEyeAt(S) - S.runEarned) : '';
    setText($('prestigeSub'), E.canPrestige(S)
      ? LF('Ready: +{0} eyes', E.eyesOnPrestige(S)) + (nextEye ? ' · ' + LF('+1 more {0}', nextEye) : '')
      : LF('{0} / {1} this run', fmt(S.runEarned), fmt(req)) + (waitText(req - S.runEarned) ? ' · ' + waitText(req - S.runEarned) : ''));
    $('prestigeBtn').disabled = !E.canPrestige(S);
    toggleClass($('prestigeBtn'), 'ready', E.canPrestige(S));
    toggleClass($('ascendBtn'), 'ready', E.canAscend(S));
    var showAsc = S.prestigeAsc > 0 || S.ascends > 0;
    $('ascendRow').hidden = !showAsc;
    if (showAsc) {
      setText($('ascendSub'), E.canAscend(S) ? LF('Ready: +{0} bamboo', E.bambooOnAscend(S)) : LF('{0} / {1} prestiges', S.prestigeAsc, C.ascendPrestiges));
      $('ascendBtn').disabled = !E.canAscend(S);
    }
    // [v5] bulk prestige (after the first tile) and the graphene tile row
    var bk = E.bulkCount(S);
    $('bulkBtn').hidden = !(bk >= 2);
    if (bk >= 2) setText($('bulkBtn'), L('Take all') + ' ' + bk);
    var showTile = S.tiles > 0 || (S.lattice.circum2 && S.fusion.slots.length >= 19);
    $('tileRow').hidden = !showTile;
    if (showTile) {
      setText($('tileCount'), S.tiles ? '(' + LF('{0} laid, bps ×{1}', S.tiles, fmt(D.tileMult, { small: 0 })) + ')' : '');
      var tn = S.fusion.slots.length === C.tile.need, ta = (S.ascLayer || 0) >= C.tile.minAsc;
      setText($('tileSub'), E.canTile(S) ? LF('Ready: bps ×{0} forever', C.tile.mult) : (tn ? '' : LF('Fuse circumcircumcoronene ({0} / 37)', S.fusion.slots.length)) + (tn || ta ? '' : ' · ') + (ta ? '' : LF('{0} / {1} ascensions', S.ascLayer || 0, C.tile.minAsc)));
      $('tileBtn').disabled = !E.canTile(S);
      toggleClass($('tileBtn'), 'ready', E.canTile(S));
    }
    var to = S.takeover, box = $('takeover');
    box.hidden = !to.active;
    if (to.active) {
      setText($('toStolen'), fmt(to.stolen));
      setText($('toPct'), Math.round(E.takeoverReturn(S) * 100) + '%');
      setText($('toHint'), to.cut ? 'Sparks have cut the theft to ' + Math.round(E.stealShare(S) * 100) + '% of your bps.' : 'Tap sparks to slow the theft.');
    }
  }

  function setDot(tab, on) {
    var t = document.querySelector('.tab[data-tab="' + tab + '"]');
    var d = t.querySelector('.dot');
    if (on && !d) t.appendChild(el('span', 'dot'));
    else if (!on && d) d.remove();
    // [v5] the More button carries a dot when any tab inside it has one
    var more = $('tabbtn-more'), any = !!document.querySelector('.tab-extra .dot'), md = more.querySelector('.dot');
    if (any && !md) more.appendChild(el('span', 'dot')); else if (!any && md) md.remove();
  }

  function danielAffordable() {
    return C.daniel.some(function (def) { return (S.daniel[def.id] || 0) < def.max && S.eyes >= E.danielCost(S, def.id); });
  }
  function pandaAffordable() {
    return ['redPanda', 'snack', 'oreo', 'torch', 'heated'].some(function (id) { return E.pandaCost(S, id) <= S.bamboo; });
  }

  // Cheap counter refresh, run every animation frame so the numbers roll smoothly.
  // [v4] news line: a new line every 20 s
  var newsIdx = -1, newsAt = -1e9;
  function renderNews() {
    var now = performance.now();
    if (now - newsAt < 20000) return;
    newsAt = now; newsIdx = BZ.newsPick(S, D, newsIdx);
    var n = $('news'); if (!n) return;
    n.textContent = newsIdx >= 0 ? BZ.NEWS[newsIdx][1] : '';
    if (!S.settings.reduceMotion) { n.classList.remove('in'); void n.offsetWidth; n.classList.add('in'); }
  }
  // [v4] the first time your bank reaches each new number name, a wave runs across the screen
  function checkNumWave() {
    if (!(S.benzene >= 1e6)) return;
    var k = Math.floor(Math.log10(S.benzene) / 3 + 1e-9);
    if (k <= S.numTier) return;
    S.numTier = k;
    var name = BZ.NUM_NAMES[k] || ('10^' + 3 * k);
    var w = $('numWave');
    w.textContent = 'One ' + name + ' benzene!';
    announce('You reached one ' + name + ' benzene.');
    if (S.settings.reduceMotion) { toast(LF('One {0} benzene!', L(name)), null, 'gold'); return; }
    w.hidden = false; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go');
    clearTimeout(checkNumWave.t); checkNumWave.t = setTimeout(function () { w.hidden = true; }, 2600);
  }

  function renderCounters() {
    // interpolate between 20 Hz logic ticks so the counter rolls instead of stepping
    var since = Math.min(0.1, (performance.now() - lastLogic) / 1000);
    var rate = D ? D.bps * (S.takeover.active ? 1 - C.takeover.bpsSteal : 1) : 0;
    var b = fmt(Math.floor(Math.min(Number.MAX_VALUE, S.benzene + rate * since)));
    setText($('benzene'), b);
    setText($('miniBenzene'), window.innerWidth <= 420 ? fmt(Math.floor(Math.min(Number.MAX_VALUE, S.benzene + rate * since)), { compact: true }) : b);
  }

  // Full refresh (10× a second). Hidden tabs are skipped; their badges use cheap checks.
  var L = function (s) { return BZ.I18N.t(s); }, LF = function () { return BZ.I18N.f.apply(null, arguments); };
  function render() {
    D = D || E.derive(S);
    renderCounters();
    setText($('bps'), fmt(D.bps, { small: 1 }));
    setText($('bpc'), fmt(D.bpc, { small: 1 }));
    setText($('miniBps'), fmt(D.bps, { small: 1 }) + '/s');
    setText($('eyes'), fmt(S.eyes)); setText($('eyes2'), fmt(S.eyes));
    setText($('bamboo'), fmt(S.bamboo)); setText($('bamboo2'), fmt(S.bamboo));
    setText($('rings'), fmt(S.rings)); setText($('crystals'), fmt(S.crystals));
    $('smartBuy').hidden = !E.smartBuyUnlocked(S);
    $('curRings').hidden = !(S.ringsTotal > 0);
    $('curCrystals').hidden = !(S.crystalsTotal > 0);
    var labOn = E.benchUnlocked(S) || S.ringsTotal > 0, exOn = E.papersUnlocked(S);
    $('tabbtn-lab').hidden = !labOn; $('tabbtn-exams').hidden = !exOn;
    if ((activeTab === 'lab' && !labOn) || (activeTab === 'exams' && !exOn)) { switchTab('store'); return; }
    drawClicker(); renderCaption(); renderRail(); renderBanner();
    renderBuffs(); renderReset(); renderOrder(); renderNews(); checkNumWave(); checkGuides();
    if (activeTab === 'store') renderStore();
    else if (activeTab === 'lab') renderLab();
    else if (activeTab === 'exams') renderExams();
    else if (activeTab === 'notes') renderNotes();
    else if (activeTab === 'daniel') renderDaniel();
    else if (activeTab === 'panda') renderPanda();
    else if (activeTab === 'ach') renderAch();
    else if (activeTab === 'stats') renderStats();
    if (activeTab === 'ach') { renderCards(); renderGallery(); }
    setDot('daniel', activeTab !== 'daniel' && danielAffordable());
    setDot('panda', activeTab !== 'panda' && pandaAffordable());
    var achN = Object.keys(S.ach).length;
    if (activeTab === 'ach') seenAch = achN;
    setDot('ach', activeTab !== 'ach' && achN > seenAch);
    if (activeTab !== 'notes') setDot('notes', Object.keys(newPages).length > 0);
    setDot('lab', labOn && activeTab !== 'lab' && S.fusion.slots.length < 7 && !E.inPaper(S, 'p5') && S.rings >= E.fusionCost(S, 1));
  }

  /* ================= v2 interface ================= */
  function fillIcons(root) {
    (root || document).querySelectorAll('i[data-icon]').forEach(function (n) {
      var w = el('span', 'icn', ic(n.getAttribute('data-icon')));
      n.parentNode.replaceChild(w, n);
    });
  }
  function setIcon(node, name) {
    var h = name ? ic(name) : '?';
    if (node._h !== h) { node.innerHTML = h; node._h = h; }
  }
  function setHTML(node, h) { if (node._h !== h) { node.innerHTML = h; node._h = h; } }
  function formula(m) { return 'C<sub>' + m.C + '</sub>H<sub>' + m.H + '</sub>' + (m.N ? 'N' + (m.N > 1 ? '<sub>' + m.N + '</sub>' : '') : ''); }
  function curShown() { return D.aza && D.aza.n ? { name: D.aza.name, C: D.aza.C, H: D.aza.H, N: D.aza.N, id: D.mol.id } : D.mol; } // [v5] the molecule with its N
  function eta(missing) {
    if (!(missing > 0)) return 'now';
    var rate = D.bps * (S.takeover.active ? 1 - C.takeover.bpsSteal : 1);
    return rate > 0 ? 'in ' + BZ.fmtTime(Math.ceil(missing / rate)) : 'no income yet';
  }

  /* ---- the structural formula you click ---- */
  var clk = { key: '', dbl: [[], []], res: 0, svg: null };
  function drawClicker() {
    var slots = S.fusion.slots, sk = S.settings.skeletal || slots.length > 2;
    var key = slots.slice().sort().join(',') + (sk ? 's' : 'l') + (S.settings.spin ? 'r' : '') + JSON.stringify(S.fusion.aza || []);
    if (key === clk.key) return;
    clk.key = key;
    var m = BZ.Art.molecule(slots, { R: 40, labels: !sk, both: true, centered: !!S.settings.spin, cls: 'res' + clk.res, aza: S.fusion.aza });
    var big = $('bigBenzene'), mol = E.curMol(S), bx = m.box.map(Number);
    // everything sits in one <g> so the optional spin can rotate it about the centre of the drawing
    // spin about the centre of the carbon skeleton; rest at its rotation symmetry (60° benzene, 120° triphenylene, 180° pyrene, ...)
    clk.cx = m.centre[0]; clk.cy = m.centre[1];
    clk.step = m.symStep;
    big.innerHTML = '<span class="glow"></span><svg class="mol res' + clk.res + '" viewBox="' + m.box.join(' ') + '" aria-hidden="true"><g class="spin">' + m.inner + '</g></svg>';
    clk.svg = big.querySelector('svg.mol'); clk.g = clk.svg.querySelector('g.spin'); clk.dbl = m.dbl;
    applySpin();
    toggleClass(big, 'coronene', mol.id === 'coronene');
    big.setAttribute('aria-label', LF('Click the {0}', L(mol.name).toLowerCase()));
    setHTML($('miniClick'), BZ.Art.molecule([0], { R: 30, pad: 6 }).svg);
  }
  /* Optional smooth spin: each click adds angular speed, friction slows it, then it eases forward to rest
     at the next angle where the molecule looks the same again: 360/n degrees for its n-fold rotation symmetry. */
  var spin = { a: 0, v: 0, raf: 0, t: 0, target: null };
  function applySpin() {
    if (!clk.g) return;
    var a = Math.round((((spin.a % 360) + 360) % 360) * 100) / 100;
    if (a) clk.g.setAttribute('transform', 'rotate(' + a + ' ' + clk.cx + ' ' + clk.cy + ')'); else clk.g.removeAttribute('transform');
    clk.svg.style.setProperty('--rot', a + 'deg');
  }
  function spinKick() {
    if (!S.settings.spin || S.settings.reduceMotion) return;
    spin.v = Math.min(Math.max(spin.v, 0) + 120, 1080); spin.target = null;
    if (!spin.raf) { spin.t = performance.now(); spin.raf = requestAnimationFrame(spinStep); }
  }
  function spinStep(now) {
    var dt = Math.min(0.05, Math.max(0, (now - spin.t) / 1000)); spin.t = now;
    if (spin.target == null && spin.v > 90) { // coasting: friction only
      spin.a += spin.v * dt; spin.v *= Math.exp(-1.4 * dt);
    } else { // settling: a critically damped spring pulls it to the nearest resting angle ahead
      if (spin.target == null) {
        var st = clk.step || 360; // always forward to the next symmetric angle, never back
        spin.target = Math.ceil(spin.a / st - 1e-6) * st;
      }
      var k = 20, x = spin.target - spin.a;
      spin.v += (k * x - 2 * Math.sqrt(k) * spin.v) * dt;
      spin.a += spin.v * dt;
      if (Math.abs(spin.target - spin.a) < 0.05 && Math.abs(spin.v) < 0.5) { spin.a = spin.target; spin.v = 0; spin.target = null; }
    }
    if (spin.target == null && spin.v === 0) { spin.a = ((spin.a % 360) + 360) % 360; applySpin(); spin.raf = 0; return; }
    applySpin();
    spin.raf = requestAnimationFrame(spinStep);
  }
  function stopSpin() { if (spin.raf) cancelAnimationFrame(spin.raf); spin.raf = 0; spin.v = 0; spin.a = 0; spin.target = null; applySpin(); }

  function segDist(px, py, b) {
    var dx = b[2] - b[0], dy = b[3] - b[1], L = dx * dx + dy * dy;
    var t = L ? Math.max(0, Math.min(1, ((px - b[0]) * dx + (py - b[1]) * dy) / L)) : 0;
    return Math.hypot(px - (b[0] + t * dx), py - (b[1] + t * dy));
  }
  // A click within 12 px of a double bond of the structure on screen is a resonance hit (+10%).
  function resonanceHit(x, y) {
    if (!clk.svg || !clk.svg.getScreenCTM) return false;
    var M = clk.svg.getScreenCTM(); if (!M) return false;
    var I = M.inverse(), px = I.a * x + I.c * y + I.e, py = I.b * x + I.d * y + I.f;
    if (spin.a % 360) { // undo the spin so the point lines up with the unrotated bond list
      var r = -spin.a * Math.PI / 180, ux = px - clk.cx, uy = py - clk.cy;
      px = clk.cx + ux * Math.cos(r) - uy * Math.sin(r); py = clk.cy + ux * Math.sin(r) + uy * Math.cos(r);
    }
    var tol = 12 / Math.hypot(M.a, M.b);
    return (clk.dbl[clk.res] || []).some(function (b) { return segDist(px, py, b) <= tol; });
  }
  function flipResonance() {
    clk.res ^= 1;
    if (clk.svg) { clk.svg.classList.remove('res0', 'res1'); clk.svg.classList.add('res' + clk.res); }
  }
  function renderCaption() {
    var m = curShown();
    // the resonance note floats just above the label, so it never pushes the label off centre
    var h = '<span class="cap"><b>' + esc(m.name) + '</b> ' + formula(m) + (m.id === 'benzene' ? '' : ' · bps ×' + fmt(D.fusionMult, { small: 2 })) +
      '<span class="res-hit" id="resHit">resonance +10%</span></span>';
    setHTML($('molCaption'), h);
  }

  /* ---- progress card: rings and ascend pips, next goal (the prestige bar itself is in renderReset) ---- */
  function renderRail() {
    var req = E.prestigeReq(S), n = S.fusion.slots.length;
    var showRings = S.ringsTotal > 0 || S.crystalsTotal > 0;
    $('ringsRow').hidden = !showRings;
    if (showRings) {
      var hx = '';
      for (var i = 0; i < 7; i++) hx += '<i' + (i < n ? ' class="on"' : '') + '></i>';
      setHTML($('ringHexes'), hx);
      toggleClass($('ringHexes'), 'gold', n === 7);
      setText($('ringSpare'), S.rings + ' spare');
    }
    if (S.prestigeAsc > 0 || S.ascends > 0) {
      var pp = '', pa = Math.min(S.prestigeAsc, C.ascendPrestiges);
      for (var j = 0; j < C.ascendPrestiges; j++) pp += '<i' + (j < pa ? ' class="on"' : '') + '></i>';
      setHTML($('ascendPips'), pp);
    }
    // next goal: whichever comes first, the next store item or the prestige / paper target
    var rate = D.bps > 0 ? D.bps : 0, best = null;
    C.items.forEach(function (def) {
      var cost = E.itemCost(S, def.id, 1, D.mostExpensive);
      if (cost > S.benzene && (!best || cost < best.cost)) best = { cost: cost, name: LF('Buy a {0}', L(def.name)), miss: cost - S.benzene };
    });
    var big = S.paper.id ? { name: 'Finish the paper', miss: S.paper.target - S.runEarned }
      : E.canPrestige(S) ? { name: 'Prestige', miss: 0 } : { name: 'Prestige', miss: req - S.runEarned };
    var g = (!best || big.miss <= best.miss || !rate) ? big : best;
    var cur = S.items.cursor || 0;
    if (!S.paper.id || S.paper.id === 'p1') {
      if (!rate && !cur) g = { name: 'Buy your first Cursor', miss: E.itemCost(S, 'cursor', 1, D.mostExpensive) - S.benzene, noEta: true };
      else if (cur < C.milestoneEvery && S.prestigeTotal === 0 && !E.canPrestige(S))
        g = { name: C.milestoneEvery + ' Cursors (×' + C.milestoneMult + ' Cursor output)', miss: E.itemCost(S, 'cursor', C.milestoneEvery - cur, D.mostExpensive) - S.benzene };
    }
    // [v6] what next: something you can do right now comes before the next thing to save up for
    var act = !E.canPrestige(S) && whatNext();
    var ng = $('nextGoal'); ng.hidden = S.settings.whatNext === false;
    if (act) { g = { name: act.name, miss: 0 }; nextGo = act.go; } else nextGo = null;
    toggleClass(ng, 'go', !!nextGo); if (nextGo) { ng.setAttribute('role', 'button'); ng.tabIndex = 0; } else { ng.removeAttribute('role'); ng.removeAttribute('tabindex'); }
    setHTML(ng, LF('Next: {0}', esc(L(g.name))) + '<span>' + (g.miss > 0 ? (g.noEta ? LF('{0} more', fmt(g.miss)) : eta(g.miss)) : L('ready')) + (nextGo ? ' →' : '') + '</span>');
  }

  // [v6] the most useful thing to do right now, from numbers the game already has (null: nothing is waiting)
  var nextGo = null;
  function whatNext() {
    if (S.paper.id) return null;
    if (E.canTile(S)) return { name: 'Lay a graphene tile', go: null };
    if (E.canAscend(S)) return { name: 'Ascend', go: null };
    var labOn = E.benchUnlocked(S) || S.ringsTotal > 0;
    if (labOn && S.fusion.slots.length < 7 && !E.inPaper(S, 'p5') && S.rings >= E.fusionCost(S, 1)) return { name: 'Fuse a ring in the Lab', go: 'fusion' };
    if (C.lattice.some(function (n) { return !n.future && (!S.lattice[n.id] || n.repeat) && (n.tier !== 2 || E.tier2Open(S)) && E.nodeCost(S, n.id) <= S.crystals; })) return { name: 'Buy a Lattice node', go: 'fusion' };
    if (E.nmrUnlocked(S) && S.time >= S.nmrNext) return { name: 'Solve a spectrum puzzle', go: 'nmr' };
    if (E.benchUnlocked(S) && C.plants.some(function (pl) { return (S.reag[pl.id] || 0) >= E.plantCap(S, pl.id); })) return { name: 'Use your reagents: a plant is full', go: 'bench' };
    return null;
  }
  function goNext() {
    if (!nextGo) return;
    S.settings.labSub = nextGo; switchTab('lab'); renderLabSubs();
  }

  /* ---- exam banner ---- */
  function renderBanner() {
    var b = $('paperBanner'), id = S.paper.id;
    b.hidden = !id; if (!id) return;
    if (!b._built) {
      b.innerHTML = '<div class="pb-title"><span id="pbName"></span><span id="pbTime"></span></div><div class="pb-rule" id="pbRule"></div>' +
        '<div class="bar"><i id="pbBar"></i></div><div class="pb-foot"><span id="pbProg"></span><button class="btn" type="button" id="pbQuit">Give up</button></div>';
      b._built = true;
      $('pbQuit').addEventListener('click', confirmAbandon);
    }
    var def = E.paperDef(id), t = S.time - S.paper.start, prog = Math.min(1, S.runEarned / S.paper.target);
    setHTML($('pbName'), ic('exam') + ' Paper ' + id.slice(1) + ': ' + esc(def.name));
    setText($('pbTime'), BZ.fmtTime(Math.floor(t)));
    setText($('pbRule'), def.rule);
    $('pbBar').style.width = (prog * 100).toFixed(1) + '%';
    setHTML($('pbProg'), fmt(S.runEarned) + ' / ' + fmt(S.paper.target) + ' · grade now: <b>' + E.gradeName(E.gradeFor(def, t)) + '</b>');
  }
  function confirmAbandon() {
    if (!S.paper.id) return;
    modal('Give up the paper?', '<p>You get your old run back. No grade is recorded for this attempt.</p>',
      [{ label: 'Keep going' }, { label: 'Give up', cls: 'btn-danger', fn: function () { E.abandonPaper(S); afterPurchase(); toast('Paper abandoned', 'Your run is back.'); } }]);
  }

  /* ---- Lab: fusion board, route, Lattice, reaction bench ---- */
  var sel = [], BR = 46;
  function maxSlot() { return E.outer2Open(S) ? 36 : E.outerOpen(S) ? 18 : 6; }
  function canAdd(x) {
    var sl = S.fusion.slots;
    if (sl.indexOf(x) >= 0) return false;
    if (E.molOf(sl.concat([x]))) return true;
    for (var y = 1; y <= maxSlot(); y++) if (y !== x && sl.indexOf(y) < 0 && E.molOf(sl.concat([x, y]))) return true;
    return false;
  }
  function soloOK(x) { var sl = S.fusion.slots; return sl.indexOf(x) < 0 && !!E.molOf(sl.concat([x])); }
  function partnersOf(x) { // empty slots y that make a real molecule together with x
    var sl = S.fusion.slots, out = [];
    for (var y = 1; y <= maxSlot(); y++) if (y !== x && sl.indexOf(y) < 0 && E.molOf(sl.concat([x, y]))) out.push(y);
    return out;
  }
  function renderBoard() {
    var sl = S.fusion.slots, full = sl.length >= 7, outer = E.outerOpen(S), outer2 = E.outer2Open(S), BRx = outer2 ? BR * 0.43 : outer ? BR * 0.6 : BR;
    var key = sl.join(',') + '|' + sel.join(',') + '|' + E.inPaper(S, 'p5') + '|' + outer + outer2 + '|' + JSON.stringify(S.fusion.aza || []) + azaMode;
    var board = $('board');
    if (board._k === key) return;
    board._k = key;
    var out = [];
    BZ.Art.boardCells(BRx, outer2 ? 37 : outer ? 19 : 7).forEach(function (c) {
      var filled = sl.indexOf(c.slot) >= 0, s = sel.indexOf(c.slot) >= 0;
      var cls = 'cell' + (filled ? ' filled' : s ? ' sel' :
        sel.length === 1 ? (partnersOf(sel[0]).indexOf(c.slot) >= 0 ? ' partner' : '') :
        sel.length ? '' : soloOK(c.slot) ? ' can' : canAdd(c.slot) ? ' pair' : '');
      out.push('<polygon class="' + cls + '" data-slot="' + c.slot + '" points="' + c.pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '">' +
        '<title>' + esc(filled ? L('Fused') : soloOK(c.slot) ? L('Can fuse on its own') : canAdd(c.slot) ? L('Needs a partner hexagon') : LF('Empty slot {0}', c.slot)) + '</title></polygon>');
      if (!filled) out.push('<text class="slotno" x="' + c.c[0].toFixed(1) + '" y="' + c.c[1].toFixed(1) + '">' + (s ? '+' : '') + '</text>');
    });
    out.push('<g class="mol">' + BZ.Art.molecule(sl, { R: BRx, aza: S.fusion.aza }).inner + '</g>');
    if (azaMode) E.azaSites(S).forEach(function (a) { // [v5] tap a CH corner to put N there
      var p = BZ.Art.hexVerts(BZ.Art.slotHex(a[0]), BRx)[a[1]], on = (S.fusion.aza || []).some(function (z) { return z[0] === a[0] && z[1] === a[1]; });
      out.push('<circle class="aza-site' + (on ? ' on' : '') + '" data-aza="' + a[0] + ',' + a[1] + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (BRx * 0.28).toFixed(1) + '"><title>' + esc(L(on ? 'Take the N off (the NH₃ is not refunded)' : 'Put N here (1 NH₃)')) + '</title></circle>');
    });
    if (!E.inPaper(S, 'p5')) BZ.Art.clar(sl).slots.forEach(function (k) { // [v4] Clar sextets drawn as circles
      var c = BZ.Art.center(BZ.Art.slotHex(k), BRx); out.push('<circle class="clar" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (BRx * 0.5).toFixed(1) + '"/>');
    });
    board.innerHTML = out.join('');
    toggleClass(board, 'coronene', full);
  }
  function renderFusionSide() {
    var m = D.mol, sl = S.fusion.slots, next = E.fusionCost(S, 1);
    var key = [sl.join(','), sel.join(','), S.rings, S.paper.id, D.bankRings, JSON.stringify(S.fusion.aza || []), azaMode, S.reag.nh3, E.benchUnlocked(S), E.outerOpen(S), E.outer2Open(S), S.mod, BZ.I18N.lang()].join('|');
    var box = $('fusionSide');
    if (box._k === key) return;
    box._k = key;
    var shown = curShown();
    var h = '<h3>' + esc(shown.name) + '</h3><div class="formula">' + formula(shown) + ' · fusion bonus <b>×' + fmt(D.fusionMult, { small: 2 }) + '</b> bps</div>';
    if (E.benchUnlocked(S) && !E.inPaper(S, 'p5')) { // [v5] nitrogen in the ring
      var na = D.aza.n, per = Math.round((S.lattice.doping ? C.aza.doped : C.aza.per) * 100);
      h += '<div class="aza-box"><div class="muted" title="An N can take the place of any CH, never a carbon shared by two rings. Lasts until you ascend.">N in the ring: <b class="hl">' + na + '</b>/' + C.aza.max + ' · <b class="hl">+' + per + '%</b> bps each · costs 1 NH₃ (you have <b class="hl">' + S.reag.nh3 + '</b>)</div>' +
        '<button type="button" class="btn' + (azaMode ? ' btn-primary' : '') + '" data-act="azaMode">' + (azaMode ? 'Done placing N' : 'Place N') + '</button></div>';
    }
    h += '<div class="muted clar-line" title="Clar sextets: the most rings you can circle, no two sharing a carbon, with every other carbon still in a double bond. Each one past the first adds bps.">Clar sextets: <b class="hl">' + D.clar + '</b> · +' + Math.round(C.clarBps * 100) + '% each past the first' + (D.clar > 1 ? ' → <b class="hl">+' + Math.round(C.clarBps * (D.clar - 1) * 100) + '%</b>' : '') + '</div>';
    h += '<div class="muted">' + LF('Spare rings: {0}', '<b class="hl">' + S.rings + '</b>') + (sl.length < 7 ? ' · ' + LF('next fusion costs {0}', '<b class="hl">' + next + '</b>') : '') + '</div>';
    if (E.boardFull(S)) h += '<div class="muted bank-line">' + (D.bankRings ? LF('Ring bank: the board is full, so each spare ring gives +{0}% bps until you ascend (up to {1} rings): <b>+{2}%</b> now.', Math.round(C.ringBank.per * 100), C.ringBank.cap, Math.round((D.bankMult - 1) * 100))
      : LF('Ring bank: the board is full, so each spare ring gives +{0}% bps until you ascend (up to {1} rings).', Math.round(C.ringBank.per * 100), C.ringBank.cap)) + '</div>';
    // [v5.6] every line here is one template, so it reads whole in Japanese and Chinese
    var cr = E.crystalsOnAscend(S), crys = LF(cr === 1 ? 'Your next ascend gives {0} crystal.' : 'Your next ascend gives {0} crystals.', cr);
    if (E.inPaper(S, 'p5')) h += '<div class="preview bad">' + L('Fusion is switched off during Paper 5.') + '</div>';
    else if (sel.length) h += selPreview(sl);   // [v5.5] a picked hexagon always gets its Fuse button, whatever ring is complete
    else if (sl.length === 37) h += '<div class="preview ok">' + L('Circumcircumcoronene, C<sub>96</sub>H<sub>24</sub>, is complete.') + ' ' + crys + ' ' +
      (E.canTile(S) ? L('You can also lay it down as a <b>graphene tile</b> (under Progress).') : LF('After {0} ascensions since your last tile (now {1}), you can lay it down as a graphene tile.', C.tile.minAsc, S.ascLayer || 0)) + '</div>';
    else if (sl.length >= 19 && E.outer2Open(S) && !sel.length) h += '<div class="preview ok">' + (sl.length === 19 ? L('Circumcoronene is complete.') + ' ' : '') +
      LF('The third ring is open: {0} hexagons to go to circumcircumcoronene, C<sub>96</sub>H<sub>24</sub>. Each costs {1} ring.', 37 - sl.length, C.circum.ringCost) + ' ' + crys + '</div>';
    else if (sl.length === 19) h += '<div class="preview ok">' + L('Circumcoronene, C<sub>54</sub>H<sub>18</sub>, is complete.') + ' ' + crys + (S.lattice.circum2 ? '' : ' ' + LF('The Lattice node Circumcircumcoronene opens {0} more hexagons around it.', 18)) + '</div>';
    else if (sl.length >= 7 && E.outerOpen(S) && !sel.length) h += '<div class="preview ok">' + (sl.length === 7 ? L('Coronene is complete.') + ' ' : '') +
      LF('The outer ring is open: each outer hexagon costs {0} ring, and some spots need a partner so no carbon is left without a double bond.', C.circum.ringCost) + ' ' + crys + '</div>';
    else if (sl.length === 7) h += '<div class="preview ok">' + L('Coronene is complete.') + ' ' + crys + (S.lattice.circum ? '' : ' ' + LF('The Lattice node Circumcoronene opens {0} more hexagons around it.', 12)) + '</div>';
    else h += '<div class="preview"><span class="key can"></span><span class="key pair"></span>' + L('Tap an empty hexagon. Dashed ones fuse on their own; dotted ones need a partner (a double fusion).') + '</div>';
    box.innerHTML = h;
  }
  function selPreview(sl) {
    var h = '';
    if (sel.length === 1 && !soloOK(sel[0])) {
      var ps = partnersOf(sel[0]), names = [];
      ps.forEach(function (y) { var mm = E.molOf(sl.concat([sel[0], y])); if (mm && names.indexOf(mm.name) < 0) names.push(mm.name); });
      h += '<div class="preview">This hexagon needs a partner. Tap one of the glowing hexagons to make ' + esc(names.join(' or ')) +
        ' (double fusion, ' + E.fusionCost(S, 2) + ' rings).</div>';
    } else {
      var pv = E.fusePreview(S, sel);
      if (pv.reason === 'radical') h += '<div class="preview bad">That shape has no Kekulé structure (it would be a radical), so it is not allowed. Try another hexagon.</div>';
      else h += '<div class="preview ' + (pv.ok ? 'ok' : '') + '">' + LF('Makes {0}', '<b>' + esc(pv.mol.name) + '</b> ' + formula(pv.mol)) +
        ', bps ×' + fmt(E.fusionBonus(pv.mol.C, S.mod === 'thin'), { small: 2 }) + '.<br>' + esc(pv.mol.perk) +
        '<button class="btn btn-primary" type="button" data-act="fuse"' + (pv.ok ? '' : ' disabled') + '>' +
        (pv.ok ? LF(pv.cost === 1 ? 'Fuse for {0} ring' : 'Fuse for {0} rings', pv.cost) : LF(pv.cost - S.rings === 1 ? 'Need {0} more ring' : 'Need {0} more rings', pv.cost - S.rings)) + '</button>' +
        (sel.length === 1 && partnersOf(sel[0]).length ? '<small class="muted">Or tap a glowing hexagon for a double fusion.</small>' : '') + '</div>';
    }
    return h;
  }
  function autoRouteLine() {
    if (!S.lattice.autofuse) return '';
    var L = S.fusionLast, n = E.routeSize(L), m = E.routeMol(L);
    var txt = L.length ? 'Auto-fuse saved route: <b>' + esc(m ? m.name : '?') + '</b>, ' + n + '/6 rings fused.' +
        (E.routeComplete(L) ? ' A new route replaces it only when it also reaches coronene.' : ' It is kept until you ascend with a longer route.')
      : 'Auto-fuse saved route: none yet, so it follows the standard route to coronene. Your next ascend records your route.';
    return '<p class="autoroute">' + ic('robot') + txt + (L.length ? ' <button class="btn" type="button" data-act="clearRoute">Forget it</button>' : '') + '</p>';
  }
  function renderRoute() {
    var key = S.fusion.route.join(',') + E.inPaper(S, 'p5') + JSON.stringify(S.fusionLast) + !!S.lattice.autofuse;
    var box = $('routeBox');
    if (box._k === key) return;
    box._k = key;
    var rt = S.fusion.route.filter(function (id) { return id !== 'benzene' && E.molById(id); });   // [v5.6] outer molecules have no perk
    if (!rt.length) { box.innerHTML = autoRouteLine() + '<p class="hint">Every molecule you pass through on the way to coronene adds its perk, so the route matters. Perks reset when you ascend.</p>'; return; }
    box.innerHTML = autoRouteLine() + '<p class="hint">Perks from your route (they reset when you ascend)' + (E.inPaper(S, 'p5') ? ', switched off for Paper 5' : '') + ':</p>' +
      rt.map(function (id, i) {
        var mol = E.molById(id), prev = E.molById(i ? rt[i - 1] : 'benzene');
        // highlight the ring(s) this step added, when the previous molecule sits inside this one as drawn
        var added = prev && prev.rings.every(function (x) { return mol.rings.indexOf(x) >= 0; })
          ? mol.rings.filter(function (x) { return prev.rings.indexOf(x) < 0; }) : [];
        return '<div class="perk"><span class="perk-pic">' + BZ.Art.molecule(mol.rings, { R: 20, pad: 4, highlight: added }).svg + '</span><div><b>' + esc(mol.name) +
          ' <small>' + formula(mol) + '</small></b><span>' + esc(mol.perk) + '</span></div></div>';
      }).join('');
  }
  function renderLattice() {
    var box = $('latticeBox'), show = S.crystalsTotal > 0 || D.mol.id === 'coronene';
    box.hidden = !show; if (!show) return;
    var t2 = E.tier2Open(S), key = S.crystals + '|' + Object.keys(S.lattice).join(',') + '|' + S.anneal + '|' + t2;
    if (box._k === key) return;
    box._k = key;
    var node = function (n) {
      var own = !!S.lattice[n.id] && !n.repeat, c = E.nodeCost(S, n.id), lock = n.tier === 2 && !t2;
      return '<div class="node' + (own ? ' owned' : '') + (lock ? ' future' : '') + '"><b>' + esc(n.name) + (n.repeat && S.anneal ? ' · level ' + S.anneal : '') + '</b><span>' + esc(n.desc) + '</span>' +
        (own ? '<small>Owned</small>' : lock ? '<small>Opens with ' + C.latticeTier2At + ' first-row nodes</small>' :
          '<button class="btn" type="button" data-node="' + n.id + '"' + (S.crystals >= c ? '' : ' disabled') + '>' + c + ' crystal' + (c === 1 ? '' : 's') + '</button>') + '</div>';
    };
    box.innerHTML = '<h3>' + ic('crystal') + 'The Lattice</h3><p>Spend coronene crystals on permanent upgrades. You have <b>' + S.crystals + '</b>.</p><div class="lattice">' +
      C.lattice.filter(function (n) { return !n.tier; }).map(node).join('') + '</div><h4 class="lat2">Second row</h4><div class="lattice">' +
      C.lattice.filter(function (n) { return n.tier === 2; }).map(node).join('') + '</div>';
  }
  var rxRows = {}, azaMode = false;
  function buildBench() {
    var box = $('benchBox');
    box.innerHTML = '<h3>' + ic('flask') + 'Reaction bench</h3><p id="benchHint"></p><div class="bench-slots" id="benchSlots"></div>' +
      '<div class="active-products" id="benchProducts"></div><div class="list" id="rxList"></div>' +
      '<h4 class="plants-h">' + ic('flask') + ' Reagent plants</h4><p class="muted">Every reaction uses one unit of reagent. These plants make them over time, even while you are away, and you keep them forever.</p><div class="plants" id="plantList"></div>';
    C.bench.reactions.forEach(function (rx) {
      var row = el('div', 'row rx');
      row.innerHTML = '<div class="row-icon">' + esc(rx.group) + '</div><div class="row-main"><div class="row-title"><span>' + esc(rx.name) + ' → ' + esc(rx.pname) + '</span></div>' +
        '<div class="row-desc">' + esc(rx.desc) + '</div>' +
        (rx.needs ? '<div class="row-desc warn">Starting it ends your Nitrobenzene boost straight away, before the ' + C.bench.sec + '-second wait.</div>' : '') +
        '<div class="rx-chem"><span><b>In-game cost</b> 1 ' + esc(E.plantDef(E.reagentOf(rx.id)).unit) + '</span><span><b>Real chemistry</b> ' + esc(rx.reagent) + '</span></div></div>';
      var b = el('button', 'row-buy'); b.type = 'button'; b.dataset.rx = rx.id;
      row.appendChild(b);
      $('rxList').appendChild(row);
      rxRows[rx.id] = { row: row, buy: b, rx: rx };
      if (S) BZ.I18N.apply(S.settings.lang || 'en', row);   // built before the save loads: applySettings translates it then
    });
  }
  // [v5.5] the list is rebuilt only when something on it changes (it used to be rebuilt 10 times a second, which
  // swallowed clicks that landed during a rebuild); the stock bars are updated in place
  function renderPlants() {
    var box = $('plantList'); if (!box) return;
    var key = C.plants.map(function (pl) { var c = E.plantCost(S, pl.id); return [S.plants[pl.id], S.reag[pl.id], S.benzene >= c, E.plantMaxLevels(S, pl.id)].join(':'); }).join('|') + BZ.I18N.lang();
    if (box._k !== key) {
      box._k = key;
      box.innerHTML = C.plants.map(function (pl) {
        var Lv = S.plants[pl.id], cap = E.plantCap(S, pl.id), c = E.plantCost(S, pl.id), k = E.plantMaxLevels(S, pl.id);
        return '<div class="plant" data-pl="' + pl.id + '"><div><b>' + esc(pl.name) + '</b> <span class="muted">· ' + esc(pl.process) + '</span> ' +
          (isFinite(c) ? '<span class="lvl">Lv <b class="hl">' + Lv + '</b>/' + C.plantMax + '</span>' : '<span class="badge-max">MAX</span>') +
          '<div class="muted small">' + esc(pl.eq) + '</div>' +
          '<div class="plant-stock"><b class="hl">' + S.reag[pl.id] + '</b> / ' + cap + ' ' + esc(pl.unit) + ' · <span class="pl-rate"></span></div>' +
          '<div class="bar"><i></i></div></div>' +
          (isFinite(c) ? '<div class="plant-btns"><button type="button" class="btn" data-plant="' + pl.id + '"' + (S.benzene >= c ? '' : ' disabled') + '>Lv ' + (Lv + 1) + '<small>' + fmt(c) + '</small></button>' +
            (k > 1 ? '<button type="button" class="btn" data-plant="' + pl.id + '" data-plant-max="1">+' + k + ' Lv<small>' + fmt(E.plantMaxCost(S, pl.id)) + '</small></button>' : '') + '</div>' : '') + '</div>';
      }).join('');
    }
    C.plants.forEach(function (pl) {
      var row = box.querySelector('[data-pl="' + pl.id + '"]'); if (!row) return;
      var cap = E.plantCap(S, pl.id), per = E.plantPeriod(S, pl.id), full = S.reag[pl.id] >= cap, starved = pl.uses && S.reag[pl.uses] < 1 && !full;
      setText(row.querySelector('.pl-rate'), full ? 'full' : starved ? 'waiting for NH₃' : 'one every ' + BZ.fmtTime(Math.ceil(per)));
      row.querySelector('.bar i').style.width = (full ? 100 : Math.min(100, S.reagT[pl.id] / per * 100)).toFixed(0) + '%';
    });
  }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function rxEffect(prod, b) { // the boost an active product gives right now, at its yield
    if (prod === 'nitro') return '+' + pct(b) + ' per click';
    if (prod === 'toluene') return '+' + pct(b) + ' bps';
    if (prod === 'chloro') return 'golden +' + pct(b) + ' as often';
    if (prod === 'sulfonic') return 'prices −' + pct(b);
    if (prod === 'aniline') return '+' + pct(b) + ' bps, +' + pct(3 * b) + ' per click';
    return '+' + pct(b);
  }
  function renderBench() {
    var on = E.benchUnlocked(S);
    $('rxList').hidden = !on;
    if (!on) { setText($('benchHint'), 'Prestige once to unlock the bench: real benzene reactions that give 10-minute boosts.'); setHTML($('benchSlots'), ''); return; }
    var yr = E.yieldRange(S), n = E.benchSlots(S);
    setHTML($('benchHint'), 'Each reaction uses one unit of reagent from the plants below, takes ' + C.bench.sec + 's and lasts ' + (C.bench.dur / 60) + ' min. Yield is random between ' +
      Math.round(yr[0] * 100) + '% and ' + Math.round(yr[1] * 100) + '% (the Catalyst in the Daniel store raises the low end), and the boost scales with it.');
    var sh = '';
    for (var i = 0; i < n; i++) {
      var sl = S.bench.slots[i];
      if (sl) {
        var rx = E.rxDef(sl.rx), p = Math.min(1, (S.time - sl.start) / C.bench.sec);
        sh += '<div class="slot busy">' + esc(rx.name) + ': ' + Math.max(0, Math.ceil(C.bench.sec - (S.time - sl.start))) + 's left<div class="bar"><i style="width:' + (p * 100).toFixed(0) + '%"></i></div></div>';
      } else sh += '<div class="slot">Empty slot</div>';
    }
    setHTML($('benchSlots'), sh);
    var ph = '';
    for (var k in S.bench.active) {
      var a = S.bench.active[k], r = null;
      C.bench.reactions.forEach(function (x) { if (x.product === k) r = x; });
      if (r && a.until > S.time) ph += '<span class="prod">' + esc(r.pname) + ' ' + Math.round(a.y * 100) + '%: <b>' + esc(rxEffect(k, E.productBoost(S, k))) + '</b> · ' + BZ.fmtTime(Math.ceil(a.until - S.time)) + '</span>';
    }
    setHTML($('benchProducts'), ph);
    renderPlants();
    C.bench.reactions.forEach(function (rx) {
      var R = rxRows[rx.id], can = E.canReact(S, rx.id), rg = E.reagentOf(rx.id), unit = E.plantDef(rg).unit;
      var busy = S.bench.slots.some(function (s) { return s.rx === rx.id; });
      var lab = busy ? 'Running<small>wait</small>' : rx.needs && !E.productBoost(S, rx.needs) ? '—<small>needs nitro</small>' :
        S.bench.slots.length >= n ? '—<small>bench full</small>' : !E.hasReagent(S, rx.id) ? '—<small>no ' + unit + ' yet</small>' :
        '1 ' + unit + '<small>' + (rx.needs ? 'uses up nitro now' : 'you have ' + S.reag[rg]) + '</small>';
      setHTML(R.buy, lab);
      R.buy.disabled = !can;
      toggleClass(R.row, 'can', can);
    });
  }
  /* ---- [v4] directing groups, Hückel bench, long syntheses ---- */
  var DI = { base: '', rx: 'nitration', pos: 'p' }, HK = { n: 6, q: 0, x: 'C' }, hkLast = null;
  var BASE_GROUP = { toluene: 'CH₃', nitro: 'NO₂', chloro: 'Cl', sulfonic: 'SO₃H' };
  function ringPick(base) { // a benzene ring with the group on top and tappable o/m/p positions
    var R = 26, cx = 60, cy = 62, pts = [], out = [];
    for (var k = 0; k < 6; k++) { var a = (-90 + 60 * k) * Math.PI / 180; pts.push((cx + R * Math.cos(a)).toFixed(1) + ',' + (cy + R * Math.sin(a)).toFixed(1)); }
    out.push('<svg viewBox="0 0 120 124" class="di-ring" role="group" aria-label="' + esc(L('Pick a position')) + '"><polygon points="' + pts.join(' ') + '" class="di-bond"/>');
    out.push('<line x1="60" y1="36" x2="60" y2="20" class="di-bond"/><text x="60" y="14" class="di-grp">' + (BASE_GROUP[base] || '') + '</text>');
    [['o', [1, 5]], ['m', [2, 4]], ['p', [3]]].forEach(function (pp) {
      pp[1].forEach(function (k) {
        var a = (-90 + 60 * k) * Math.PI / 180, x = cx + (R + 13) * Math.cos(a), y = cy + (R + 13) * Math.sin(a);
        out.push('<g class="di-pos' + (DI.pos === pp[0] ? ' on' : '') + '" data-dipos="' + pp[0] + '" tabindex="0" role="button" aria-label="' + esc(L({ o: 'ortho', m: 'meta', p: 'para' }[pp[0]])) + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10"/><text x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '">' + pp[0] + '</text></g>');
      });
    });
    return out.join('') + '</svg>';
  }
  function renderDisub() {
    var box = $('disubBox'), on = E.benchUnlocked(S);
    box.hidden = !on; if (!on) return;
    var act = C.disub.bases.filter(function (b) { var a = S.bench.active[b]; return a && a.until > S.time; });
    if (act.indexOf(DI.base) < 0) DI.base = act[0] || '';
    var key = [act.join(), DI.base, DI.rx, DI.pos, S.di.name, Math.ceil(Math.max(0, S.di.until - S.time) / 5), S.benzene > 0].join('|');
    if (box._k === key) return; box._k = key;
    var h = '<h3>' + ic('flask') + ' Second substitution</h3><p class="muted">Put a second group on a ring you already made. The group that is already there decides where the next one goes: CH₃ and Cl send it <b>ortho/para</b>, NO₂ and SO₃H send it <b>meta</b>. ' +
      'The main product gives +' + Math.round(C.disub.major * 100) + '% bps for ' + (C.bench.dur / 60) + ' min (scaled by yield); a side product only +' + Math.round(C.disub.minor * 100) + '%.</p>';
    if (D.diOn) h += '<div class="preview ok">Running: <b>' + esc(S.di.name) + '</b> (' + (S.di.major ? 'main product' : 'side product') + '), +' + Math.round(S.di.v * 100) + '% bps for ' + BZ.fmtTime(Math.ceil(S.di.until - S.time)) + '.</div>';
    else if (!act.length) h += '<div class="preview">Run toluene (Friedel–Crafts), nitrobenzene, chlorobenzene or benzenesulfonic acid on the bench first.</div>';
    else {
      h += '<div class="di-pick"><div><div class="di-lab">Start from</div><div class="seg">' + act.map(function (b) { return '<button type="button" data-dibase="' + b + '" class="' + (DI.base === b ? 'active' : '') + '">' + esc(E.rxDef(C.bench.reactions.filter(function (r) { return r.product === b; })[0].id).pname) + '</button>'; }).join('') + '</div>' +
        '<div class="di-lab">Add</div><div class="seg">' + C.disub.reagents.map(function (r) { return '<button type="button" data-dirx="' + r + '" class="' + (DI.rx === r ? 'active' : '') + '">' + esc(E.rxDef(r).name) + '</button>'; }).join('') + '</div>' +
        '<div class="di-lab">Product</div><div class="di-name">' + esc(E.disubName(DI.base, DI.rx, DI.pos)) + '</div></div>' + ringPick(DI.base) + '</div>' +
        '<button type="button" class="btn btn-primary" data-digo="1"' + (E.hasReagent(S, DI.rx) ? '' : ' disabled') + '>React (1 ' + E.plantDef(E.reagentOf(DI.rx)).unit + ')</button>';
    }
    box.innerHTML = h;
  }
  function renderHuckel() {
    var box = $('huckelBox'), on = E.benchUnlocked(S);
    box.hidden = !on; if (!on) return;
    var arom = E.huckelAromatic(), found = arom.filter(function (h) { return S.huckel[h.key]; }).length, wait = Math.max(0, Math.ceil(S.huckelNext - S.time));
    var key = [HK.n, HK.q, HK.x, found, wait, hkLast && hkLast.key, S.calorim, E.canCalor(S)].join('|');
    if (box._k === key) return; box._k = key;
    var info = E.heteroInfo(HK.n, HK.q, HK.x);
    var h = '<h3>' + ic('ring') + ' Hückel bench</h3><p class="muted">Build one ring C<sub>n</sub>H<sub>n</sub> with a charge. It has n − charge π electrons. Flat rings with 4n + 2 are <b>aromatic</b> (each new one: +' + Math.round(C.huckel.foundBps * 100) +
      '% bps forever); flat rings with 4n are <b>antiaromatic</b> and their fumes cost ' + Math.round(C.huckel.antiCut * 100) + '% bps for ' + C.huckel.antiSec + 's.</p>' +
      '<div class="di-lab">Ring size</div><div class="seg seg-wrap">' + C.huckel.sizes.map(function (n) { return '<button type="button" data-hkn="' + n + '" class="' + (HK.n === n ? 'active' : '') + '">' + n + '</button>'; }).join('') + '</div>' +
      '<div class="di-lab">Charge</div><div class="seg">' + C.huckel.charges.map(function (q) { return '<button type="button" data-hkq="' + q + '" class="' + (HK.q === q ? 'active' : '') + '">' + (q > 0 ? '+' + q : q === 0 ? '0' : '−' + (-q)) + '</button>'; }).join('') + '</div>' +
      '<div class="di-lab">One ring atom is</div><div class="seg">' + C.heteroAtoms.map(function (x) { return '<button type="button" data-hkx="' + x + '" class="' + (HK.x === x ? 'active' : '') + '">' + (x === 'C' ? 'all C' : x) + '</button>'; }).join('') + '</div>' +
      '<p>' + esc(info.name) + (info.kind === 'none' && HK.x !== 'C' ? '' : ' · <b>' + info.pi + '</b> π electrons') + '</p>' +
      '<button type="button" class="btn btn-primary" data-hkgo="1"' + (wait ? ' disabled' : '') + '>' + (wait ? 'Bench cooling: ' + wait + 's' : 'Build it') + '</button>';
    if (hkLast) h += '<div class="preview ' + (hkLast.kind === 'aromatic' ? 'ok' : hkLast.kind === 'anti' ? 'bad' : '') + '"><b>' + esc(hkLast.name) + ':</b> ' + esc(hkLast.why) + '</div>';
    h += '<div class="muted">Aromatic rings found: <b>' + found + ' / ' + arom.length + '</b>' + (found ? ' (' + arom.filter(function (x) { return S.huckel[x.key]; }).map(function (x) { return esc(x.name); }).join(', ') + ')' : '') + '</div>';
    // [v5] calorimeter: benzene's resonance energy
    var K = C.calor;
    h += '<div class="calor"><b>Calorimeter</b><p class="muted">Adding H₂ to cyclohexene releases about ' + K.alkene + ' kJ/mol. Benzene has three double bonds, so you would expect 3 × ' + K.alkene + ' = ' + 3 * K.alkene + ' kJ/mol.</p>' +
      (S.calorim ? '<div class="preview ok">Measured: only <b>' + K.benzene + ' kJ/mol</b>. Benzene is ' + (3 * K.alkene - K.benzene) + ' kJ/mol more stable than three separate double bonds: that is its resonance energy. +' + Math.round(K.bps * 100) + '% bps forever.</div>'
        : E.canCalor(S) ? '<button type="button" class="btn btn-primary" data-calor="1">Measure benzene</button>' : '<div class="preview">Build benzene (6, charge 0) on this bench first, to show it is aromatic.</div>') + '</div>';
    box.innerHTML = h;
  }
  function renderDyes() {
    var box = $('dyeBox'), on = E.benchUnlocked(S);
    box.hidden = !on; if (!on) return;
    var dz = E.diazoOn(S), left = dz ? Math.ceil(S.diazo - S.time) : 0, anil = E.productBoost(S, 'aniline') > 0;
    var key = [dz, left, anil, S.reag.hno3, Object.keys(S.dyes).join()].join('|');
    if (box._k === key) return; box._k = key;
    var h = '<h3>' + ic('flask') + ' Azo dyes</h3><p class="muted">Turn aniline into a diazonium salt with NaNO₂ and HCl at 0 to 5 °C (1 HNO₃), then couple it with a partner before it warms up and falls apart. Each new dye gives +' + Math.round(C.dyeBps * 100) +
      '% bps forever and a scene colour; another batch gives +' + Math.round(C.dyeBuff * 100) + '% bps for ' + (C.dyeBuffSec / 60) + ' min.</p>';
    if (dz) h += '<div class="preview ok">Benzenediazonium chloride is ready: couple it in <b>' + left + 's</b>.</div><div class="dye-go">' + C.dyes.map(function (d) {
      return '<button type="button" class="btn" data-dye="' + d.id + '"><i class="sw" style="background:' + d.color + '"></i>+ ' + esc(d.partner) + '</button>'; }).join('') + '</div>';
    else h += '<button type="button" class="btn btn-primary" data-diazo="1"' + (E.canDiazo(S) ? '' : ' disabled') + '>Diazotise aniline (1 HNO₃)</button>' +
      (!anil ? '<div class="preview">Run the Reduction to aniline on the bench first.</div>' : !E.hasReagent(S, 'diazo') ? '<div class="preview">No HNO₃ yet: the nitric acid plant makes more.</div>' : '');
    h += '<div class="dye-list' + (C.dyes.every(function (d) { return S.dyes[d.id]; }) ? ' all-made' : '') + '">' + C.dyes.map(function (d) {
      return '<div class="dye' + (S.dyes[d.id] ? ' made' : '') + '"><i class="sw" style="background:' + d.color + '"></i><div><b>' + esc(d.name) + '</b> <span class="muted">' + esc(d.f) + '</span><div class="muted small">from ' + esc(d.partner) + (S.dyes[d.id] ? ' · made' : '') + '</div></div></div>'; }).join('') + '</div>';
    box.innerHTML = h;
  }
  /* ---------- [v6] sound settings ---------- */
  var sndOpen = {}, sndPick = '', sndMore = {}, sndRec = null;
  function sndSrcLabel(id) {
    var src = S.settings.snd.src[id], m = BZ.Sound && BZ.Sound.info(id);
    if (src === 'off') return 'Off';
    if (src === 'file' && m) return 'My file: <span id="sndfn-' + id + '" data-noi18n>' + esc(m.name) + '</span> · ' + (Math.round(Math.min(m.dur, C.sound.maxSec) * 10) / 10) + ' s';
    return 'Built-in';
  }
  function sndRange(key, v, label) { return '<input type="range" min="0" max="100" step="1" data-sv="' + key + '" value="' + Math.round(v * 100) + '" aria-label="' + esc(label) + '">'; }
  function renderSoundBox() {
    var box = $('soundBox'); if (!box || !S) return;
    var K = C.sound, sn = S.settings.snd, h = '', X = BZ.Sound;
    h += '<div class="snd-all"><span>All sound</span>' + sndRange('all', sn.all, 'All sound') + '</div>';
    K.groups.forEach(function (g) {
      var open = !!sndOpen[g.id];
      h += '<div class="snd-grp' + (open ? ' open' : '') + '"><div class="snd-gh"><button type="button" class="snd-tog" data-gtog="' + g.id + '" aria-expanded="' + open + '">' + esc(g.name) + '</button>' + sndRange('g:' + g.id, sn.g[g.id], g.name) + '</div>';
      if (open) {
        h += '<div class="snd-evs">';
        K.events.filter(function (e) { return e.group === g.id; }).forEach(function (e) {
          var src = sn.src[e.id], m = X && X.info(e.id), has = !!m, more = !!sndMore[e.id];
          h += '<div class="snd-ev' + (more ? ' more' : '') + '" data-ev="' + e.id + '"><div class="snd-name"><b>' + esc(e.name) + '</b><div class="snd-srcline"><small>' + sndSrcLabel(e.id) + '</small>' +
            (sn.p[e.id] ? '<small class="snd-tag">±' + Math.round(sn.p[e.id] * 100) + '%</small>' : '') + '</div></div>' +
            '<div class="snd-ctl"><button type="button" class="snd-btn" data-sndplay="' + e.id + '" aria-label="Play" title="Play">' + ic('play') + '</button>' +
            sndRange('v:' + e.id, sn.v[e.id], e.name) +
            '<select data-sndsrc="' + e.id + '" aria-label="' + esc(LF('Sound for {0}', L(e.name))) + '"><option value="built"' + (src === 'built' ? ' selected' : '') + '>Built-in</option>' +
            (has ? '<option value="file"' + (src === 'file' ? ' selected' : '') + '>My file</option>' : '') + '<option value="off"' + (src === 'off' ? ' selected' : '') + '>Off</option></select>' +
            '<button type="button" class="snd-btn" data-sndmore="' + e.id + '" aria-expanded="' + more + '" aria-label="More for this sound" title="More for this sound">⋯</button></div>';
          if (more) {
            h += '<div class="snd-more"><div class="snd-acts">' +
              '<button type="button" class="btn" data-sndfile="' + e.id + '">' + ic('folder') + ' Use my file</button>' +
              '<button type="button" class="btn" data-sndrec="' + e.id + '">' + (sndRec && sndRec.id === e.id ? 'Stop recording' : '● Record ' + K.recSec + ' s') + '</button>' +
              (has ? '<button type="button" class="btn btn-danger" data-sndclear="' + e.id + '">Remove my file</button>' : '') + '</div>' +
              '<label class="snd-sl"><span>Pitch spread</span>' + '<input type="range" min="0" max="' + Math.round(K.pitchMax * 100) + '" step="1" data-sv="p:' + e.id + '" value="' + Math.round(sn.p[e.id] * 100) + '" aria-label="' + esc(L('Pitch spread')) + '"><b>±' + Math.round(sn.p[e.id] * 100) + '%</b></label>';
            if (has && src === 'file') {
              var top = Math.min(m.dur, K.maxSec), t10 = Math.round(top * 10);
              h += '<canvas class="snd-wave" id="sndwave-' + e.id + '" width="600" height="80" aria-hidden="true"></canvas>' +
                '<label class="snd-sl"><span>Start</span><input type="range" min="0" max="' + t10 + '" step="1" data-sv="ts:' + e.id + '" value="' + Math.round(Math.min(sn.ts[e.id], top) * 10) + '" aria-label="' + esc(L('Start')) + '"><b>' + (Math.round(Math.min(sn.ts[e.id], top) * 10) / 10) + ' s</b></label>' +
                '<label class="snd-sl"><span>End</span><input type="range" min="0" max="' + t10 + '" step="1" data-sv="te:' + e.id + '" value="' + Math.round((sn.te[e.id] > 0 ? Math.min(sn.te[e.id], top) : top) * 10) + '" aria-label="' + esc(L('End')) + '"><b>' + (Math.round((sn.te[e.id] > 0 ? Math.min(sn.te[e.id], top) : top) * 10) / 10) + ' s</b></label>';
            }
            h += '</div>';
          }
          h += '</div>';
        });
        h += '</div>';
      }
      h += '</div>';
    });
    // [v6 batch 2] music: your own track on a loop
    var mu = X && X.musicInfo(), playing = X && X.musicPlaying();
    h += '<div class="snd-music"><div class="snd-name"><b>Music</b><div class="snd-srcline"><small>' + (mu ? '<span id="sndfn-music" data-noi18n>' + esc(mu.name) + '</span>' : 'Your own track, on a loop') + '</small></div></div>' +
      '<div class="snd-ctl">' + (mu ? '<button type="button" class="snd-btn" data-music="toggle" aria-label="' + esc(L(playing ? 'Stop the music' : 'Play the music')) + '" title="' + esc(L(playing ? 'Stop the music' : 'Play the music')) + '">' + (playing ? '■' : ic('play')) + '</button>' : '') +
      sndRange('music', sn.music, 'Music') +
      '<button type="button" class="snd-btn" data-music="file" aria-label="Use my file" title="Use my file">' + ic('folder') + '</button>' +
      (mu ? '<button type="button" class="snd-btn snd-xb" data-music="clear" aria-label="Remove my file" title="Remove my file">×</button>' : '') + '</div></div>';
    var u = X ? X.usage() : { files: 0, bytes: 0 };
    h += '<p class="hint snd-use">Your files: <b>' + u.files + '</b> · <b>' + (Math.round(u.bytes / 1048576 * 100) / 100) + ' MB</b> of ' + K.totalMB + ' MB · kept on this device only</p>' +
      '<p class="hint">mp3, ogg, wav or m4a, up to ' + K.maxFileMB + ' MB each (music up to ' + K.musicMB + ' MB). Only the first ' + K.maxSec + ' s of a sound plays. Your sound files are not part of Export save: use Export sounds to move them.</p>' +
      '<div class="setting-buttons"><button type="button" class="btn" id="sndExport">Export sounds</button><button type="button" class="btn" id="sndImport">Import sounds</button>' +
      '<button type="button" class="btn btn-danger" id="sndReset">Reset all sounds</button></div>' +
      '<input type="file" id="sndFile" accept=".mp3,.ogg,.wav,.m4a,audio/*" hidden><input type="file" id="sndPackFile" accept=".bzsound,.json,application/json" hidden>';
    box.innerHTML = h;
    drawWaves();
  }
  // a waveform for each open sound that uses your file, with the part that plays highlighted
  function drawWaves() {
    var box = $('soundBox'); if (!box || !BZ.Sound) return;
    box.querySelectorAll('canvas.snd-wave').forEach(function (cv) {
      var id = cv.id.slice(8), buf = BZ.Sound.buffer(id), g = cv.getContext && cv.getContext('2d'); if (!g) return;
      var W = cv.width, H = cv.height, sn = S.settings.snd, top = Math.min(BZ.Sound.info(id).dur, C.sound.maxSec);
      g.clearRect(0, 0, W, H);
      var w = BZ.Sound.window(top, sn.ts[id], sn.te[id]), x0 = w.start / top * W, x1 = (w.start + w.dur) / top * W;
      g.fillStyle = 'rgba(62,230,200,.12)'; g.fillRect(x0, 0, x1 - x0, H);
      if (!buf) { g.fillStyle = '#8b98b5'; g.font = '13px sans-serif'; g.fillText(L('Tap Play once to see the waveform'), 8, H / 2 + 4); return; }
      var d = buf.getChannelData(0), n = Math.min(d.length, Math.floor(top * buf.sampleRate)), step = Math.max(1, Math.floor(n / W));
      g.strokeStyle = '#3ee6c8'; g.beginPath();
      for (var x = 0; x < W; x++) { var lo = 1, hi = -1; for (var i = x * step; i < Math.min(n, (x + 1) * step); i++) { var v = d[i]; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi < lo) { lo = hi = 0; } g.moveTo(x + 0.5, H / 2 - hi * H / 2); g.lineTo(x + 0.5, H / 2 - lo * H / 2 + 1); }
      g.stroke();
    });
  }
  function setMuteBtn() {
    var b = $('muteBtn'); if (!b || !S) return;
    var on = !!S.settings.sound;
    var hh = '<span class="icn">' + ic(on ? 'sound' : 'mute') + '</span>'; if (b._h !== hh) { b.innerHTML = hh; b._h = hh; }
    b.setAttribute('aria-pressed', on ? 'false' : 'true');
    var lb = L(on ? 'Turn sound off' : 'Turn sound on'); b.setAttribute('aria-label', lb); b.title = lb;
    if ($('setSound')) $('setSound').checked = on;
  }
  function setSoundOn(on) {
    S.settings.sound = !!on; setMuteBtn();
    if (on && BZ.Sound) { BZ.Sound.unlock(); sfx('buy'); }
    if (BZ.Sound) BZ.Sound.musicSync();
    save();
  }
  var SND_ERR = {
    type: ['That file type can\'t be used', 'Use an mp3, ogg, wav or m4a file.'],
    size: ['That file is too big', 'Each sound file can be up to ' + C.sound.maxFileMB + ' MB.'],
    total: ['Not enough room for your sounds', 'All your sound files together can be up to ' + C.sound.totalMB + ' MB. Remove one first.'],
    decode: ['This browser can\'t play that file', 'Try an mp3 or wav file instead.'],
    store: ['The file could not be kept', 'This browser didn\'t let the game store it. Private windows often block this.'],
    audio: ['No sound here', 'This browser doesn\'t support web audio.'],
    musicSize: ['That file is too big', 'Music can be up to ' + C.sound.musicMB + ' MB.'],
    mic: ['No recording', 'The microphone could not be used. The browser may have asked for permission and been told no.']
  };
  function sndPreviewId(k) {
    if (k === 'all') return 'buy';
    if (k.indexOf('g:') === 0) return C.sound.events.filter(function (x) { return x.group === k.slice(2); })[0].id;
    return k.slice(k.indexOf(':') + 1);
  }
  function addSoundFile(id, f) {
    var X = BZ.Sound, p = id === 'music' ? X.setMusic(f) : X.setFile(id, f);
    return p.then(function (m) {
      if (id === 'music') { toast(L('Music added'), LF('{0} plays on a loop.', m.name), ''); save(); X.musicSync(); renderSoundBox(); return; }
      toast(L('Sound added'), LF('{0} now plays for {1}.', m.name, L(X.evDef(id).name)), '');
      save(); renderSoundBox(); sfx(id, { force: true });
    }, function (err) {
      var x = SND_ERR[err && err.message] || SND_ERR.decode; toast(L(x[0]), L(x[1]), 'danger');
    });
  }
  function soundEvents() {
    var box = $('soundBox'); if (!box) return;
    box.addEventListener('input', function (e) {
      var t = e.target, k = t.getAttribute && t.getAttribute('data-sv'); if (!k) return;
      var raw = +t.value || 0, v = Math.max(0, Math.min(1, raw / 100)), sn = S.settings.snd, id = k.slice(k.indexOf(':') + 1), lab = t.parentNode.querySelector('b');
      if (k === 'all') { sn.all = v; BZ.Sound.musicVolume(); }
      else if (k === 'music') { sn.music = v; BZ.Sound.musicVolume(); }
      else if (k.indexOf('g:') === 0) sn.g[id] = v;
      else if (k.indexOf('v:') === 0) sn.v[id] = v;
      else if (k.indexOf('p:') === 0) { sn.p[id] = Math.min(C.sound.pitchMax, raw / 100); if (lab) lab.textContent = '±' + Math.round(raw) + '%'; }
      else if (k.indexOf('ts:') === 0 || k.indexOf('te:') === 0) {
        var sec = raw / 10, top = +t.max / 10, ts = k[1] === 's';
        if (ts) sn.ts[id] = sec; else sn.te[id] = sec >= top ? 0 : sec;   // the end slider at the far right means "to the end"
        if (lab) lab.textContent = (Math.round(sec * 10) / 10) + ' s';
        drawWaves();
      }
    });
    box.addEventListener('change', function (e) {
      var t = e.target, k = t.getAttribute && t.getAttribute('data-sv');
      if (k) { // let go of a slider: hear how it sounds now
        if (k !== 'music') sfx(sndPreviewId(k), { force: true });
        save(); if (k.indexOf('p:') === 0) renderSoundBox(); return;
      }
      var ev = t.getAttribute && t.getAttribute('data-sndsrc');
      if (ev) { S.settings.snd.src[ev] = t.value; if (t.value !== 'off') sfx(ev, { force: true }); save(); renderSoundBox(); return; }
      if (t.id === 'sndFile') {
        var f = t.files && t.files[0], id2 = sndPick; t.value = '';
        if (f && id2) addSoundFile(id2, f);
        return;
      }
      if (t.id === 'sndPackFile') {
        var pf = t.files && t.files[0]; t.value = ''; if (!pf) return;
        var rd = new FileReader();
        rd.onload = function () {
          BZ.Sound.importPack(String(rd.result)).then(function (r) {
            save(); renderSoundBox(); BZ.Sound.musicSync();
            toast(L('Sounds imported'), r.skipped.length ? LF('{0} files added, {1} could not be used here.', r.files, r.skipped.length) : LF('{0} files added.', r.files), r.skipped.length ? 'danger' : '');
          }, function () { toast(L('That is not a sound pack'), L('Pick a file made with Export sounds.'), 'danger'); });
        };
        rd.readAsText(pf);
      }
    });
    box.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var X = BZ.Sound;
      if (t.dataset.gtog) { sndOpen[t.dataset.gtog] = !sndOpen[t.dataset.gtog]; renderSoundBox(); var nb = box.querySelector('[data-gtog="' + t.dataset.gtog + '"]'); if (nb) nb.focus(); return; }
      if (t.dataset.sndplay) { sfx(t.dataset.sndplay, { force: true, n: 6, chord: t.dataset.sndplay === 'fuse' ? X.chord(S.fusion.slots, S.fusion.aza) : null }); setTimeout(drawWaves, 300); return; }
      if (t.dataset.sndmore) { sndMore[t.dataset.sndmore] = !sndMore[t.dataset.sndmore]; renderSoundBox(); var mb = box.querySelector('[data-sndmore="' + t.dataset.sndmore + '"]'); if (mb) mb.focus(); return; }
      if (t.dataset.sndfile) { sndPick = t.dataset.sndfile; $('sndFile').click(); return; }
      if (t.dataset.sndclear) { X.clearFile(t.dataset.sndclear).then(function () { save(); renderSoundBox(); }); return; }
      if (t.dataset.sndrec) {
        var rid = t.dataset.sndrec;
        if (sndRec) { sndRec.ctl.stop(); return; }
        sndRec = { id: rid, ctl: X.record() }; renderSoundBox();
        sndRec.ctl.done.then(function (f) { sndRec = null; return addSoundFile(rid, f); }, function () { sndRec = null; renderSoundBox(); toast(L(SND_ERR.mic[0]), L(SND_ERR.mic[1]), 'danger'); });
        return;
      }
      if (t.dataset.music === 'toggle') { S.settings.snd.musicOn = !X.musicPlaying(); if (S.settings.snd.musicOn && !S.settings.sound) setSoundOn(true); X.musicSync(); save(); setTimeout(renderSoundBox, 150); return; }
      if (t.dataset.music === 'file') { sndPick = 'music'; $('sndFile').click(); return; }
      if (t.dataset.music === 'clear') { X.clearMusic().then(function () { save(); renderSoundBox(); }); return; }
      if (t.id === 'sndExport') {
        X.exportPack().then(function (txt) {
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'benzene-clicker-sounds.bzsound';
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
          toast(L('Sounds exported'), L('Open the file with Import sounds on your other device.'), '');
        }, function () { toast(L(SND_ERR.store[0]), L(SND_ERR.store[1]), 'danger'); });
        return;
      }
      if (t.id === 'sndImport') { $('sndPackFile').click(); return; }
      if (t.id === 'sndReset') {
        modal('Reset all sounds?', '<p>Every event goes back to its built-in sound and volume, and your sound files and music are removed from this device.</p>',
          [{ label: 'Cancel' }, { label: 'Reset', cls: 'btn-danger', fn: function () { X.resetAll().then(function () { save(); renderSoundBox(); toast(L('Sounds reset'), null, ''); }); } }]);
      }
    });
    $('muteBtn').addEventListener('click', function () { setSoundOn(!S.settings.sound); });
    if (BZ.Sound) BZ.Sound.loaded().then(function () { renderSoundBox(); });
  }

  /* ---------- [v6] share card: a picture of your molecule and progress ---------- */
  function shareCanvas() {
    var W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext && cv.getContext('2d'); if (!g) return null;
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b1020'); bg.addColorStop(1, '#132045'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // the molecule, drawn as its hexagons, centred in the left half
    var Art = BZ.Art, slots = S.fusion.slots.length ? S.fusion.slots : [0], R0 = 30;
    var pts = []; slots.forEach(function (sl) { Art.hexVerts(Art.slotHex(sl), R0).forEach(function (p) { pts.push(p); }); });
    var minx = Math.min.apply(null, pts.map(function (p) { return p[0]; })), maxx = Math.max.apply(null, pts.map(function (p) { return p[0]; }));
    var miny = Math.min.apply(null, pts.map(function (p) { return p[1]; })), maxy = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    var k = Math.min(440 / (maxx - minx), 440 / (maxy - miny), 4), cx = 300 - (minx + maxx) / 2 * k, cy = 315 - (miny + maxy) / 2 * k;
    g.lineJoin = 'round';
    slots.forEach(function (sl) {
      var v = Art.hexVerts(Art.slotHex(sl), R0), c = Art.center(Art.slotHex(sl), R0);
      g.beginPath(); v.forEach(function (p, i) { var x = cx + p[0] * k, y = cy + p[1] * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
      g.fillStyle = 'rgba(62,230,200,.08)'; g.fill(); g.strokeStyle = '#e7edf8'; g.lineWidth = Math.max(2, 3 * k / 4); g.stroke();
      g.beginPath(); g.arc(cx + c[0] * k, cy + c[1] * k, R0 * k * 0.55, 0, Math.PI * 2); g.strokeStyle = 'rgba(62,230,200,.7)'; g.lineWidth = Math.max(1.5, 2 * k / 4); g.stroke();
    });
    var m = E.curMol(S), tr = function (x) { return BZ.I18N.t(x); };
    g.fillStyle = '#3ee6c8'; g.font = '700 30px Outfit, sans-serif'; g.fillText(tr('Benzene Clicker'), 640, 110);
    g.fillStyle = '#e7edf8'; g.font = '700 54px Outfit, sans-serif'; g.fillText(m.name, 640, 180);
    g.fillStyle = '#8b98b5'; g.font = '500 30px Inter, sans-serif'; g.fillText('C' + m.C + 'H' + m.H, 640, 225);
    var rows = [[tr('Prestiges'), fmt(S.prestigeTotal)], [tr('Ascends'), fmt(S.ascends)], [tr('Graphene tile'), fmt(S.tiles || 0)], [tr('Benzene per second'), fmt(D.bps, { small: 1 })], [tr('Play time'), BZ.fmtTime(Math.floor(S.time))]];
    rows.forEach(function (r, i) {
      var y = 300 + i * 56;
      g.fillStyle = '#8b98b5'; g.font = '400 26px Inter, sans-serif'; g.fillText(r[0], 640, y);
      g.fillStyle = '#e7edf8'; g.font = '700 30px Inter, sans-serif'; g.textAlign = 'right'; g.fillText(r[1], 1140, y); g.textAlign = 'left';
    });
    g.fillStyle = '#5b6a8a'; g.font = '400 20px Inter, sans-serif'; g.fillText('magicalcarrot.github.io/Benzene-Clicker', 640, 590);
    return cv;
  }
  function saveShareCard() {
    var cv = shareCanvas(); if (!cv) { toast(L('No picture here'), L('This browser cannot draw the picture.'), 'danger'); return; }
    var done = function (url) { var a = document.createElement('a'); a.href = url; a.download = 'benzene-clicker.png'; document.body.appendChild(a); a.click(); setTimeout(function () { if (url.indexOf('blob:') === 0) URL.revokeObjectURL(url); a.remove(); }, 1000); toast(L('Picture saved'), L('benzene-clicker.png is in your downloads.'), ''); };
    if (cv.toBlob) cv.toBlob(function (b) { done(b ? URL.createObjectURL(b) : cv.toDataURL('image/png')); }, 'image/png'); else done(cv.toDataURL('image/png'));
  }

  function buildDyeSetting() {
    var sel2 = $('setDye'); if (!sel2) return;
    var made = C.dyes.filter(function (d) { return S.dyes[d.id]; });
    sel2.innerHTML = '<option value="">Theme colour</option>' + made.map(function (d) { return '<option value="' + d.id + '">' + esc(d.name) + ' (' + esc(d.colour) + ')</option>'; }).join('');
    sel2.value = S.settings.dye && S.dyes[S.settings.dye] ? S.settings.dye : '';
    $('setDyeRow').hidden = !made.length;
  }
  function applyDye() {
    var d = S.settings.dye && S.dyes[S.settings.dye] ? E.dyeDef(S.settings.dye) : null, sl = $('storeList');
    if (d) { sl.style.setProperty('--sc-accent', d.color); sl.style.setProperty('--sc-glow', d.color + '33'); }
    else { sl.style.removeProperty('--sc-accent'); sl.style.removeProperty('--sc-glow'); }
  }
  function renderSynth() {
    var box = $('synthBox'), on = E.synthUnlocked(S);
    box.hidden = !on; if (!on) return;
    var now = Date.now(), run = S.synth.id ? E.synthDef(S.synth.id) : null;
    var key = [S.synth.id, run ? Math.ceil((S.synth.end - now) / 60000) : 0, Object.keys(S.synthDone).join(), S.benzene > 0].join('|');
    if (box._k === key) return; box._k = key;
    var h = '<h3>' + ic('lab') + ' Long syntheses</h3><p class="muted">Real-time projects that keep running while the game is closed. One at a time; each costs ' + Math.round(C.synthCostShare * 100) + '% of your benzene to start and gives a permanent reward.</p><div class="synth-list">';
    C.synth.forEach(function (sd) {
      var done = S.synthDone[sd.id], running = run && run.id === sd.id;
      h += '<div class="synth' + (done ? ' done' : running ? ' run' : '') + '"><div><b>' + esc(sd.name) + '</b> <span class="muted">· ' + sd.hours + ' h</span><div class="muted small">' + esc(sd.from) + '</div><div class="synth-rw">' + esc(sd.reward) + '</div>' +
        (running ? '<div class="bar"><i style="width:' + Math.min(100, (now - S.synth.start) / (S.synth.end - S.synth.start) * 100).toFixed(0) + '%"></i></div>' : '') + '</div>' +
        (done ? '<span class="synth-tag">' + ic('check') + ' done</span>' : running ? '<span class="synth-tag">' + BZ.fmtTime(Math.ceil((S.synth.end - now) / 1000)) + ' left</span>'
          : '<button type="button" class="btn" data-synth="' + sd.id + '"' + (run ? ' disabled' : '') + '>Start</button>') + '</div>';
    });
    box.innerHTML = h + '</div>';
  }
  /* ---- [v4] NMR puzzles ---- */
  // [v5.5] spectrum hints: draw each isomer with its ring H coloured by symmetry class; same colour = same line
  var nmrHint = false, nmrReview = null, NMR_COL = ['#3ee6c8', '#ffcc4d', '#ff7a9a'], NMR_GCOL = ['#9fb7ff', '#c79bff', '#7bd88f'];
  function isoSvg(iso, fam) {
    var k = E.nmrClasses(iso.name), cx = 50, cy = 50, r = 20, out = ['<svg viewBox="0 0 100 100" class="iso-svg" aria-hidden="true">'];
    var pt = function (p, rr) { var a = -Math.PI / 2 + (p - 1) * Math.PI / 3; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
    var ring = [1, 2, 3, 4, 5, 6].map(function (p) { return pt(p, r).map(function (v) { return v.toFixed(1); }).join(','); }).join(' ');
    out.push('<polygon points="' + ring + '" class="iso-ring"/><circle cx="50" cy="50" r="10" class="iso-ring"/>');
    k.ringH.forEach(function (o, ci) { o.forEach(function (p) { var a = pt(p, r), b = pt(p, r + 11); out.push('<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" class="iso-bond"/><circle cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="5" fill="' + NMR_COL[ci % 3] + '"/>'); }); });
    k.groups.forEach(function (o, gi) { o.forEach(function (p) { var a = pt(p, r), b = pt(p, r + 13); out.push('<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" class="iso-bond"/><text x="' + b[0].toFixed(1) + '" y="' + (b[1] + 3).toFixed(1) + '" class="iso-grp" fill="' + (fam.group === 'CH₃' ? NMR_GCOL[gi % 3] : 'currentColor') + '">' + (fam.group === 'CH₃' ? 'Me' : 'Cl') + '</text>'); }); });
    return out.join('') + '</svg>';
  }
  function isoCaption(iso, fam) {
    var k = E.nmrClasses(iso.name), n = k.ringH.length + (fam.group === 'CH₃' ? k.groups.length : 0);
    var a = LF(k.ringH.length === 1 ? '<b class="hl">{0}</b> ring-H colour' : '<b class="hl">{0}</b> ring-H colours', k.ringH.length),
      b = fam.group === 'CH₃' ? ' + ' + LF('<b class="hl">{0}</b> methyl', k.groups.length) : '';
    return '<small class="iso-cap">' + a + b + ' = ' + LF(n === 1 ? '<b class="hl">{0}</b> line' : '<b class="hl">{0}</b> lines', n) + '</small>';
  }
  function nmrSvg(iso, fam, colour) {
    var W = 300, Hh = 96, base = 76, sig = [];
    iso.ar.forEach(function (n, i) { sig.push({ x: 40 + i * 26, n: n, c: colour ? NMR_COL[i % 3] : '' }); });
    iso.me.forEach(function (n, i) { sig.push({ x: 220 + i * 22, n: n, c: colour ? NMR_GCOL[i % 3] : '' }); });
    var mx = Math.max.apply(null, sig.map(function (q) { return q.n; }));
    var out = ['<svg viewBox="0 0 ' + W + ' ' + Hh + '" class="nmr-svg" role="img" aria-label="' + esc(L('Simplified spectrum')) + '"><line x1="8" y1="' + base + '" x2="292" y2="' + base + '" class="nmr-ax"/>'];
    sig.forEach(function (q) { var h = 12 + 50 * q.n / mx; out.push('<line x1="' + q.x + '" y1="' + base + '" x2="' + q.x + '" y2="' + (base - h) + '" class="nmr-pk"' + (q.c ? ' style="stroke:' + q.c + '"' : '') + '/><text x="' + q.x + '" y="' + (base - h - 4) + '" class="nmr-t">' + q.n + 'H</text>'); });
    out.push('<text x="80" y="92" class="nmr-t">' + esc(L('ring H (left side)')) + '</text>');
    if (iso.me.length) out.push('<text x="235" y="92" class="nmr-t">' + (fam.group === 'CH₃' ? 'CH₃ H' : '') + '</text>');
    return out.join('') + '</svg>';
  }
  function renderNmr() {
    var box = $('nmrBox'), on = E.nmrUnlocked(S);
    box.hidden = !on; if (!on) return;
    var wait = Math.max(0, Math.ceil(S.nmrNext - S.time));
    var key = [S.nmr.fam, S.nmr.ans, wait > 0, Math.ceil(wait / 10), S.nmrSolved, nmrHint, !!nmrReview && !S.nmr.fam, BZ.I18N.lang()].join('|');
    if (box._k === key) return; box._k = key;
    var h = '<h3>' + ic('stats') + ' ' + L('Spectrum puzzle') + '</h3><p class="muted">' + LF('A simplified ¹H NMR spectrum: one line for each kind of hydrogen, labelled with how many H it stands for. Hydrogens that symmetry swaps give the same line. Name the isomer for a ring shard. Solved: <b>{0}</b>.', S.nmrSolved) + '</p>';
    if (nmrReview && !S.nmr.fam) { // [v5.5] answer review: which hydrogens make which line
      var rf = E.nmrFamily(nmrReview.fam), ri = rf.isomers[nmrReview.ans];
      h += '<div class="nmr-review"><p>' + (nmrReview.right ? '<b class="hl-ok">' + L('Right.') + '</b> ' : '<b class="hl-bad">' + L('Not quite.') + '</b> ') + LF('It was <b>{0}</b>. Each colour is one kind of hydrogen, and each kind gives one line, as tall as the number of H in it.', esc(ri.name)) + '</p>' +
        '<div class="nmr-pair">' + isoSvg(ri, rf) + nmrSvg(ri, rf, true) + '</div>' + isoCaption(ri, rf) +
        (wait ? '<p class="muted">' + LF('Next sample in {0}.', BZ.fmtTime(wait)) + '</p>' : '') + '<button type="button" class="btn" data-nmr="close">' + L('OK') + '</button></div>';
    } else if (wait) h += '<div class="preview">' + LF('The machine is cooling down: next sample in {0}.', BZ.fmtTime(wait)) + '</div>';
    else if (!S.nmr.fam) h += '<button type="button" class="btn btn-primary" data-nmr="new">' + L('Run a sample') + '</button>';
    else {
      var f = E.nmrFamily(S.nmr.fam), iso = f.isomers[S.nmr.ans];
      h += '<p>' + LF('This sample is {0}. Which one?', esc(f.name)) + '</p>' + nmrSvg(iso, f) + '<div class="nmr-opts">' +
        f.isomers.map(function (x, i) { return '<button type="button" class="btn nmr-opt" data-nmr="' + i + '">' + (nmrHint ? isoSvg(x, f) : '') + '<span>' + esc(x.name) + '</span>' + (nmrHint ? isoCaption(x, f) : '') + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="btn btn-ghost nmr-hint" data-nmr="hint">' + L(nmrHint ? 'Hide the hint' : 'Hint: how to read it') + '</button>' +
        (nmrHint ? '<p class="muted">' + L('Count the lines in the spectrum. In each drawing, hydrogens with the same colour sit in the same kind of spot (a turn or flip of the ring swaps them), so they give one line together. Pick the drawing with the same number of colours as lines, and check the heights.') + '</p>' : '');
    }
    box.innerHTML = h;
  }
  /* ---- [v4] heated reactions: hold to heat, keep the needle in the green window ---- */
  function heatGame(id) {
    var rx = E.rxDef(id), win = E.heatWindow(S), dur = C.heat.sec;
    modal('Heat the ' + rx.name.toLowerCase(), '<p>For ' + (dur === 6 ? 'six' : dur) + ' seconds, keep the needle in the marked zone as much as you can. Hold the button to heat, let go to cool. The share of time in the zone sets your yield. Or just run it for a random yield.</p>' +
      '<div class="heat-wrap"><div class="heat-target" style="left:' + (win[0] * 100) + '%;width:' + ((win[1] - win[0]) * 100) + '%">Target</div>' +
      '<div class="heat"><div class="heat-band" style="left:' + (win[0] * 100) + '%;width:' + ((win[1] - win[0]) * 100) + '%"></div><div class="heat-needle" id="heatNeedle"></div></div></div>' +
      '<div class="heat-info" id="heatInfo">Press and hold to start</div><button type="button" class="btn btn-primary heat-btn" id="heatBtn">Hold to heat</button>',
      [{ label: 'Cancel' }, { label: 'Just run it', fn: function () { if (E.startReaction(S, id)) { sfx('reaction'); afterPurchase(); } } }]);
    var T = 0.2, v = 0, inWin = 0, total = 0, hold = false, started = false, last = 0, done = false, btn = $('heatBtn');
    var down = function (e) { if (e) e.preventDefault(); hold = true; if (!started) { started = true; last = performance.now(); requestAnimationFrame(step); } };
    var up = function () { hold = false; };
    btn.addEventListener('pointerdown', down); btn.addEventListener('pointerup', up); btn.addEventListener('pointerleave', up); btn.addEventListener('pointercancel', up);
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e); });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') up(); });
    function step(now) {
      if (done || $('modal').hidden || !$('heatNeedle')) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now; total += dt;
      v += (hold ? 1.2 : -1.0) * dt; v = Math.max(-0.5, Math.min(0.5, v)); T = Math.max(0, Math.min(1, T + v * dt));
      if (T <= 0 || T >= 1) v = 0;
      if (T >= win[0] && T <= win[1]) inWin += dt;
      $('heatNeedle').style.left = (T * 100) + '%';
      setText($('heatInfo'), 'In the zone ' + Math.round(inWin / Math.max(total, 1e-9) * 100) + '% · ' + Math.max(0, Math.ceil(dur - total)) + 's left');
      if (total >= dur) {
        done = true;
        var frac = inWin / dur, y = E.heatYield(S, frac);
        closeModal();
        if (E.startReaction(S, id, null, frac)) { toast(LF('{0} heated', L(rx.name)), LF('{0}% of the time in the zone: yield {1}%.', Math.round(frac * 100), Math.round(y * 100)), frac > 0.7 ? 'gold' : ''); sfx('reaction'); afterPurchase(); }
        return;
      }
      requestAnimationFrame(step);
    }
  }
  function b2Lab(e) {
    var t = e.target.closest('[data-dibase],[data-dirx],[data-dipos],[data-digo],[data-hkn],[data-hkq],[data-hkx],[data-hkgo],[data-calor],[data-diazo],[data-dye],[data-synth],[data-nmr]');
    if (!t) return;
    var ds = t.dataset;
    if (ds.dibase) DI.base = ds.dibase; else if (ds.dirx) DI.rx = ds.dirx; else if (ds.dipos) DI.pos = ds.dipos;
    else if (ds.digo) {
      var r = E.disub(S, DI.base, DI.rx, DI.pos);
      if (r) { toast(LF(r.major ? 'Main product: {0}' : 'Side product: {0}', L(r.name)), LF(r.major ? 'Right position! Yield {0}%: +{1}% bps.' : 'The group points elsewhere, so little forms. Yield {0}%: +{1}% bps.', Math.round(r.y * 100), Math.round(r.v * 100)), r.major ? 'gold' : ''); sfx(r.major ? 'right' : 'reaction'); afterPurchase(); }
    } else if (ds.hkn) HK.n = +ds.hkn; else if (ds.hkq) HK.q = +ds.hkq; else if (ds.hkx) HK.x = ds.hkx;
    else if (ds.calor) {
      if (E.measureCalor(S)) { toast('Resonance energy: ' + (3 * C.calor.alkene - C.calor.benzene) + ' kJ/mol', 'Benzene is that much more stable than three double bonds. +' + Math.round(C.calor.bps * 100) + '% bps forever.', 'gold'); sfx('right'); afterPurchase(); }
    } else if (ds.diazo) {
      if (E.diazotise(S)) { toast('Benzenediazonium chloride', 'Keep it cold: couple it within ' + C.diazoSec + 's or it falls apart.', ''); sfx('reaction'); afterPurchase(); }
    } else if (ds.dye) {
      var dr2 = E.couple(S, ds.dye);
      if (dr2) { toast(LF(dr2.first ? 'New dye: {0}' : 'Another batch: {0}', L(dr2.dye.name)), dr2.first ? LF('{0} ({1}). +{2}% bps forever, and a new scene colour in Settings.', L(dr2.dye.colour), dr2.dye.f, Math.round(C.dyeBps * 100)) : LF('+{0}% bps for {1} min.', Math.round(C.dyeBuff * 100), C.dyeBuffSec / 60), 'gold'); sfx(dr2.first ? 'dye' : 'reaction'); afterPurchase(); buildDyeSetting(); }
    } else if (ds.hkgo) {
      var h = E.tryRing(S, HK.n, HK.q, HK.x);
      if (h && !h.wait) { hkLast = h; if (h.kind === 'aromatic' && h.isNew) { toast(LF('Aromatic: {0}', L(h.name)), '+' + Math.round(C.huckel.foundBps * 100) + '% bps forever.', 'gold'); sfx('right'); } else if (h.kind === 'anti') { toast('Antiaromatic!', LF('{0} falls apart. −{1}% bps for {2} s.', L(h.name), Math.round(C.huckel.antiCut * 100), C.huckel.antiSec), 'danger'); sfx('wrong'); } afterPurchase(); }
    } else if (ds.nmr) {
      if (ds.nmr === 'new') { E.nmrNew(S); nmrReview = null; }
      else if (ds.nmr === 'hint') nmrHint = !nmrHint;
      else if (ds.nmr === 'close') nmrReview = null;
      else {
        var res = E.nmrAnswer(S, +ds.nmr); if (res) nmrReview = res;
        if (res) { if (res.right) { toast(LF('Right: {0}', L(res.answer)), res.ring ? L('Three shards: +1 ring!') : res.shards > 1 ? LF('+{0} ring shards.', res.shards) : L('+1 ring shard.'), 'gold'); sfx('right'); } else { sfx('wrong'); toast('Not quite', LF('It was {0}. Count the lines: each one is a set of H that symmetry swaps.', L(res.answer)), ''); } afterPurchase(); }
      }
      $('nmrBox')._k = '';
    } else if (ds.synth) {
      if (E.startSynth(S, ds.synth, Date.now())) { toast(LF('Synthesis started: {0}', L(E.synthDef(ds.synth).name)), LF('Ready in {0} h, even if you close the game.', E.synthDef(ds.synth).hours), ''); afterPurchase(); save(); }
    }
    $('disubBox')._k = $('huckelBox')._k = $('dyeBox')._k = ''; renderLab();
  }
  function renderLab() { renderBoard(); renderFusionSide(); renderRoute(); renderLattice(); renderBench(); renderDisub(); renderHuckel(); renderDyes(); renderSynth(); renderNmr(); renderLabSubs(); setText($('rings2'), fmt(S.rings)); }
  function labAction(e) {
    var t = e.target.closest('[data-aza],[data-slot],[data-act],[data-node],[data-rx],[data-plant]');
    if (!t) return;
    if (t.dataset.slot != null) {
      var x = +t.dataset.slot;
      if (S.fusion.slots.indexOf(x) >= 0 || E.inPaper(S, 'p5')) return;
      var i = sel.indexOf(x);
      if (i >= 0) sel.splice(i, 1);
      else if (canAdd(x) || sel.length) { sel.push(x); if (sel.length > 2) sel.shift(); }
      renderLab();
    } else if (t.dataset.act === 'azaMode') { azaMode = !azaMode; renderLab();
    } else if (t.dataset.aza) {
      var az = t.dataset.aza.split(',').map(Number), r = E.toggleAza(S, az[0], az[1]);
      if (r.ok && !r.removed) { toast(LF('N in the ring: {0}', L(r.info.name)), L(r.first ? 'New for your gallery! Used 1 NH₃.' : 'Used 1 NH₃.'), r.first ? 'gold' : ''); sfx('upgrade'); }
      else if (!r.ok) { sfx('poor'); toast(r.why === 'nh3' ? 'No NH₃ left' : r.why === 'max' ? 'Two N at most' : 'Not there', r.why === 'nh3' ? 'The ammonia plant makes more over time (Bench tab).' : r.why === 'max' ? 'Take one off first.' : 'Only a CH can become N.', ''); }
      afterPurchase(); renderLab();
    } else if (t.dataset.plant) {
      if (t.dataset.plantMax ? E.buyPlantMax(S, t.dataset.plant) : E.buyPlant(S, t.dataset.plant)) { sfx('upgrade'); toast(LF('{0} level {1}', L(E.plantDef(t.dataset.plant).name), S.plants[t.dataset.plant]), LF('Makes {0} faster and stores more.', E.plantDef(t.dataset.plant).unit), ''); afterPurchase(); }
    } else if (t.dataset.act === 'fuse') {
      var m = E.fuse(S, sel);
      if (m) {
        sel = []; sfx('fuse', { chord: BZ.Sound && BZ.Sound.chord(S.fusion.slots, S.fusion.aza) });
        toast(LF('Fused: {0}', L(m.name)), L(m.perk || ''), 'gold');
        afterPurchase();
      }
    } else if (t.dataset.act === 'clearRoute') {
      modal('Forget the saved route?', '<p>Auto-fuse will follow the standard route to coronene, and your next ascend records the route you fused in that ascension.</p>',
        [{ label: 'Keep it' }, { label: 'Forget it', cls: 'btn-primary', fn: function () { E.clearRoute(S); render(true); save(); } }]);
    } else if (t.dataset.node) {
      if (E.buyNode(S, t.dataset.node)) { sfx('upgrade'); toast(LF('Lattice: {0}', L(E.nodeDef(t.dataset.node).name)), L(E.nodeDef(t.dataset.node).desc), 'gold'); afterPurchase(); }
    } else if (t.dataset.rx) {
      if (E.canReact(S, t.dataset.rx)) heatGame(t.dataset.rx); // [v4] heat it yourself, or just run it
    }
  }

  /* ---- Exams and automation ---- */
  var ROBOTS = [
    ['items', 'Upgrade robot', 'Buys building upgrades for you, cheapest first. (The Heated Cursor buys the buildings.)', 'Get any grade on Paper 2.'],
    ['daniel', 'Daniel auto-buy', 'The Heated Cursor also buys Daniel upgrades.', 'Lattice node: Heated lattice, plus the Heated Cursor.'],
    ['fuse', 'Auto-fuse', 'Fuses rings along your last route.', 'Lattice node: Auto-fuse.'],
    ['golden', 'Auto-golden', 'Grabs golden benzene after 1 second.', 'Get any grade on Paper 6.'],
    ['destroy', 'Auto-destroy', 'Smashes rebelling machines at once.', 'Get any grade on Paper 4.'],
    ['prestige', 'Auto-prestige', 'Prestiges the moment you can.', 'Get any grade on Paper 7.']
  ];
  function renderExams() {
    var key = JSON.stringify(S.papers) + S.paper.id + S.panda.heated + Object.keys(S.lattice).join(',');
    var list = $('paperList');
    if (list._k !== key) {
      list._k = key;
      list.innerHTML = C.papers.map(function (p) {
        var g = S.papers[p.id] || 0, act = S.paper.id === p.id;
        var share = E.rewardShare(S, p.id);
        return '<div class="row paper' + (act ? ' active' : '') + '"><div class="grade' + (g ? '' : ' none') + '">' + (g ? E.gradeName(g) : ic('exam')) + '</div>' +
          '<div class="row-main"><div class="row-title"><span>Paper ' + p.id.slice(1) + ': ' + esc(p.name) + '</span></div>' +
          '<div class="rule">' + esc(p.rule) + '</div><div class="reward">Reward: ' + esc(p.reward) + (g ? (share >= 1 ? ' (full)' : ' (half, get a 4 or better for full)') : '') +
          ' · 5** under ' + BZ.fmtTime(p.T) + '</div></div>' +
          (act ? '<button class="row-buy" type="button" data-quit="1">Give up<small>get run back</small></button>'
            : '<button class="row-buy" type="button" data-paper="' + p.id + '"' + (S.paper.id ? ' disabled' : '') + '>Sit it<small>' + (g ? 'retry' : 'start') + '</small></button>') + '</div>';
      }).join('');
      $('autoBox').innerHTML = '<h3>' + ic('robot') + 'Automation</h3><p>Each robot that is switched on adds 1 to machine load, and so does the Heated Cursor. Takeovers come sooner as the load grows.</p><div class="robots">' +
        ROBOTS.map(function (r) {
          var un = E.autoUnlocked(S, r[0]);
          return '<label class="robot' + (un ? '' : ' locked') + '"><span>' + esc(r[1]) + '<small>' + esc(un ? r[2] : 'Locked. ' + r[3]) + '</small></span>' +
            '<input type="checkbox" data-auto="' + r[0] + '"' + (un ? '' : ' disabled') + '></label>';
        }).join('') + '</div><div class="load" id="loadLine"></div>';
    }
    document.querySelectorAll('#autoBox input[data-auto]').forEach(function (cb) {
      var want = E.autoUnlocked(S, cb.dataset.auto) && !!S.auto[cb.dataset.auto];
      if (cb.checked !== want) cb.checked = want;
    });
    setHTML($('loadLine'), 'Machine load <b>' + E.machineLoad(S) + '</b>: after a takeover, the next can come ' + BZ.fmtTime(Math.round(E.takeoverCooldown(S))) + ' later (600 / (1 + 0.5 × load) seconds).');
  }
  function examAction(e) {
    var t = e.target.closest('[data-paper],[data-quit]');
    if (!t) return;
    if (t.dataset.quit) return confirmAbandon();
    var def = E.paperDef(t.dataset.paper);
    modal('Sit Paper ' + def.id.slice(1) + '?', '<p><b>' + esc(def.name) + ':</b> ' + esc(def.rule) + '</p><p>Your current run (benzene, items, buffs and reaction-bench boosts) is put aside and a fresh run starts. Reach <b>' +
      fmt(E.prestigeReq(S) * (def.id === 'p8' ? C.p8Target : 1)) + '</b> benzene to finish. Prestige and ascend are off until then. You get your old run back afterwards, or if you give up, with its bench timers paused. Reactions made during the paper stay in the paper.' +
      (def.id === 'p1' ? ' Since you cannot click, you start with enough benzene for one Cursor.' : '') + '</p>' +
      '<p class="muted">5** under ' + BZ.fmtTime(def.T) + ', 5* under ' + BZ.fmtTime(def.T * 1.5) + ', 4 under ' + BZ.fmtTime(def.T * 3) + '.</p>',
      [{ label: 'Not now' }, { label: 'Start', cls: 'btn-primary', fn: function () { if (E.startPaper(S, def.id)) { clearGoldens(); afterPurchase(); switchTab('store'); } } }]);
  }
  function paperResult(r) {
    var full = r.grade >= 4;
    modal('Paper ' + r.id.slice(1) + ' finished', '<p>Grade <b style="font-size:22px">' + E.gradeName(r.grade) + '</b> in ' + BZ.fmtTime(Math.round(r.time)) + '.</p>' +
      '<p>Reward: ' + esc(r.def.reward) + (full ? '.' : ', at half strength. Get a 4 or better for the full reward.') + '</p><p class="muted">Your old run is back.</p>',
      [{ label: 'Nice', cls: 'btn-primary' }]);
    sfx('ach');
  }

  /* ---- Notebook ---- */
  var newPages = {};
  // [v4] chapter XII asks for a choice
  function renderChoice() {
    var box = $('choiceBox'), show = !!S.story.c12p1 && !S.choice;
    box.hidden = !show; if (!show) return;
    setHTML(box, '<b>The machines are waiting for your answer.</b><p class="muted">Help them build a sheet that never ends, or shut them down? This picks the last page of chapter XII. It changes nothing else.</p>' +
      '<div class="choice-btns"><button type="button" class="btn btn-primary" data-choice="help">Help them</button><button type="button" class="btn" data-choice="shut">Shut them down</button></div>');
  }
  function renderNotes() {
    renderChoice();
    var got = 0, total = 0;
    BZ.STORY.forEach(function (ch) { ch.pages.forEach(function (p) { total++; if (S.story[p.id]) got++; }); });
    var key = got + '|' + Object.keys(newPages).join(',');
    var box = $('notebook');
    setText($('notesCount'), got + ' / ' + total + ' pages');
    if (box._k === key) return;
    box._k = key;
    var hidden = 0, html = '';
    BZ.STORY.forEach(function (ch) {
      var pages = ch.pages.filter(function (p) { return S.story[p.id]; });
      if (!pages.length) { hidden++; return; }
      var done = pages.length === ch.pages.length;
      html += '<div class="chapter' + (done ? ' done' : '') + '"><h3>' + esc(ch.title) + '<small>' + (done ? (ch.bonus ? 'complete · +1% bps' : 'complete') : pages.length + ' / ' + ch.pages.length) + '</small></h3>' +
        pages.map(function (p) { return '<div class="page' + (newPages[p.id] ? ' new' : '') + '"><h4>' + esc(p.title) + '</h4><p>' + esc(p.text) + '</p></div>'; }).join('') +
        (done ? '' : '<div class="page locked">' + (ch.pages.length - pages.length) + ' more page' + (ch.pages.length - pages.length === 1 ? '' : 's') + ' to find in this chapter.</div>') + '</div>';
    });
    if (hidden) html += '<div class="page locked">' + hidden + ' chapter' + (hidden === 1 ? '' : 's') + ' not started yet.</div>';
    box.innerHTML = html;
    setText($('notesHint'), 'New pages appear as you play. Finishing chapters I to VI gives +1% bps each (' + D.chapters + ' / 6 done).');
  }

  /* ---- Stats dashboard ---- */
  var lastDash = 0;
  function renderDash() {
    var now = performance.now();
    if (now - lastDash < 1000) return;
    lastDash = now;
    var pages = Object.keys(S.story).length;
    var k = [['bps', fmt(D.bps)], ['Per click', fmt(D.bpc)], ['Molecule', D.mol.name], ['Prestiges', fmt(S.prestigeTotal)],
      ['Ascends', fmt(S.ascends)], ['Crystals', fmt(S.crystalsTotal)], ['Notebook', pages + ' pages'], ['Play time', BZ.fmtTime(Math.floor(S.time))]];
    var h = '<div class="kpis">' + k.map(function (x) { return '<div class="kpi"><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
    // bps over time on a log scale, with a dashed line at each prestige
    var pts = S.hist.bps;
    h += '<div class="card"><h4>Benzene per second <small>log scale, one point a minute</small></h4>';
    if (pts.length < 2) h += '<div class="empty">The chart fills in as you play.</div>';
    else {
      var W = 320, H = 150, l = 34, r = 6, tp = 8, bt = 18;
      var t0 = pts[0][0], t1 = pts[pts.length - 1][0], lo = Infinity, hi = -Infinity;
      pts.forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
      lo = Math.floor(lo); hi = Math.max(lo + 1, Math.ceil(hi));
      var X = function (t) { return l + (W - l - r) * (t - t0) / Math.max(1, t1 - t0); };
      var Y = function (v) { return tp + (H - tp - bt) * (1 - (v - lo) / (hi - lo)); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(L('bps over time')) + '">';
      var step = Math.max(1, Math.ceil((hi - lo) / 4));
      for (var v = lo; v <= hi; v += step) s += '<line class="grid" x1="' + l + '" x2="' + (W - r) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text class="axis" x="' + (l - 4) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + fmt(Math.pow(10, v)) + '</text>';
      S.hist.marks.forEach(function (m) { if (m >= t0 && m <= t1) s += '<line class="mark" x1="' + X(m).toFixed(1) + '" x2="' + X(m).toFixed(1) + '" y1="' + tp + '" y2="' + (H - bt) + '"/>'; });
      var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join('');
      s += '<path class="area" d="' + line + 'L' + X(t1).toFixed(1) + ' ' + (H - bt) + 'L' + X(t0).toFixed(1) + ' ' + (H - bt) + 'Z"/><path class="line" d="' + line + '"/>';
      s += '<text class="axis" x="' + l + '" y="' + (H - 4) + '">' + BZ.fmtTime(t0) + '</text><text class="axis" x="' + (W - r) + '" y="' + (H - 4) + '" text-anchor="end">' + BZ.fmtTime(t1) + '</text></svg>';
      h += s;
    }
    h += '</div>';
    var runs = S.hist.runs;
    if (runs.length) {
      var mx = Math.max.apply(null, runs), bw = 320 / Math.max(10, runs.length);
      h += '<div class="card"><h4>Run lengths <small>last ' + runs.length + ' prestiges · newest ' + BZ.fmtTime(runs[runs.length - 1]) + '</small></h4><svg class="chart" viewBox="0 0 320 80" style="height:auto" role="img" aria-label="' + esc(L('Run lengths')) + '">' +
        runs.map(function (t, i) { var hh = Math.max(2, 74 * t / mx); return '<rect class="runbar" x="' + (i * bw + 1).toFixed(1) + '" y="' + (78 - hh).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="2"/>'; }).join('') + '</svg></div>';
    }
    var bd = E.breakdown(D);
    h += '<div class="card"><h4>Where your bps comes from <small>share of the total multiplier</small></h4>' + (bd.length ? '<div class="mults">' +
      bd.map(function (b) { return '<div class="mult"><span>' + esc(b.name) + '</span><span class="bar"><i style="width:' + (b.share * 100).toFixed(1) + '%"></i></span><span>×' + fmt(b.mult, { small: 2 }) + '</span></div>'; }).join('') + '</div>'
      : '<div class="empty">No multipliers yet. Prestige for Daniel upgrades.</div>') + '</div>';
    $('dash').innerHTML = h;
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
    var sp = (BZ.debug && BZ.debug.speed) || 1; // only debug.html changes the speed
    var ev = E.tick(S, dt * sp);
    D = E.derive(S);
    if (ev.takeover) {
      toast('Machinery takeover!', 'Your machines are stealing benzene. Destroy them fast for 125% back!', 'danger');
      sfx('takeover'); alertTitle('Machinery takeover!');
    }
    if (ev.bench) ev.bench.forEach(function (b) { toast(LF('{0} ready', L(b.rx.pname)), LF('Yield {0}%: {1} for {2} min.', Math.round(b.y * 100), L(b.rx.desc), C.bench.dur / 60), ''); });
    if (ev.destroyed) toast('Robot smashed the machines', 'Recovered ' + fmt(ev.destroyed.back) + ' benzene (' + Math.round(ev.destroyed.pct * 100) + '%).', 'gold');
    if (ev.prestiged) { toast('Auto-prestige', '+' + ev.prestiged + ' eyes, +1 ring.', 'eye'); save(); }
    if (ev.fused) { sel = []; toast(LF('Auto-fuse: {0}', L(ev.fused.name)), L(ev.fused.perk || ''), 'gold'); }
    if (ev.paper) { clearGoldens(); paperResult(ev.paper); save(); }
    if (ev.order) orderEvent(ev.order);
    sparks(now);
    var sy = E.checkSynth(S, Date.now()); // [v4] long syntheses run on the real clock
    if (sy) { toast(LF('Synthesis done: {0}', L(sy.name)), LF('{0}, forever.', L(sy.reward)), 'gold'); sfx('synth'); D = E.derive(S); save(); }
    var sess = (now - sessionStart) / 1000; if (sess > S.rec.session) S.rec.session = sess;
    if (ev.autoGolden) goldens.slice().forEach(function (g) { if (now - g.born > C.autoGoldenDelay * 1000) g.node.click(); });
    if (Math.random() < E.goldenChance(S, dt * sp, D)) { spawnGolden(); if (Math.random() < E.goldenPair(S)) spawnGolden(); }
    if (now - lastAch > 500) { lastAch = now; checkAch(); }
    if (now - lastSave > C.autosaveSeconds * 1000) save();
    if (now - lastTitle > 1000) { lastTitle = now; document.title = (titleAlert && document.hidden && Math.floor(now / 1000) % 2 ? '★ ' + titleAlert + ' · ' : '') + LF('{0} benzene · {1}', fmt(Math.floor(S.benzene)), L('Benzene Clicker')); }   // [v5.6.1] the tab title in the player's language
  }

  // [v4] machine sabotage: sparks pop up during a takeover; each one tapped cuts what the machines divert
  var sparkAt = 0;
  var SPARK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="#ff5d6c" stroke="#ffd0d5" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  function sparks(now) {
    if (!S.takeover.active || (S.takeover.cut || 0) >= C.sparkMax || now - sparkAt < 2500 || document.querySelectorAll('.spark').length >= 2) return;
    sparkAt = now;
    var b = el('button', 'spark', SPARK_SVG); b.type = 'button'; b.setAttribute('aria-label', L('Spark: tap to sabotage the machines'));
    b.style.left = (20 + Math.random() * Math.max(10, window.innerWidth - 80)) + 'px';
    b.style.top = (90 + Math.random() * Math.max(10, window.innerHeight - 200)) + 'px';
    b.addEventListener('click', function () {
      if (E.sparkHit(S)) { toast('Sabotage!', 'The machines now divert ' + Math.round(E.stealShare(S) * 100) + '% of bps.', 'gold'); sfx('destroy'); }
      b.remove(); D = E.derive(S);
    });
    $('fx').appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 4000);
  }

  // [v4] when the tab is in the background, the title flashes for golden benzene, orders and takeovers
  var titleAlert = '', sessionStart = performance.now();
  function alertTitle(msg) { if (document.hidden) titleAlert = L(msg); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) titleAlert = ''; });

  // [v4] scene budget: if frames drop below 50 fps for 3 s on the Store, freeze scene motion and redraw less often
  var fpsEma = 60, lastFrame = 0, slowSince = 0, lite = false, renderGap = 100;
  function setLite(on) {
    lite = on; renderGap = on ? 250 : 100; toggleClass(document.body, 'scene-lite', on);
  }
  function budget(now) {
    var dt = now - lastFrame; lastFrame = now;
    if (document.hidden || activeTab !== 'store' || dt <= 0 || dt > 500) { slowSince = 0; return; }
    fpsEma = fpsEma * 0.95 + (1000 / dt) * 0.05;
    if (!lite && S.settings.autoLite !== false && fpsEma < 50) {
      if (!slowSince) slowSince = now;
      else if (now - slowSince > 3000) { setLite(true); toast('Scenes simplified', 'The game was slowing down, so scene motion is paused. Turn this off in Settings.', ''); }
    } else slowSince = 0;
  }
  // [v6 batch 2] the beat you can hear: while a streak runs, a soft tick on each 0.5 s beat after your last hit
  var tickT0 = -1, tickK = 0;
  function beatTick(now) {
    if (!S.settings.sound || S.settings.snd.src.tick === 'off' || S.streak < 1) return;
    var t = now / 1000, dt = t - S.streakT, k = Math.floor(dt / C.streak.beat + 1e-6);
    if (S.streakT !== tickT0) { tickT0 = S.streakT; tickK = 0; }
    if (k >= 1 && k <= 2 && k > tickK) { tickK = k; sfx('tick'); }
  }
  function frame() {
    var now = performance.now();
    beatTick(now);
    budget(now);
    if (now - lastRender > renderGap) { lastRender = now; render(); }
    else renderCounters();
    requestAnimationFrame(frame);
  }

  /* ---------------- wiring ---------------- */
  // [v5] phone: the bottom bar keeps Store, Daniel, Lab and Exams; the rest live in the More sheet
  function openMore() {
    var sh = $('moreSheet');
    sh.innerHTML = Array.prototype.map.call(document.querySelectorAll('.tab-extra'), function (t) {
      if (t.hidden) return '';
      return '<button type="button" role="menuitem" data-go="' + t.dataset.tab + '" class="' + (t.dataset.tab === activeTab ? 'on' : '') + '">' + t.innerHTML + '</button>';
    }).join('');
    sh.hidden = false; $('tabbtn-more').setAttribute('aria-expanded', 'true');
    var f = sh.querySelector('button'); if (f) f.focus();
  }
  function closeMore() { $('moreSheet').hidden = true; $('tabbtn-more').setAttribute('aria-expanded', 'false'); }

  // [v5] Lab sub-tabs: one section at a time, only for sections you have unlocked
  var LAB_SUBS = [['fusion', 'Fusion'], ['bench', 'Bench'], ['huckel', 'Hückel'], ['synth', 'Syntheses'], ['nmr', 'Spectra']];
  function renderLabSubs() {
    var tab = $('tab-lab'), have = LAB_SUBS.filter(function (x) {
      if (x[0] === 'fusion') return true;
      return Array.prototype.some.call(tab.querySelectorAll('section[data-sub="' + x[0] + '"]'), function (b) { return !b.hidden; });
    });
    var cur = S.settings.labSub || 'fusion';
    if (!have.some(function (x) { return x[0] === cur; })) cur = 'fusion';
    var bar = $('labSubs'), key = have.map(function (x) { return x[0]; }).join(',') + '|' + cur + '|' + BZ.I18N.lang();
    if (bar._k !== key) {
      bar._k = key; bar.hidden = have.length < 2;
      bar.innerHTML = have.map(function (x) { return '<button type="button" data-sub-go="' + x[0] + '" class="' + (x[0] === cur ? 'active' : '') + '" aria-pressed="' + (x[0] === cur) + '">' + esc(BZ.I18N.t(x[1])) + '</button>'; }).join('');
    }
    var all = have.length < 2;
    tab.querySelectorAll('[data-sub]').forEach(function (n) { toggleClass(n, 'sub-off', !all && n.dataset.sub !== cur); });
  }

  function switchTab(name) {
    if (name === 'settings') { buildThemes(); renderHistory(); }
    if (activeTab === 'notes' && name !== 'notes') { newPages = {}; $('notebook')._k = ''; }
    if (name === 'notes') setDot('notes', false);
    activeTab = name;
    document.querySelectorAll('.tab:not(.tab-more)').forEach(function (t) {
      var on = t.dataset.tab === name;
      toggleClass(t, 'active', on); t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    var extra = document.querySelector('.tab-extra[data-tab="' + name + '"]');
    toggleClass($('tabbtn-more'), 'active', !!extra);
    setText($('tabbtn-more').querySelector('span:not(.icn):not(.dot)'), extra ? extra.textContent.trim() : BZ.I18N.t('More'));
    closeMore();
    document.querySelectorAll('.tab-body').forEach(function (b) { b.hidden = b.id !== 'tab-' + name; });
    render(true);
    // [v4] phone: tabs sit at the bottom, so bring the panel up if it is off screen
    if (window.matchMedia && window.matchMedia('(max-width: 820px)').matches) {
      var sp = document.querySelector('.side-panel'), r = sp.getBoundingClientRect(), topH = 56;
      if (r.top > window.innerHeight * 0.6 || r.top < topH - 4) window.scrollTo({ top: window.scrollY + r.top - topH, behavior: S.settings.reduceMotion ? 'auto' : 'smooth' });
    }
  }

  function applySettings() {
    if (BZ.Sound) BZ.Sound.setState(S); renderSoundBox(); setMuteBtn();
    toggleClass(document.body, 'simple', !!S.settings.simple); if ($('setSimple')) { $('setSimple').checked = !!S.settings.simple; $('setWhatNext').checked = S.settings.whatNext !== false; }
    BZ.fmt.notation = S.settings.notation;
    toggleClass($('miniClick'), 'left', !!S.settings.miniLeft);
    buildDyeSetting(); applyDye();
    $('setNotation').value = S.settings.notation;
    $('setAutoLite').checked = S.settings.autoLite !== false;
    $('setHaptics').checked = !!S.settings.haptics;
    $('setColorSafe').checked = !!S.settings.colorSafe;
    toggleClass(document.body, 'color-safe', !!S.settings.colorSafe);
    $('setParticles').checked = S.settings.particles;
    $('setSound').checked = S.settings.sound;
    $('setMotion').checked = S.settings.reduceMotion;
    $('setConfirm').checked = S.settings.confirmReset;
    $('setSkeletal').checked = !!S.settings.skeletal;
    $('setSpin').checked = !!S.settings.spin;
    $('setCompact').checked = !!S.settings.compact;
    $('setOrbit').checked = !!S.settings.orbit;
    toggleClass($('storeList'), 'orbit-on', !!S.settings.orbit && !S.settings.reduceMotion);
    buildThemes();
    if (!S.settings.spin || S.settings.reduceMotion) stopSpin();
    clk.key = '';
    toggleClass(document.body, 'reduce-motion', S.settings.reduceMotion);
    applySeason();
    applyLang();
    document.querySelectorAll('#buyAmt button').forEach(function (b) { toggleClass(b, 'active', String(S.settings.buyAmt) === b.dataset.amt); });
  }

  // [v5] language: Japanese and Traditional Chinese for the screen's fixed text
  function applyLang() {
    var sl = $('setLang');
    if (!sl.options.length) sl.innerHTML = BZ.I18N.LANGS.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('');
    sl.value = S.settings.lang || 'en';
    BZ.I18N.apply(S.settings.lang || 'en');
    if (typeof renderLabSubs === 'function') renderLabSubs();
  }
  // [v5] seasonal skins: a body class, and the cursors become Kekulé's snake in December
  function applySeason() {
    var sel2 = $('setSeason');
    if (!sel2.options.length) sel2.innerHTML = '<option value="auto">Auto (by date)</option><option value="off">Off</option>' +
      C.seasons.map(function (z) { return '<option value="' + z.id + '">' + esc(z.name) + '</option>'; }).join('');
    sel2.value = S.settings.season || 'auto';
    var now = E.seasonOf(S);
    C.seasons.forEach(function (z) { toggleClass(document.body, 'season-' + z.id, z.id === now); });
    BZ.season = now;   // the cursor scene's key includes the season, so it redraws on the next frame
  }
  function wire() {
    var big = $('bigBenzene');
    big.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      doClick(e.clientX, e.clientY, true);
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
    // [v5] long-press the mini clicker to move it; it snaps to the nearer bottom corner
    var holdT = 0, moving = false;
    mini.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      clearTimeout(holdT);
      holdT = setTimeout(function () { moving = true; mini.classList.add('moving'); try { mini.setPointerCapture(e.pointerId); } catch (x) {} if (navigator.vibrate && S.settings.haptics) navigator.vibrate(15); }, 550);
    });
    mini.addEventListener('pointermove', function (e) {
      if (!moving) return;
      mini.style.left = Math.max(8, Math.min(window.innerWidth - mini.offsetWidth - 8, e.clientX - mini.offsetWidth / 2)) + 'px'; mini.style.right = 'auto';
    });
    var endHold = function (e) {
      clearTimeout(holdT);
      if (!moving) return;
      moving = false; mini.classList.remove('moving'); mini.style.left = ''; mini.style.right = '';
      S.settings.miniLeft = e.clientX < window.innerWidth / 2; toggleClass(mini, 'left', S.settings.miniLeft); save();
    };
    mini.addEventListener('pointerup', endHold); mini.addEventListener('pointercancel', endHold);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { toggleClass(document.body, 'bank-off', !en[0].isIntersecting); }).observe($('benzene'));
      new IntersectionObserver(function (en) {
        mini.hidden = en[0].isIntersecting || window.innerWidth > 820;
      }).observe(big);
    }

    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab:not(.tab-more)'));
    $('tabbtn-more').addEventListener('click', function (e) { e.stopPropagation(); if ($('moreSheet').hidden) openMore(); else closeMore(); });
    $('moreSheet').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) switchTab(b.dataset.go); });
    document.addEventListener('click', function (e) { if (!$('moreSheet').hidden && !e.target.closest('#moreSheet')) closeMore(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('moreSheet').hidden) { closeMore(); $('tabbtn-more').focus(); } });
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
    $('smartBuy').addEventListener('click', doSmartBuy);
    $('labSubs').addEventListener('click', function (e) { // [v5] Lab sub-tabs
      var b = e.target.closest('[data-sub-go]'); if (!b) return;
      S.settings.labSub = b.dataset.subGo; renderLabSubs();
      var top = $('labSubs').getBoundingClientRect().top;
      if (top < 0) window.scrollTo({ top: window.scrollY + top - 70, behavior: 'auto' });
    });
    // [v5] the store hint starts folded on phones
    if (window.matchMedia && window.matchMedia('(max-width: 820px)').matches) $('storeHint').open = false;
    $('upgList').addEventListener('click', function (e) {
      var b = e.target.closest('.upg'); if (!b) return;
      var id = b.dataset.id, name = E.upgName(id, E.upgTier(S, id));
      if (withUndo(LF('Bought {0}', L(name)), function () { return E.buyUpgrade(S, id); })) { toast(LF('Upgrade: {0}', L(name)), LF('{0} ×{1} for the rest of this run.', L(E.itemDef(id).name), C.upgrades.mult), ''); sfx('upgrade'); afterPurchase(); }
    });
    $('storeList').addEventListener('click', function (e) { // tap a scene to hear from that building
      var sc = e.target.closest('.row-scene'); if (!sc) return;
      if (sc.offsetHeight < 60 && !sc.classList.contains('open')) { sc.classList.add('open'); return; } // [v5] phone strip opens on the first tap
      for (var id in storeRows) if (storeRows[id].scene === sc) { floatText('“' + storeRows[id].def.quote + '”', e.clientX, e.clientY, 'quote'); break; }
    });
    document.addEventListener('keydown', function (e) { // [v4] hotkeys
      if (e.ctrlKey || e.metaKey || e.altKey || !$('modal').hidden || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return;
      var digit = /^Digit[0-9]$/.test(e.code) ? +e.code.slice(5) : -1;
      if (digit >= 0) {
        var def = C.items[digit === 0 ? 9 : digit - 1], n = S.items[def.id] || 0;
        if (!(n > 0 || S.prestigeTotal > 0 || S.runEarned >= def.cost * 0.4)) return;
        var q = e.shiftKey ? 10 : S.settings.buyAmt === 'max' ? 'max' : +S.settings.buyAmt;
        if (withUndo('Bought ' + def.name, function () { return E.buyItem(S, def.id, q); }) > 0) { sfx('buy'); if (storeRows[def.id]) flash(storeRows[def.id].row); afterPurchase(); }
        e.preventDefault(); return;
      }
      if (e.key === 'b' || e.key === 'B') { doSmartBuy(); e.preventDefault(); return; }
      if (e.key === 'm' || e.key === 'M') { setSoundOn(!S.settings.sound); toast(L(S.settings.sound ? 'Sound is on' : 'Sound is off'), null, ''); e.preventDefault(); return; }
      if (e.key === '[' || e.key === ']') {
        var tabs = Array.prototype.filter.call(document.querySelectorAll('.tab:not(.tab-more)'), function (x) { return !x.hidden; });
        var i = tabs.findIndex(function (x) { return x.dataset.tab === activeTab; });
        var j = (i + (e.key === ']' ? 1 : tabs.length - 1)) % tabs.length;
        switchTab(tabs[j].dataset.tab); e.preventDefault();
      }
    });
    $('prestigeBtn').addEventListener('click', confirmPrestige);
    $('helpBtn').addEventListener('click', showHelp);
    $('wikiBtn').addEventListener('click', function () { showWiki(); });
    $('guideOk').addEventListener('click', function () { closeGuide(false); });
    $('guideMore').addEventListener('click', function () { closeGuide(true); });
    $('ascendBtn').addEventListener('click', confirmAscend);
    $('bulkBtn').addEventListener('click', confirmBulk);
    $('tileBtn').addEventListener('click', confirmTile);
    $('toDestroy').addEventListener('click', function () {
      var pct = Math.round(E.takeoverReturn(S) * 100);
      var back = E.destroyMachines(S);
      if (back > 0) { sfx('destroy'); toast('Machines destroyed!', 'Recovered ' + fmt(back) + ' benzene (' + pct + '%).', 'gold'); afterPurchase(); }
    });

    $('setNotation').addEventListener('change', function (e) { S.settings.notation = e.target.value; applySettings(); render(true); });
    $('setAutoLite').addEventListener('change', function (e) { S.settings.autoLite = e.target.checked; if (!e.target.checked) setLite(false); });
    $('loadoutBar').addEventListener('click', loadoutAction);
    $('choiceBox').addEventListener('click', function (e) {
      var b = e.target.closest('[data-choice]'); if (!b) return;
      var c = b.dataset.choice;
      modal(c === 'help' ? 'Help the machines?' : 'Shut the machines down?', '<p>This choice is final and picks the last page of chapter XII.</p>',
        [{ label: 'Cancel' }, { label: c === 'help' ? 'Help them' : 'Shut them down', cls: 'btn-primary', fn: function () { if (E.makeChoice(S, c)) { checkAch(); render(true); save(); } } }]);
    });
    $('setHaptics').addEventListener('change', function (e) { S.settings.haptics = e.target.checked; buzz(20); });
    $('setColorSafe').addEventListener('change', function (e) { S.settings.colorSafe = e.target.checked; applySettings(); });
    $('undoBtn').addEventListener('click', doUndo);
    $('saveHistory').addEventListener('click', function (e) { var b = e.target.closest('[data-hist]'); if (b) restoreHistory(+b.dataset.hist); });
    $('setParticles').addEventListener('change', function (e) { S.settings.particles = e.target.checked; });
    $('setSound').addEventListener('change', function (e) { setSoundOn(e.target.checked); });
    $('setSimple').addEventListener('change', function (e) { S.settings.simple = e.target.checked; applySettings(); render(true); });
    $('setWhatNext').addEventListener('change', function (e) { S.settings.whatNext = e.target.checked; render(true); });
    $('nextGoal').addEventListener('click', goNext);
    $('nextGoal').addEventListener('keydown', function (e) { if (nextGo && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goNext(); } });
    $('shareBtn').addEventListener('click', saveShareCard);
    soundEvents();
    $('setMotion').addEventListener('change', function (e) { S.settings.reduceMotion = e.target.checked; applySettings(); });
    $('setConfirm').addEventListener('change', function (e) { S.settings.confirmReset = e.target.checked; });
    $('setSpin').addEventListener('change', function (e) { S.settings.spin = e.target.checked; applySettings(); });
    $('setCompact').addEventListener('change', function (e) { S.settings.compact = e.target.checked; applySettings(); renderStore(); });
    $('setOrbit').addEventListener('change', function (e) { S.settings.orbit = e.target.checked; applySettings(); });
    $('setSeason').addEventListener('change', function (e) { S.settings.season = e.target.value; applySeason(); BZ.I18N.apply(S.settings.lang || 'en', $('setSeason')); save(); });
    $('setLang').addEventListener('change', function (e) { // [v5.6] the page is translated as it is drawn, so a new language reloads it
      var was = BZ.I18N.lang(); S.settings.lang = e.target.value; save();
      if (was === 'en' && S.settings.lang !== 'en') applyLang(); else location.reload();
    });
    $('setTheme').addEventListener('change', function (e) { S.settings.theme = e.target.value; applySettings(); });
    $('setSkeletal').addEventListener('change', function (e) { S.settings.skeletal = e.target.checked; clk.key = ''; render(true); });
    $('tab-lab').addEventListener('click', labAction);
    $('tab-lab').addEventListener('click', b2Lab);
    $('tab-lab').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-dipos]')) { e.preventDefault(); b2Lab(e); } });
    $('tab-exams').addEventListener('click', examAction);
    $('tab-exams').addEventListener('change', function (e) {
      var k = e.target.dataset && e.target.dataset.auto;
      if (k) { S.auto[k] = e.target.checked; D = E.derive(S); render(true); save(); }
    });
    // Phones: keep the sticky tab bar exactly under the top bar, whatever its height (fixes the hidden first Stats row)
    var topbar = document.querySelector('.topbar');
    var setTop = function () { document.documentElement.style.setProperty('--topbar-h', topbar.offsetHeight + 'px'); };
    setTop();
    if ('ResizeObserver' in window) new ResizeObserver(setTop).observe(topbar);
    else window.addEventListener('resize', setTop);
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
    $('saveFileBtn').addEventListener('click', function () { // [v5] save as a file
      try {
        var d = new Date(), name = 'benzene-clicker-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.txt';
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([E.exportSave(S)], { type: 'text/plain' })); a.download = name;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        toast('Save file ready', name);
      } catch (e) { toast('Could not make the file', 'Use Export save and copy the code instead.', 'danger'); }
    });
    $('openFileBtn').addEventListener('click', function () { $('openFileInput').click(); });
    $('openFileInput').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        modal('Open this save file?', '<p>This replaces your current game with the save in <b>' + esc(f.name) + '</b>.</p>',
          [{ label: 'Cancel' }, { label: 'Open it', cls: 'btn-primary', fn: function () {
            try { var ns = E.importSave(String(rd.result).trim()); clearGoldens(); S = ns; S.lastSeen = Date.now(); sel = []; D = E.derive(S); applySettings(); save(); render(true); toast('Save file opened'); }
            catch (x) { toast('That file did not work', 'It needs to be a Benzene Clicker save file.', 'danger'); }
          } }]);
        e.target.value = '';
      };
      rd.readAsText(f);
    });
    $('setDye').addEventListener('change', function (e) { S.settings.dye = e.target.value; applyDye(); renderStore(); save(); });
    $('importBtn').addEventListener('click', function () {
      modal('Import save', '<p>Paste a save code. This replaces your current game.</p><textarea id="importText"></textarea>',
        [{ label: 'Cancel' }, { label: 'Import', cls: 'btn-primary', fn: function () {
          try {
            var ns = E.importSave($('importText').value);
            clearGoldens(); S = ns; S.lastSeen = Date.now(); sel = []; D = E.derive(S); applySettings(); save(); render(true);
            toast('Save imported');
          } catch (e) { toast('That code did not work', 'Check that you copied all of it.', 'danger'); return false; }
        } }]);
    });
    $('resetBtn').addEventListener('click', function () {
      modal('Wipe your save?', '<p>This deletes <b>everything</b>: benzene, eyes, bamboo and achievements. It cannot be undone.</p>',
        [{ label: 'Keep my save', cls: 'btn-primary' }, { label: 'Wipe it', cls: 'btn-danger', fn: function () {
          clearGoldens(); S = E.newState(); sel = []; newPages = {}; D = E.derive(S); applySettings(); save(); render(true); toast('Save wiped', 'Fresh start.');
        } }]);
    });

    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('pagehide', function () { save(); });
  }
  function clearGoldens() { goldens.slice().forEach(function (g) { removeGolden(g, true); }); }

  function start() {
    fillIcons();
    buildStore(); buildDaniel(); buildPanda(); buildAch(); buildBench();
    load();
    D = E.derive(S);
    E.checkAchievements(S, D);
    E.checkStory(S);
    seenAch = Object.keys(S.ach).length;
    applySettings(); wire();
    lastLogic = lastSave = performance.now();
    render(true);
    setInterval(logic, 1000 / C.tickRate);
    requestAnimationFrame(frame);
    // Hooks for debug.html (the developer kit). The normal page never calls them.
    BZ.debug = {
      speed: 1,
      state: function () { return S; },
      derived: function () { return D; },
      spawnGolden: spawnGolden, save: save, toast: toast,
      away: function (sec) { var r = welcomeBack(sec); D = E.derive(S); render(true); return r; },
      order: function (ev) { if (ev) orderEvent(ev); render(true); },
      refresh: function () { D = E.derive(S); checkAch(); render(true); },
      replace: function (ns) {
        clearGoldens(); stopSpin(); undoRec = null; $('undoPill').hidden = true; S = ns; S.lastSeen = Date.now(); sel = []; newPages = {}; clk.key = '';
        D = E.derive(S); applySettings(); save(); render(true);
      }
    };
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
    // [v4] when a new version takes over, reload once so the new code runs now and not on the next visit
    var hadSW = !!navigator.serviceWorker.controller, swReloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadSW || swReloaded) return;
      swReloaded = true; try { if (S) save(); } catch (e) {} location.reload();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
