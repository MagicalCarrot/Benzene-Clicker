/* Benzene Clicker — developer kit for debug.html.
 * Boot: fetch index.html, copy its markup into this page, run the same game scripts in order,
 * then build the kit panel on top. Every change goes through the live game state (BZ.debug),
 * so it lands in the same save the normal page uses. */
(function () {
  'use strict';
  var bootEl = document.getElementById('dbgBoot');

  function fail(msg) { if (bootEl) bootEl.innerHTML = msg; }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); };
      document.body.appendChild(s);
    });
  }

  fetch('index.html', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  }).then(function (html) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), srcs = [];
    Array.prototype.slice.call(doc.body.children).forEach(function (n) {
      if (n.tagName === 'SCRIPT') { if (n.getAttribute('src')) srcs.push(n.getAttribute('src')); }
      else document.body.insertBefore(document.importNode(n, true), bootEl);
    });
    if (bootEl) bootEl.remove();
    return srcs.reduce(function (p, src) { return p.then(function () { return loadScript(src); }); }, Promise.resolve());
  }).then(function () {
    if (!window.BZ || !window.BZ.debug || !window.BZ.debug.refresh) throw new Error('The game did not start.');
    return loadScript('js/sim.js'); // [v4] the balance simulator is only needed here
  }).then(function () {
    buildKit();
  }).catch(function (e) {
    fail('<b>Debug mode could not start.</b><br>' + String(e.message || e).replace(/</g, '&lt;') +
      '<br><br>Open this page from the GitHub Pages site or a local web server (for example <code>npx serve</code> in the game folder). ' +
      'Browsers do not let a page opened straight from a file load index.html.');
  });

  /* ---------------- the kit ---------------- */
  function buildKit() {
    var BZ = window.BZ, E = BZ.Engine, C = BZ.CONFIG, G = BZ.debug;
    var S = function () { return G.state(); };
    var fmt = function (x) { return BZ.fmt(x); };
    var BACKUP = C.saveKey + '-debug-backup';

    function num(id) {
      var v = String(document.getElementById(id).value).trim().replace(/,/g, '');
      var m = /^([\d.]+(?:e[+-]?\d+)?)\s*([kmbtq]?)$/i.exec(v);
      if (!m) return NaN;
      var mult = { '': 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12, q: 1e15 }[m[2].toLowerCase()];
      return parseFloat(m[1]) * mult;
    }
    function done(msg) { G.refresh(); G.save(); if (msg) G.toast('Debug', msg, ''); readout(); }

    // Run the game forward with the real tick, so production, buffs, the bench and automation all behave as in play.
    function skip(sec) {
      var s = S(), left = sec, step = sec > 3600 ? 10 : 1;
      while (left > 0) { var dt = Math.min(step, left); E.tick(s, dt); left -= dt; }
      done('Skipped ' + BZ.fmtTime(sec) + '.');
    }
    function fillPrestige() {
      var s = S(), need = E.prestigeReq(s) - s.runEarned;
      if (need > 0) E.addBenzene(s, need * 1.0000001);
    }
    function prestigeN(n) {
      var s = S(), k = 0;
      if (s.paper.id) { G.toast('Debug', 'Finish or give up the exam paper first.', 'danger'); return; }
      for (var i = 0; i < n; i++) { fillPrestige(); if (E.prestige(s)) k++; else break; }
      done('Prestiged ' + k + ' time' + (k === 1 ? '' : 's') + '.');
    }
    function ascendN(n) {
      var s = S(), k = 0;
      if (s.paper.id) { G.toast('Debug', 'Finish or give up the exam paper first.', 'danger'); return; }
      for (var i = 0; i < n; i++) {
        var guard = 0;
        while (!E.canAscend(s) && guard++ < 200) { fillPrestige(); if (!E.prestige(s)) break; }
        if (E.ascend(s)) k++; else break;
      }
      done('Ascended ' + k + ' time' + (k === 1 ? '' : 's') + '.');
    }

    var CUR = [
      ['benzene', 'Benzene', function (s, x) { E.addBenzene(s, x); }, function (s, x) { s.benzene = x; }],
      ['eyes', 'Eyes', function (s, x) { s.eyes += x; s.eyesTotal += x; }, function (s, x) { s.eyes = x; }],
      ['bamboo', 'Bamboo', function (s, x) { s.bamboo += x; s.bambooTotal += x; }, function (s, x) { s.bamboo = x; }],
      ['rings', 'Rings', function (s, x) { s.rings += x; s.ringsTotal += x; }, function (s, x) { s.rings = x; }],
      ['crystals', 'Crystals', function (s, x) { s.crystals += x; s.crystalsTotal += x; }, function (s, x) { s.crystals = x; }],
      ['tiles', 'Graphene tiles', function (s, x) { s.tiles = Math.max(0, (s.tiles || 0) + Math.round(x)); }, function (s, x) { s.tiles = Math.max(0, Math.round(x)); }],
      ['ascLayer', 'Ascensions since last tile', function (s, x) { s.ascLayer = Math.max(0, (s.ascLayer || 0) + Math.round(x)); }, function (s, x) { s.ascLayer = Math.max(0, Math.round(x)); }]
    ];

    // v3 helpers
    function finishOrder() {
      var s = S(), o = s.order;
      if (!o.kind) { G.toast('Debug', 'No order is open. Press "Lab order now" first.', 'danger'); return; }
      if (o.kind === 'make') E.addBenzene(s, o.target * 1.0000001);
      else if (o.kind === 'buy') { s.items[o.item] = (s.items[o.item] || 0) + o.target; s.runBought = s.ascBought = true; }
      else if (o.kind === 'hits') s.resHits += o.target;
      else s.goldenClicks += o.target;
      G.order(E.tickOrder(s, E.derive(s))); done('Order finished.');
    }
    function setBuildings(n) {
      var s = S(); C.items.forEach(function (d) { s.items[d.id] = n; }); s.runBought = s.ascBought = true;
      done('Every building set to ' + n + '.');
    }
    function nextStars() {
      var s = S(), k = 0;
      C.items.forEach(function (d) { var ns = E.nextStar(s.items[d.id] || 0); if (ns) { s.items[d.id] = ns; k++; } });
      s.runBought = s.ascBought = true;
      done(k ? k + ' building' + (k === 1 ? '' : 's') + ' moved to the next star.' : 'Every building already has all its stars.');
    }

    var ACTIONS = {
      orderNow: function () {
        var s = S(); if (s.order.kind) { G.toast('Debug', 'An order is already open.', ''); return; }
        if (s.paper.id && s.paper.id !== 'p1') { G.toast('Debug', 'Orders are paused during this exam paper.', 'danger'); return; }
        s.orderNext = s.time; if (!(s.runEarned > 0)) E.addBenzene(s, 1);
        G.order(E.tickOrder(s, E.derive(s))); done('Lab order opened.');
      },
      orderDone: finishOrder,
      orderMiss: function () { var s = S(); if (!s.order.kind) return; s.time = Math.max(s.time, s.order.until); E.tickOrder(s, E.derive(s)); done('Order ran out.'); },
      shard: function () {
        var s = S(); s.shards++;
        if (s.shards >= C.orders.shardsPerRing) { s.shards -= C.orders.shardsPerRing; s.rings++; s.ringsTotal++; }
        done('+1 ring shard (' + s.shards + ' / ' + C.orders.shardsPerRing + ').');
      },
      stars: nextStars,
      setItems: function () { var x = Math.floor(num('dbgAmt')); if (!(x >= 0) || !isFinite(x) || x > 1e6) { G.toast('Debug', 'Type a building count up to 1M in Amount.', 'danger'); return; } setBuildings(x); },
      away1h: function () { G.away(3600); readout(); },
      away8h: function () { G.away(8 * 3600); readout(); },
      bps60: function () { var d = E.derive(S()); E.addBenzene(S(), d.bps * 60); done('Added 1 minute of production.'); },
      bps3600: function () { var d = E.derive(S()); E.addBenzene(S(), d.bps * 3600); done('Added 1 hour of production.'); },
      fill: function () { fillPrestige(); done('Prestige bar filled.'); },
      p1: function () { prestigeN(1); }, p5: function () { prestigeN(5); },
      p25: function () { var s = S(); prestigeN(Math.max(1, C.ascendPrestiges - s.prestigeAsc)); },
      a1: function () { ascendN(1); }, a5: function () { ascendN(5); },
      skip60: function () { skip(60); }, skip600: function () { skip(600); }, skip3600: function () { skip(3600); }, skip86400: function () { skip(86400); },
      items10: function () { var s = S(); C.items.forEach(function (d) { s.items[d.id] = (s.items[d.id] || 0) + 10; }); s.runBought = s.ascBought = true; done('+10 of every store item.'); },
      items100: function () { var s = S(); C.items.forEach(function (d) { s.items[d.id] = (s.items[d.id] || 0) + 100; }); s.runBought = s.ascBought = true; done('+100 of every store item.'); },
      daniel: function () { var s = S(); C.daniel.forEach(function (d) { s.daniel[d.id] = d.max; }); done('Every Daniel upgrade maxed.'); },
      ach: function () { var s = S(); BZ.ACHIEVEMENTS.forEach(function (a) { s.ach[a.id] = true; }); done('All achievements unlocked.'); },
      story: function () { var s = S(); (BZ.STORY || []).forEach(function (ch) { ch.pages.forEach(function (p) { s.story[p.id] = true; }); }); done('All notebook pages unlocked.'); },
      golden: function () { G.spawnGolden(); },
      calm: function () { var s = S(); s.takeover.active = false; s.takeover.stolen = 0; done('Machinery takeover cleared.'); },
      // [v4]
      upgAll: function () { var s = S(); C.items.forEach(function (d) { s.items[d.id] = Math.max(s.items[d.id] || 0, C.upgrades.need[C.upgrades.need.length - 1]); }); s.runBought = true; done('Every building at 100: all upgrades unlocked.'); },
      upgMax: function () { var s = S(); C.items.forEach(function (d) { s.upg[d.id] = C.upgrades.need.length; }); done('Every upgrade bought.'); },
      gSextet: function () { forceGolden(0.85); }, gFlip: function () { forceGolden(0.92); }, gStorm: function () { forceGolden(0.97); },
      overflow: function () { var s = S(), R = E.prestigeReq(s); var add = R * Math.pow(C.prestigeGrowth, 3) - s.runEarned; if (add > 0) E.addBenzene(s, add); done('Run earnings at goal ×' + C.prestigeGrowth + '³: 3 overflow eyes.'); },
      wave: function () { var s = S(); s.numTier = 0; done('Number waves reset: the next refresh shows one.'); },
      sim: function () { runSim(); },
      // [v4 batch 2]
      synthNow: function () { var s = S(); if (!s.synth.id) { G.toast('Debug', 'Start a synthesis in the Lab first.', 'danger'); return; } s.synth.end = Date.now(); done('Synthesis finishes on the next tick.'); },
      cardsAll: function () { var s = S(); C.cards.forEach(function (c) { s.cards[c.id] = true; }); done('All chemist cards.'); },
      aroAll: function () { var s = S(); E.huckelAromatic().forEach(function (h) { s.huckel[h.key] = true; }); done('All aromatic rings found.'); },
      streak20: function () { var s = S(); s.streak = 20; if (s.streakBest < 20) s.streakBest = 20; done('Streak set to 20 (clicks x2 until you miss).'); },
      takeover: function () { var s = S(); s.takeover = { active: true, stolen: s.benzene * 0.1, start: s.time, last: s.time, cut: 0 }; s.benzene *= 0.9; done('Takeover started: sparks appear every 2.5 s.'); },
      products: function () { var s = S(); ['toluene', 'nitro', 'chloro', 'sulfonic'].forEach(function (p) { s.bench.active[p] = { until: s.time + 600, y: 0.8 }; }); if (!s.prestigeTotal) s.prestigeTotal = 1; done('Four bench products active for 10 min.'); },
      // [v4 batch 3]
      circum: function () { var s = S(); s.lattice.circum = true; s.fusion.slots = [0, 1, 2, 3, 4, 5, 6]; s.rings += 12; s.ringsTotal += 12; done('Coronene built, Circumcoronene node on, +12 rings: fill the outer ring on the Lab board.'); },
      circumFull: function () { var s = S(); s.lattice.circum = true; s.fusion.slots = []; for (var i = 0; i < 19; i++) s.fusion.slots.push(i); done('Circumcoronene built (19 rings).'); },
      modNext: function () { var s = S(); var ch = E.modChoices(s); s.mod = ch[(ch.indexOf(s.mod) + 1) % ch.length]; done('Ascension rule: ' + E.modDef(s.mod).name + '.'); },
      modOff: function () { S().mod = ''; done('No ascension rule.'); },
      nmrNow: function () { var s = S(); s.nmrNext = s.time; s.nmr = { fam: '', ans: -1 }; if (!s.prestigeTotal) s.prestigeTotal = 1; done('Spectrum machine ready.'); },
      nmr10: function () { S().nmrSolved += 10; done('+10 spectra solved.'); },
      choiceReset: function () { var s = S(); s.choice = ''; delete s.story.c12p2; delete s.story.c12p3; s.story.c12p1 = true; done('Chapter XII choice is open again (Notes tab).'); },
      backup: function () {
        try { localStorage.setItem(BACKUP, E.serialize(S())); G.toast('Debug', 'Backup saved in this browser.', ''); } catch (e) { G.toast('Debug', 'Could not save the backup.', 'danger'); }
        readout();
      },
      restore: function () {
        var raw = null; try { raw = localStorage.getItem(BACKUP); } catch (e) {}
        if (!raw) { G.toast('Debug', 'No backup yet.', 'danger'); return; }
        try { G.replace(E.deserialize(raw)); G.toast('Debug', 'Backup restored.', ''); } catch (e) { G.toast('Debug', 'The backup could not be read.', 'danger'); }
        readout();
      },
      json: function () {
        var ta = document.getElementById('dbgJson'), open = ta.hidden;
        ta.hidden = !open; document.getElementById('dbgJsonApply').hidden = !open;
        if (open) ta.value = JSON.stringify(S(), null, 1);
      },
      jsonApply: function () {
        try { G.replace(E.deserialize(document.getElementById('dbgJson').value)); G.toast('Debug', 'State replaced.', ''); }
        catch (e) { G.toast('Debug', 'That JSON did not load: ' + e.message, 'danger'); }
        readout();
      }
    };

    // [v4] spawn a golden benzene and click it with a fixed roll, to test the rare kinds
    function forceGolden(roll) {
      G.spawnGolden();
      var g = document.querySelectorAll('.golden'); g = g[g.length - 1]; if (!g) return;
      var old = Math.random; Math.random = function () { return roll; };
      try { g.click(); } finally { Math.random = old; }
    }
    // [v4] Balance lab: a bot plays one ascension from a fresh save (your save is not touched). [v5] or many ascensions in a row
    var simBusy = false;
    function runSim() {
      if (simBusy || !BZ.Sim) return;
      simBusy = true;
      var nAsc = Math.max(1, Math.min(30, +document.getElementById('dbgAsc').value || 1));
      var out = document.getElementById('dbgSim'), sim = new BZ.Sim({ cps: +document.getElementById('dbgCps').value || 5, ascensions: nAsc, maxSec: (nAsc > 1 ? 200 : 12) * 3600 });
      var tick = function () {
        var fin = sim.step(nAsc > 1 ? 3000 : 300);
        out.innerHTML = '<p class="dbg-note">Simulating… ' + BZ.fmtTime(Math.floor(sim.s.time)) + ' of play, ' + sim.runs.length + ' prestiges, ' + sim.ascs.length + ' ascensions</p>';
        if (!fin) { setTimeout(tick, 0); return; }
        simBusy = false; showSim(sim.result());
      };
      tick();
    }
    function showSim(r) {
      var max = Math.max.apply(null, r.runs.concat([1])), e = function (x) { return String(x).replace(/[&<>]/g, ''); };
      var h = '<p class="dbg-note">' + (r.ascendedAt ? 'Ascended after <b>' + BZ.fmtTime(Math.round(r.ascendedAt)) + '</b>' : 'No ascension within ' + BZ.fmtTime(Math.round(r.elapsed))) +
        ' · first run ' + (r.runs[0] ? BZ.fmtTime(Math.round(r.runs[0])) : '—') + '</p>';
      h += '<div class="dbg-runs">' + r.runs.map(function (x, i) { return '<i style="height:' + Math.max(4, x / max * 100).toFixed(0) + '%" title="Run ' + (i + 1) + ': ' + BZ.fmtTime(Math.round(x)) + '"></i>'; }).join('') + '</div>';
      h += '<p class="dbg-note">First copy bought: ' + C.items.map(function (it) { return r.firstBuy[it.id] != null ? e(it.name) + ' ' + BZ.fmtTime(Math.round(r.firstBuy[it.id])) : null; }).filter(Boolean).join(', ') + '</p>';
      r.snaps.forEach(function (sn) {
        h += '<p class="dbg-note"><b>' + e(sn.label) + '</b> (' + BZ.fmtTime(Math.round(sn.t)) + '): ' +
          sn.parts.slice(0, 4).map(function (p) { return e(p.name) + ' ' + Math.round(p.share * 100) + '%'; }).join(', ') +
          (sn.items[0] ? ' · top building ' + e(sn.items[0].name) + ' ' + Math.round(sn.items[0].share * 100) + '%' : '') + '</p>';
      });
      if (r.ascs && r.ascs.length > 1) { // [v5] one bar per ascension, with what was left unspent
        var amax = Math.max.apply(null, r.ascs.map(function (a) { return a.sec; }));
        h += '<p class="dbg-note"><b>Ascensions</b> (bar height is the square root of the time, so short ones still show)</p><div class="dbg-runs">' + r.ascs.map(function (a, i) {
          return '<i style="height:' + Math.max(4, Math.sqrt(a.sec / amax) * 100).toFixed(0) + '%" title="Ascension ' + (i + 1) + ': ' + BZ.fmtTime(Math.round(a.sec)) + '"></i>'; }).join('') + '</div>';
        h += '<table class="dbg-table"><tr><th>#</th><th>Time</th><th>Board</th><th>Crystals left</th><th>Rings left</th></tr>' + r.ascs.map(function (a, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + BZ.fmtTime(Math.round(a.sec)) + '</td><td>' + a.slots + '</td><td>' + a.crystals + '</td><td>' + a.rings + '</td></tr>'; }).join('') + '</table>';
      }
      h += r.flags.length ? '<p class="dbg-note dbg-flag">Over 50%: ' + r.flags.map(e).join('; ') + '</p>' : '<p class="dbg-note">No single source over 50%.</p>';
      document.getElementById('dbgSim').innerHTML = h;
    }

    var panel = document.createElement('aside');
    panel.className = 'dbg';
    panel.innerHTML =
      '<button class="dbg-toggle" type="button" data-act="toggle" aria-expanded="true">DEV</button>' +
      '<div class="dbg-body">' +
      '<div class="dbg-head"><b>Developer kit</b><span>Same save as the normal page. Back it up first.</span></div>' +
      '<div class="dbg-read" id="dbgRead"></div>' +
      '<section><h4>Resources</h4><label class="dbg-amt">Amount <input id="dbgAmt" value="1e15" spellcheck="false" autocomplete="off"></label>' +
      CUR.map(function (c) {
        return '<div class="dbg-line"><span>' + c[1] + '</span><button type="button" data-add="' + c[0] + '">Add</button><button type="button" data-set="' + c[0] + '">Set</button></div>';
      }).join('') +
      '<div class="dbg-grid"><button type="button" data-act="bps60">+1 min of bps</button><button type="button" data-act="bps3600">+1 h of bps</button></div></section>' +
      '<section><h4>Resets</h4><div class="dbg-grid">' +
      '<button type="button" data-act="fill">Fill prestige bar</button><button type="button" data-act="p1">Prestige</button>' +
      '<button type="button" data-act="p5">Prestige ×5</button><button type="button" data-act="p25">Prestige to ascend</button>' +
      '<button type="button" data-act="a1">Ascend</button><button type="button" data-act="a5">Ascend ×5</button></div></section>' +
      '<section><h4>Time</h4><div class="dbg-seg" id="dbgSpeed">' +
      [1, 10, 100, 1000].map(function (x) { return '<button type="button" data-speed="' + x + '">' + x + '×</button>'; }).join('') +
      '</div><div class="dbg-grid dbg-4"><button type="button" data-act="skip60">+1m</button><button type="button" data-act="skip600">+10m</button>' +
      '<button type="button" data-act="skip3600">+1h</button><button type="button" data-act="skip86400">+1d</button></div></section>' +
      '<section><h4>Unlocks</h4><div class="dbg-grid">' +
      '<button type="button" data-act="items10">+10 each item</button><button type="button" data-act="items100">+100 each item</button>' +
      '<button type="button" data-act="daniel">Max Daniel</button><button type="button" data-act="ach">All achievements</button>' +
      '<button type="button" data-act="story">All notebook pages</button><button type="button" data-act="golden">Golden benzene</button>' +
      '<button type="button" data-act="calm">Clear takeover</button></div></section>' +
      '<section><h4>v3: scenes, orders, away</h4><div class="dbg-grid">' +
      '<button type="button" data-act="setItems">Set all buildings to Amount</button><button type="button" data-act="stars">Next star for each</button>' +
      '<button type="button" data-act="orderNow">Lab order now</button><button type="button" data-act="orderDone">Finish order</button>' +
      '<button type="button" data-act="orderMiss">Let order run out</button><button type="button" data-act="shard">+1 ring shard</button>' +
      '<button type="button" data-act="away1h">Away card (1 h)</button><button type="button" data-act="away8h">Away card (8 h)</button></div>' +
      '<p class="dbg-note">Scene themes unlock with finished award branches: "All achievements" opens all of them. Ascend keeps a tenth of each building.</p></section>' +
      '<section><h4>v4: upgrades, golden, prestige</h4><div class="dbg-grid">' +
      '<button type="button" data-act="upgAll">Unlock all upgrades</button><button type="button" data-act="upgMax">Buy all upgrades</button>' +
      '<button type="button" data-act="gSextet">Golden: Sextet</button><button type="button" data-act="gFlip">Golden: Kekulé flip</button>' +
      '<button type="button" data-act="gStorm">Golden: Ring storm</button><button type="button" data-act="overflow">3 overflow eyes</button>' +
      '<button type="button" data-act="wave">Reset number waves</button></div></section>' +
      '<section><h4>v4 batch 2: chemistry</h4><div class="dbg-grid">' +
      '<button type="button" data-act="products">Bench products now</button><button type="button" data-act="synthNow">Finish synthesis</button>' +
      '<button type="button" data-act="cardsAll">All chemist cards</button><button type="button" data-act="aroAll">All aromatic rings</button>' +
      '<button type="button" data-act="streak20">Streak 20</button><button type="button" data-act="takeover">Start takeover</button></div></section>' +
      '<section><h4>v4 batch 3: endgame</h4><div class="dbg-grid">' +
      '<button type="button" data-act="circum">Open the outer ring</button><button type="button" data-act="circumFull">Build circumcoronene</button>' +
      '<button type="button" data-act="modNext">Cycle ascension rule</button><button type="button" data-act="modOff">Clear rule</button>' +
      '<button type="button" data-act="nmrNow">Spectrum ready now</button><button type="button" data-act="nmr10">+10 spectra solved</button>' +
      '<button type="button" data-act="choiceReset">Reopen chapter XII choice</button></div></section>' +
      '<section><h4>Balance lab</h4><p class="dbg-note">A bot plays from a fresh save: clicks, smart-buys, prestiges at once, fuses rings. With more than one ascension it also buys Lattice nodes and pandas cheapest first and picks no rule card. Your save is not touched.</p>' +
      '<div class="dbg-line"><span>Clicks per second</span><input id="dbgCps" value="5" inputmode="numeric" style="max-width:60px"></div>' +
      '<div class="dbg-line"><span>Ascensions</span><input id="dbgAsc" value="1" inputmode="numeric" style="max-width:60px"><button type="button" data-act="sim">Run</button></div>' +
      '<div id="dbgSim"></div></section>' +
      '<section><h4>Save</h4><div class="dbg-grid">' +
      '<button type="button" data-act="backup">Back up</button><button type="button" data-act="restore">Restore backup</button>' +
      '<button type="button" data-act="json">Edit state JSON</button></div>' +
      '<textarea id="dbgJson" hidden spellcheck="false"></textarea><button type="button" id="dbgJsonApply" data-act="jsonApply" hidden>Apply JSON</button>' +
      '<p class="dbg-note">Export, import and wipe are in the game\u2019s Settings tab.</p></section>' +
      '</div>';
    document.body.appendChild(panel);

    function setSpeed(x) {
      G.speed = x;
      panel.querySelectorAll('[data-speed]').forEach(function (b) { b.classList.toggle('on', +b.dataset.speed === x); });
      readout();
    }
    function readout() {
      var s = S(), d = G.derived() || E.derive(s), bk = null;
      try { bk = localStorage.getItem(BACKUP); } catch (e) {}
      document.getElementById('dbgRead').innerHTML =
        '<span>bps <b>' + fmt(d.bps) + '</b></span><span>run <b>' + fmt(s.runEarned) + '</b> / ' + fmt(E.prestigeReq(s)) + '</span>' +
        '<span>prestiges <b>' + s.prestigeAsc + '</b> (' + s.prestigeTotal + ' total)</span><span>ascends <b>' + s.ascends + '</b></span>' +
        '<span>molecule <b>' + E.curMol(s).name + '</b></span><span>speed <b>' + G.speed + '×</b></span>' +
        '<span>backup <b>' + (bk ? 'saved' : 'none') + '</b></span>' +
        '<span>stars <b>' + C.items.reduce(function (a, it) { return a + E.starsOf(s.items[it.id] || 0); }, 0) + '</b> / ' + C.items.length * C.stars.length + '</span>' +
        '<span>shards <b>' + s.shards + '</b> / ' + C.orders.shardsPerRing + '</span>' +
        '<span>order <b>' + (s.order.kind ? s.order.kind + ' ' + Math.round(E.orderProgress(s) * 100) + '%' : 'next in ' + BZ.fmtTime(Math.max(0, Math.ceil(s.orderNext - s.time)))) + '</b></span>' +
        '<span>takeover at <b>' + fmt(C.takeover.threshold) + '</b></span>' +
        '<span>ascend keeps <b>' + E.keptOnAscend(s).total + '</b> buildings</span>' +
        '<span>upgrades <b>' + E.upgCount(s) + '</b> / ' + C.items.length * C.upgrades.need.length + '</span>' +
        '<span>overflow eyes <b>' + E.overflowEyes(s) + '</b></span>' +
        '<span>Clar <b>' + E.clarCount(s) + '</b></span><span>cards <b>' + Object.keys(s.cards).length + '</b> / ' + C.cards.length + '</span>' +
        '<span>aromatic <b>' + Object.keys(s.huckel).length + '</b></span><span>streak <b>' + s.streak + '</b></span>';
    }

    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var s = S(), x;
      if (b.dataset.act === 'toggle') {
        var open = !panel.classList.toggle('closed');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        return;
      }
      if (b.dataset.speed) return setSpeed(+b.dataset.speed);
      if (b.dataset.add || b.dataset.set) {
        x = num('dbgAmt');
        if (!(x >= 0) || !isFinite(x)) { G.toast('Debug', 'Type an amount such as 1e15, 250k or 3.5t.', 'danger'); return; }
        var c = CUR.filter(function (c) { return c[0] === (b.dataset.add || b.dataset.set); })[0];
        if (b.dataset.add) c[2](s, x); else c[3](s, x);
        done((b.dataset.add ? 'Added ' : 'Set ') + c[1].toLowerCase() + (b.dataset.add ? ' +' : ' to ') + fmt(x) + '.');
        return;
      }
      if (ACTIONS[b.dataset.act]) ACTIONS[b.dataset.act]();
    });
    setSpeed(1);
    setInterval(readout, 1000);
  }
})();
