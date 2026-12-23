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
      (list || []).forEach(function (r) {
        if (r && r.id === 'music') { music.bytes = r.data; music.type = r.type || ''; music.meta = { name: r.name, size: r.size, dur: r.dur }; }
        else if (r && r.id && evDef(r.id)) { meta[r.id] = { name: r.name, size: r.size, dur: r.dur }; raw[r.id] = r.data; }
      });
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
  var PM = 1;   // pitch spread for the built-in sound being played (1 = none)
  function tone(out, t, type, f0, f1, dur, peak, a) {
    var o = ctx.createOscillator(), g = env(t, peak, a || 0.005, dur);
    f0 *= PM; f1 = f1 ? f1 * PM : f1;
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
    tick: function (out, t) { return tone(out, t, 'sine', 1250, 1000, 0.035, 0.18, 0.002); },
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
    fuse: function (out, t, o) {   // [v6 batch 2] the molecule plays its own chord (its Hückel levels), lowest first
      hiss(out, t, 0.2, 'bandpass', 900, 0.8, 0.12);
      var fr = o && o.chord && o.chord.freqs.length ? o.chord.freqs : [523, 784], e = t;
      fr.forEach(function (f, i) { e = tone(out, t + 0.1 + i * K.chord.step, 'triangle', f, f, 0.55, 0.2 / Math.sqrt(1 + i * 0.3), 0.01); });
      return e;
    },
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
    var t = ctx.currentTime + 0.005, out = ctx.createGain(), end, sp = +sn.p[id] || 0, pm = sp ? 1 + (Math.random() * 2 - 1) * sp : 1;
    out.connect(ctx.destination);
    if (src === 'file' && bufs[id]) {
      var w = window1(bufs[id].duration, sn.ts[id], sn.te[id]), s = ctx.createBufferSource();
      s.buffer = bufs[id]; s.playbackRate.value = pm; out.gain.value = lv; s.connect(out); s.start(t, w.start, w.dur); end = t + w.dur / pm;
    } else {
      out.gain.value = lv; PM = pm; try { end = SYN[id](out, t, o); } finally { PM = 1; }
    }
    if (evDef(id).group === 'big') duckMusic();
    live[id] = (live[id] || 0) + 1;
    setTimeout(function () { live[id]--; try { out.disconnect(); } catch (e) {} }, Math.max(50, (end - t) * 1000 + 80));
    return true;
  }

  // the part of a file that plays: from start to end (0 = the end of the file), at most maxSec long
  function window1(dur, ts, te) {
    var a = Math.max(0, Math.min(+ts || 0, dur)), b = +te > a ? Math.min(+te, dur) : dur;
    return { start: a, dur: Math.max(0.01, Math.min(b - a, K.maxSec)) };
  }

  /* ---------- molecule chords (Hückel) ---------- */
  // eigenvalues of a symmetric matrix (cyclic Jacobi), largest first
  function eigSym(A) {
    var n = A.length, a = A.map(function (r) { return r.slice(); });
    for (var sweep = 0; sweep < 60; sweep++) {
      var off = 0;
      for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
      if (off < 1e-20) break;
      for (var p = 0; p < n; p++) for (var q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-14) continue;
        var th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), sn = t * c;
        for (var k = 0; k < n; k++) { var akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - sn * akq; a[k][q] = sn * akp + c * akq; }
        for (k = 0; k < n; k++) { var apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - sn * aqk; a[q][k] = sn * apk + c * aqk; }
      }
    }
    return a.map(function (r, i) { return r[i]; }).sort(function (x, y) { return y - x; });
  }
  var NAMES = 'C C# D D# E F F# G G# A A# B'.split(' '), chordCache = {};
  // the chord of a molecule on the board: slots = fused hexagons, aza = [slot, corner] N positions
  function chord(slots, aza) {
    var key = slots.slice().sort(function (x, y) { return x - y; }).join(',') + '|' + JSON.stringify(aza || []);
    if (chordCache[key]) return chordCache[key];
    var Art = BZ.Art; if (!Art || !Art.geometry) return null;
    var g = Art.geometry(slots, 30), V = Object.keys(g.V).sort(), idx = {}, n = V.length, H = 0;
    V.forEach(function (v, i) { idx[v] = i; });
    var A = []; for (var i = 0; i < n; i++) { A.push([]); for (var j = 0; j < n; j++) A[i].push(0); }
    V.forEach(function (v) { var nb = Object.keys(g.V[v]); if (nb.length === 2) H++; nb.forEach(function (w) { A[idx[v]][idx[w]] = 1; }); });
    (aza || []).forEach(function (a) { var p = Art.hexVerts(Art.slotHex(a[0]), 30)[a[1]]; if (!p) return; var k = Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100); if (idx[k] != null) A[idx[k]][idx[k]] = K.chord.hN; });
    var x = eigSym(A), occ = 0; for (i = 0; i < Math.floor(n / 2); i++) occ += x[i];
    var lv = [], notes = [], freqs = [], Q = K.chord;
    x.forEach(function (v) { if (v > 1e-6) { var r = Math.round(v * 1000) / 1000; if (lv.indexOf(r) < 0) lv.push(r); } });
    lv.forEach(function (v) {
      var st = Math.round((3 - v) * Q.semis), oc = Math.floor(st / 12), sm = st - 12 * oc, best = Q.scale[0];
      Q.scale.forEach(function (sc) { if (Math.abs(sc - sm) < Math.abs(best - sm)) best = sc; });
      var m = Q.base + 12 * oc + best, nm = NAMES[m % 12] + (Math.floor(m / 12) - 1);
      if (notes.indexOf(nm) < 0 && notes.length < Q.max) { notes.push(nm); freqs.push(440 * Math.pow(2, (m - 69) / 12)); }
    });
    return (chordCache[key] = { C: n, H: H, x: lv, piEnergy: 2 * occ, notes: notes, freqs: freqs });
  }

  /* ---------- music: one looping file of your own ---------- */
  var music = { el: null, node: null, gain: null, url: '', meta: null, bytes: null, type: '' };
  function musicLevel() { return S ? (+S.settings.snd.all || 0) * (+S.settings.snd.music || 0) : 0; }
  function musicWire() {
    if (!music.bytes || !root.document) return null;
    if (!music.el) {
      music.url = root.URL.createObjectURL(new root.Blob([music.bytes], { type: music.type || 'audio/mpeg' }));
      music.el = root.document.createElement('audio'); music.el.loop = true; music.el.preload = 'auto'; music.el.src = music.url;
    }
    if (ensure() && !music.node) {
      try { music.node = ctx.createMediaElementSource(music.el); music.gain = ctx.createGain(); music.node.connect(music.gain); music.gain.connect(ctx.destination); } catch (e) { music.node = null; }
    }
    musicVolume();
    return music.el;
  }
  function musicVolume() {
    var v = musicLevel();
    if (music.gain) { music.gain.gain.cancelScheduledValues(ctx.currentTime); music.gain.gain.setValueAtTime(v, ctx.currentTime); if (music.el) music.el.volume = 1; }
    else if (music.el) music.el.volume = Math.max(0, Math.min(1, v));
  }
  function duckMusic() {
    if (!music.gain || !music.el || music.el.paused) return;
    var v = musicLevel(), t = ctx.currentTime, g = music.gain.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(v * K.duck, t); g.linearRampToValueAtTime(v, t + K.duckSec);
  }
  // start or stop the music to match the settings (call it from a tap: browsers only start audio then)
  function musicSync() {
    var want = !!(S && S.settings.sound && S.settings.snd.musicOn && music.bytes) && !(root.document && root.document.hidden);
    if (!want) { if (music.el && !music.el.paused) music.el.pause(); return false; }
    var el = musicWire(); if (!el) return false;
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    if (el.paused) { var pr = el.play(); if (pr && pr.catch) pr.catch(function () {}); }
    return true;
  }
  function musicReset() { if (music.el) { music.el.pause(); music.el.removeAttribute('src'); try { music.el.load(); } catch (e) {} } if (music.url) root.URL.revokeObjectURL(music.url); if (music.node) { try { music.node.disconnect(); } catch (e) {} } music = { el: null, node: null, gain: null, url: '', meta: null, bytes: null, type: '' }; }
  function setMusic(file) {
    var ext = extOf(file.name);
    if (K.types.indexOf(ext) < 0 && !/^audio\//.test(file.type || '')) return Promise.reject(new Error('type'));
    if (file.size > K.musicMB * MB) return Promise.reject(new Error('musicSize'));
    var read = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (ok, no) { var r = new root.FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r.readAsArrayBuffer(file); });
    return read.then(function (b) {
      // a quick test: can this browser play it? (an audio element reads only the start)
      return canPlay(b, file.type).then(function (dur) {
        var rec = { id: 'music', name: file.name, size: file.size, dur: dur, type: file.type, data: b };
        return run('readwrite', function (st) { st.put(rec, 'music'); }).then(function () {
          musicReset(); music.bytes = b; music.type = file.type; music.meta = { name: rec.name, size: rec.size, dur: dur };
          S.settings.snd.musicOn = true; return music.meta;
        }, function () { throw new Error('store'); });
      });
    });
  }
  function canPlay(bytes, type) {
    return new Promise(function (ok, bad) {
      if (!root.document) return bad(new Error('audio'));
      var url = root.URL.createObjectURL(new root.Blob([bytes], { type: type || 'audio/mpeg' })), el = root.document.createElement('audio'), done = false;
      var fin = function (good) { if (done) return; done = true; var d = el.duration; root.URL.revokeObjectURL(url); good ? ok(isFinite(d) ? d : 0) : bad(new Error('decode')); };
      el.preload = 'metadata'; el.onloadedmetadata = function () { fin(true); }; el.onerror = function () { fin(false); };
      setTimeout(function () { fin(false); }, 8000);
      el.src = url;
    });
  }
  function clearMusic() { musicReset(); if (S) S.settings.snd.musicOn = false; return run('readwrite', function (st) { st.delete('music'); }).catch(function () {}); }

  /* ---------- record a sound with the microphone ---------- */
  // -> { done: Promise of a File, stop() }; stops by itself after recSec
  function record() {
    var md = root.navigator && root.navigator.mediaDevices;
    if (!md || !md.getUserMedia || !root.MediaRecorder) return { done: Promise.reject(new Error('mic')), stop: function () {} };
    var rec = null, stopNow = false, timer = 0;
    var done = md.getUserMedia({ audio: true }).then(function (stream) {
      return new Promise(function (ok, bad) {
        var parts = [];
        try { rec = new root.MediaRecorder(stream); } catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); return bad(new Error('mic')); }
        rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
        rec.onstop = function () {
          clearTimeout(timer); stream.getTracks().forEach(function (t) { t.stop(); });
          var type = (rec.mimeType || (parts[0] && parts[0].type) || 'audio/webm').split(';')[0], ext = /mp4|m4a|aac/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm';
          var blob = new root.Blob(parts, { type: type });
          if (!blob.size) return bad(new Error('mic'));
          var f; try { f = new root.File([blob], 'recording.' + ext, { type: type }); } catch (e) { f = blob; f.name = 'recording.' + ext; }
          ok(f);
        };
        rec.start();
        timer = setTimeout(function () { if (rec.state !== 'inactive') rec.stop(); }, K.recSec * 1000);
        if (stopNow) rec.stop();
      });
    }, function () { throw new Error('mic'); });
    return { done: done, stop: function () { stopNow = true; if (rec && rec.state !== 'inactive') rec.stop(); } };
  }

  /* ---------- sound pack: every file of yours and the settings in one file ---------- */
  function b64(buf) { var u = new Uint8Array(buf), out = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) out += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return root.btoa(out); }
  function unb64(s) { var bin = root.atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function exportPack() {
    return run('readonly', function (st) { return st.getAll(); }).then(function (list) {
      var files = {};
      (list || []).forEach(function (r) { if (r && r.id && (evDef(r.id) || r.id === 'music')) files[r.id] = { name: r.name, type: r.type || '', data: b64(r.data) }; });
      return JSON.stringify({ format: 'benzene-clicker-sounds', v: 1, snd: S.settings.snd, files: files });
    });
  }
  // -> Promise of { files, skipped }: settings first, then each file through the same checks as adding it by hand
  function importPack(text) {
    var o; try { o = JSON.parse(text); } catch (e) { return Promise.reject(new Error('pack')); }
    if (!o || o.format !== 'benzene-clicker-sounds' || typeof o.files !== 'object') return Promise.reject(new Error('pack'));
    var sn = S.settings.snd, c01 = function (x, d) { x = +x; return isFinite(x) ? Math.max(0, Math.min(1, x)) : d; }, src = o.snd || {};
    sn.all = c01(src.all, sn.all); sn.music = c01(src.music, sn.music);
    K.groups.forEach(function (g) { if (src.g) sn.g[g.id] = c01(src.g[g.id], sn.g[g.id]); });
    K.events.forEach(function (e) {
      if (src.v) sn.v[e.id] = c01(src.v[e.id], sn.v[e.id]);
      if (src.p) sn.p[e.id] = Math.min(K.pitchMax, c01(src.p[e.id], sn.p[e.id]));
      if (src.ts) sn.ts[e.id] = Math.min(K.maxSec, Math.max(0, +src.ts[e.id] || 0));
      if (src.te) sn.te[e.id] = Math.min(K.maxSec, Math.max(0, +src.te[e.id] || 0));
      if (src.src && (src.src[e.id] === 'built' || src.src[e.id] === 'off')) sn.src[e.id] = src.src[e.id];
    });
    var ids = Object.keys(o.files), n = 0, skipped = [], chain = Promise.resolve();
    ids.forEach(function (id) {
      chain = chain.then(function () {
        var f = o.files[id]; if (!f || typeof f.data !== 'string') { skipped.push(id); return; }
        var file; try { file = new root.File([unb64(f.data)], String(f.name || id), { type: String(f.type || '') }); } catch (e) { skipped.push(id); return; }
        var p = id === 'music' ? setMusic(file) : evDef(id) ? setFile(id, file) : Promise.reject(new Error('event'));
        return p.then(function () { n++; if (id !== 'music' && src.src && src.src[id] !== 'file') sn.src[id] = src.src[id] === 'off' ? 'off' : 'built'; }, function () { skipped.push(id); });
      });
    });
    return chain.then(function () { return { files: n, skipped: skipped }; });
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
        var rec = { id: id, name: file.name, size: file.size, dur: buf.duration, type: file.type || '', data: bytes };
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
    bufs = {}; meta = {}; raw = {}; musicReset();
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
        if (root.document.hidden && music.el && !music.el.paused) music.el.pause(); else if (!root.document.hidden && music.el) musicSync();
      });
    }
  }
  function setState(state) { S = state; }

  BZ.Sound = { init: init, setState: setState, play: play, unlock: unlock, setFile: setFile, clearFile: clearFile, resetAll: resetAll,
    info: info, usage: usage, level: level, check: check, evDef: evDef, loaded: function () { return loaded || Promise.resolve(); },
    ready: function (id) { return !!bufs[id]; }, built: Object.keys(SYN), buffer: function (id) { return bufs[id] || null; },
    chord: chord, eigSym: eigSym, window: window1, setMusic: setMusic, clearMusic: clearMusic, musicInfo: function () { return music.meta; },
    musicSync: musicSync, musicVolume: musicVolume, musicPlaying: function () { return !!(music.el && !music.el.paused); }, record: record, exportPack: exportPack, importPack: importPack };
})(typeof window !== 'undefined' ? window : globalThis);
