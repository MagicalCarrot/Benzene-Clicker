/* Benzene Clicker v6: sound. Built-in sounds are made here with the Web Audio API (no audio files, nothing to
 * download, no licence to check). Your own files are kept in IndexedDB on this device only; the save holds just the
 * volumes and which source each event uses (settings.snd). Numbers and the event list are in config.js (sound). */
(function (root) {
  'use strict';
  var BZ = root.BZ || (root.BZ = {}), C = BZ.CONFIG, K = C.sound;
  var S = null;                  // the game state (set by init)
  var ctx = null, noise = null;  // AudioContext, made on the first tap or key press (browsers only allow sound after one)
  var bufs = {}, meta = {}, raw = {}, live = {}, last = {};
  var DBN = 'bz-sounds', ST = 'files', persistAsked = false, loaded = null, woke = false;
  var MB = 1024 * 1024;

  function evDef(id) { for (var i = 0; i < K.events.length; i++) if (K.events[i].id === id) return K.events[i]; return null; }
  // loudness of one event: event slider x group slider x All sound
  function level(sn, id) { var e = evDef(id); if (!e || !sn) return 0; return (+sn.all || 0) * (+sn.g[e.group] || 0) * (+sn.v[id] || 0); }
  function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
  // can this file be added? (before it is read) -> '' or an error code
  function check(file, usedOther) {
    var ext = extOf(file.name);
    if (K.types.indexOf(ext) < 0 && !/^audio\//.test(file.type || '')) return 'type';
    if (file.size > K.maxFileMB * MB) return 'size';
    if (usedOther + file.size > K.totalMB * MB) return 'total';
    return '';
  }
  function usage() { var n = 0, b = 0; for (var k in meta) { n++; b += meta[k].size; } return { files: n, bytes: b }; }

  /* ---------- IndexedDB ---------- */
  function db() {
    return new Promise(function (ok, bad) {
      if (!root.indexedDB) return bad(new Error('no IndexedDB'));
      var r = root.indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { bad(r.error); };
    });
  }
  function run(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, bad) {
        var t = d.transaction(ST, mode), st = t.objectStore(ST), out = fn(st);
        t.oncomplete = function () { d.close(); ok(out && 'result' in out ? out.result : undefined); };
        t.onerror = t.onabort = function () { d.close(); bad(t.error || new Error('IndexedDB')); };
      });
    });
  }
  function loadAll() {
    if (loaded) return loaded;
    loaded = run('readonly', function (st) { var all = st.getAll ? st.getAll() : null; return all; }).then(function (list) {
      (list || []).forEach(function (r) { if (r && r.id && evDef(r.id)) { meta[r.id] = { name: r.name, size: r.size, dur: r.dur }; raw[r.id] = r.data; } });
      decodeWaiting();
    }).catch(function () { /* no storage here: built-in sounds only */ });
    return loaded;
  }

  /* ---------- audio ---------- */
  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    var n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    noise = b;
    decodeWaiting();
    return ctx;
  }
  function decode(bytes) {
    return new Promise(function (ok, bad) {
      try { var p = ctx.decodeAudioData(bytes.slice(0), ok, bad); if (p && p.then) p.then(ok, bad); } catch (e) { bad(e); }
    });
  }
  function decodeWaiting() {
    if (!ctx) return;
    Object.keys(raw).forEach(function (id) {
      var bytes = raw[id]; delete raw[id];
      decode(bytes).then(function (buf) { bufs[id] = buf; }, function () { /* this browser can't play it: built-in plays instead */ });
    });
  }
  // the first tap or key press: make (or wake) the audio context
  function unlock() {
    if (!S || !S.settings.sound) return;
    if (!ensure()) return;
    if (ctx.state === 'suspended' && !(root.document && root.document.hidden)) { try { ctx.resume(); } catch (e) {} }
    woke = true;
  }

  // building blocks for the built-in sounds; every one ends within its own duration
  function env(t, peak, a, dur) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return g;
  }
  function tone(out, t, type, f0, f1, dur, peak, a) {
    var o = ctx.createOscillator(), g = env(t, peak, a || 0.005, dur);
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
    return t + dur;
  }
  function hiss(out, t, dur, type, f, q, peak) {
    var s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = env(t, peak, 0.005, dur);
    s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    return t + dur;
  }
  function run1(out, t, freqs, step, type, dur, peak) { var e = t; freqs.forEach(function (f, i) { e = tone(out, t + i * step, type, f, f, dur, peak); }); return e; }
  function bell(out, t, f, dur, peak) { tone(out, t, 'sine', f, f, dur, peak, 0.004); tone(out, t, 'sine', f * 2.76, f * 2.76, dur * 0.5, peak * 0.35, 0.004); return tone(out, t, 'sine', f * 5.4, f * 5.4, dur * 0.25, peak * 0.15, 0.003); }
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function semis(f, s) { return f * Math.pow(2, s / 12); }
  // each returns the time it ends; o.n is an optional number (e.g. the streak length)
  var SYN = {
    click: function (out, t) { var j = 1 + (Math.random() - 0.5) * 0.06; tone(out, t, 'sine', 1800 * j, 1650 * j, 0.07, 0.35); return tone(out, t, 'triangle', 2900 * j, 2700 * j, 0.04, 0.08); },
    res: function (out, t) { tone(out, t, 'sine', 2200, 2150, 0.12, 0.35); return tone(out, t, 'sine', 3300, 3250, 0.08, 0.12); },
    beat: function (out, t, o) { var f = semis(660, PENTA[Math.min(PENTA.length - 1, Math.max(0, ((o && o.n) || 2) - 2))]); tone(out, t, 'triangle', f, f, 0.16, 0.3); return tone(out, t, 'sine', f * 2, f * 2, 0.08, 0.08); },
    streakLost: function (out, t) { return tone(out, t, 'sine', 520, 300, 0.2, 0.3); },
    buy: function (out, t) { return tone(out, t, 'sine', 520, 1150, 0.09, 0.35, 0.003); },
    milestone: function (out, t) { return run1(out, t, [880, 1320], 0.07, 'triangle', 0.12, 0.3); },
    upgrade: function (out, t) { return run1(out, t, [1047, 1319, 1568], 0.045, 'sine', 0.1, 0.25); },
    poor: function (out, t) { return tone(out, t, 'square', 170, 150, 0.09, 0.07); },
    goldSpawn: function (out, t) { tone(out, t, 'sine', 1568, 1568, 0.7, 0.18, 0.02); return tone(out, t + 0.05, 'sine', 2093, 2093, 0.65, 0.12, 0.02); },
    gold: function (out, t) { return run1(out, t, [1319, 1760, 2637], 0.05, 'sine', 0.22, 0.25); },
    ach: function (out, t) { return run1(out, t, [784, 988, 1175, 1568], 0.08, 'triangle', 0.3, 0.25); },
    page: function (out, t) { hiss(out, t, 0.08, 'bandpass', 3200, 1.2, 0.25); return hiss(out, t + 0.07, 0.1, 'bandpass', 2400, 1, 0.18); },
    order: function (out, t) { return run1(out, t, [1175, 1568], 0.12, 'sine', 0.35, 0.25); },
    reaction: function (out, t) { var e = t; for (var i = 0; i < 6; i++) { var f = 380 + Math.random() * 520; e = tone(out, t + i * 0.06 + Math.random() * 0.03, 'sine', f, f * 1.6, 0.06, 0.22); } return e; },
    right: function (out, t) { return run1(out, t, [988, 1319], 0.09, 'triangle', 0.22, 0.28); },
    dye: function (out, t) { [659, 831, 988].forEach(function (f) { tone(out, t, 'triangle', f, f, 0.6, 0.12, 0.02); }); return t + 0.6; },
    synth: function (out, t) { return bell(out, t, 523, 1.2, 0.3); },
    fuse: function (out, t) { hiss(out, t, 0.25, 'bandpass', 900, 0.8, 0.15); return run1(out, t + 0.12, [523, 784], 0.08, 'triangle', 0.35, 0.22); },
    prestige: function (out, t) { return run1(out, t, [523, 659, 784, 1047, 1319], 0.07, 'triangle', 0.4, 0.22); },
    ascend: function (out, t) { bell(out, t, 262, 2, 0.35); return run1(out, t + 0.15, [1047, 1319, 1568, 2093], 0.12, 'sine', 0.5, 0.08); },
    tile: function (out, t) { [131, 196, 262, 330].forEach(function (f) { tone(out, t, 'triangle', f, f, 1.6, 0.14, 0.12); }); return t + 1.6; },
    takeover: function (out, t) { var e = t; for (var i = 0; i < 4; i++) e = tone(out, t + i * 0.2, 'square', i % 2 ? 660 : 880, i % 2 ? 660 : 880, 0.18, 0.08, 0.01); return e; },
    destroy: function (out, t) { hiss(out, t, 0.3, 'lowpass', 800, 0.7, 0.4); return tone(out, t, 'sine', 120, 50, 0.3, 0.4); },
    wrong: function (out, t) { return tone(out, t, 'sawtooth', 220, 140, 0.18, 0.12); }
  };

  // play one event (o: {n} for the beat, {force: true} for a preview that ignores the gap and the off switch)
  function play(id, o) {
    o = o || {};
    if (!S || !evDef(id)) return false;
    if (!o.force && !S.settings.sound) return false;
    var sn = S.settings.snd, src = o.src || sn.src[id];
    if (src === 'off' && !o.force) return false;
    var lv = level(sn, id);
    if (lv <= 0) return false;
    if (root.document && root.document.hidden) return false;
    if (o.force) woke = true;          // a preview button is a tap
    if (!woke || !ensure()) return false;   // nothing before the first tap, so sounds never pile up and play all at once
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    var now = Date.now();
    if (!o.force && last[id] && now - last[id] < K.gapMs) return false;
    if ((live[id] || 0) >= K.voices) return false;
    last[id] = now;
    var t = ctx.currentTime + 0.005, out = ctx.createGain(), end;
    out.connect(ctx.destination);
    if (src === 'file' && bufs[id]) {
      var s = ctx.createBufferSource(), dur = Math.min(bufs[id].duration, K.maxSec);
      s.buffer = bufs[id]; out.gain.value = lv; s.connect(out); s.start(t, 0, dur); end = t + dur;
    } else {
      out.gain.value = lv; end = SYN[id](out, t, o);
    }
    live[id] = (live[id] || 0) + 1;
    setTimeout(function () { live[id]--; try { out.disconnect(); } catch (e) {} }, Math.max(50, (end - t) * 1000 + 80));
    return true;
  }

  // add your own file for one event -> Promise of {name, size, dur}; rejects with Error(code): type, size, total, decode, store, audio
  function setFile(id, file) {
    if (!evDef(id)) return Promise.reject(new Error('event'));
    var used = usage().bytes - (meta[id] ? meta[id].size : 0), bad = check(file, used);
    if (bad) return Promise.reject(new Error(bad));
    if (!ensure()) return Promise.reject(new Error('audio'));
    var read = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (ok, no) { var r = new root.FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r.readAsArrayBuffer(file); });
    var bytes;
    return read.then(function (b) { bytes = b; return decode(b); }, function () { throw new Error('decode'); })
      .then(function (buf) {
        var rec = { id: id, name: file.name, size: file.size, dur: buf.duration, data: bytes };
        return run('readwrite', function (st) { st.put(rec, id); }).then(function () {
          bufs[id] = buf; meta[id] = { name: rec.name, size: rec.size, dur: rec.dur };
          S.settings.snd.src[id] = 'file';
          if (!persistAsked && root.navigator && root.navigator.storage && root.navigator.storage.persist) { persistAsked = true; try { root.navigator.storage.persist(); } catch (e) {} }
          return meta[id];
        }, function () { throw new Error('store'); });
      }, function (e) { throw e && /^(store)$/.test(e.message) ? e : new Error('decode'); });
  }
  function clearFile(id) {
    delete bufs[id]; delete meta[id]; delete raw[id];
    if (S && S.settings.snd.src[id] === 'file') S.settings.snd.src[id] = 'built';
    return run('readwrite', function (st) { st.delete(id); }).catch(function () {});
  }
  function resetAll() {
    bufs = {}; meta = {}; raw = {};
    if (S) S.settings.snd = BZ.Engine.soundDefaults();
    return run('readwrite', function (st) { st.clear(); }).catch(function () {});
  }
  function info(id) { return meta[id] || null; }

  function init(state) {
    S = state;
    loadAll();
    if (root.document && !init.done) {
      init.done = true;
      var go = function () { unlock(); };
      root.addEventListener('pointerdown', go, true);
      root.addEventListener('keydown', go, true);
      root.document.addEventListener('visibilitychange', function () {
        if (!ctx) return;
        try { if (root.document.hidden) ctx.suspend(); else if (S && S.settings.sound) ctx.resume(); } catch (e) {}
      });
    }
  }
  function setState(state) { S = state; }

  BZ.Sound = { init: init, setState: setState, play: play, unlock: unlock, setFile: setFile, clearFile: clearFile, resetAll: resetAll,
    info: info, usage: usage, level: level, check: check, evDef: evDef, loaded: function () { return loaded || Promise.resolve(); },
    ready: function (id) { return !!bufs[id]; }, built: Object.keys(SYN) };
})(typeof window !== 'undefined' ? window : globalThis);
