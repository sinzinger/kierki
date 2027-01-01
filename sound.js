/* All sound is synthesised, there are no audio files. */
const Sound = (() => {
  let ac, out, on = true, noiseBuf, bed;
  function wake() { if (!on) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .7; out.connect(g); g.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') { // suspended, or 'interrupted' on iPhones after a call or the lock screen
      const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(); ac.resume().catch(() => {}); } } catch { on = false; } }
  function env(v, a, d, at) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d); g.connect(out); return g; }
  function tone(f, d = .3, { type = 'sine', v = .2, to = f, wait = 0, a = .005 } = {}) { const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); o.connect(env(v, a, d, t)); o.start(t); o.stop(t + d + a + .05); }
  function hiss(d = .2, { f = 2000, to = f, q = 1, v = .2, wait = 0, type = 'bandpass', a = .004 } = {}) { const t = ac.currentTime + wait, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d); s.connect(b); b.connect(env(v, a, d, t)); s.start(t, Math.random()); s.stop(t + d + a + .05); }
  const S = {
    card: () => { hiss(.07, { f: 3200, to: 1200, v: .22 }); tone(170, .06, { v: .12, to: 90 }); },
    deal: i => hiss(.05, { f: 2600 + Math.random() * 900, v: .11, wait: i * .035 }),
    sweep: () => hiss(.28, { f: 700, to: 2400, v: .1, a: .08 }),
    tricks: () => { hiss(1, { f: 1400, to: 160, v: .3, type: 'lowpass', a: .15 }); tone(240, .9, { to: 50, v: .2 }); [0, 1, 2, 3].forEach(i => tone(500 + i * 170, .08, { to: 1100 + i * 100, wait: .7 + i * .06, v: .06 })); },
    hearts: () => { [0, .2].forEach(w => tone(78, .22, { to: 38, v: .6, wait: w })); hiss(.3, { f: 900, to: 220, v: .25, wait: .42, type: 'lowpass' }); tone(330, .5, { to: 196, type: 'triangle', v: .12, wait: .42 }); },
    queens: () => { hiss(.35, { f: 5200, to: 7400, v: .1, a: .2 }); for (let i = 0; i < 11; i++) tone(1500 + Math.random() * 3600, .5, { v: .055, wait: .48 + Math.random() * .16 }); hiss(.3, { f: 6000, v: .3, wait: .48, type: 'highpass' }); },
    men: () => { hiss(.09, { f: 5000, v: .55, type: 'highpass' }); hiss(1.5, { f: 480, to: 60, v: .75, type: 'lowpass', wait: .05 }); tone(70, 1, { to: 28, v: .45, wait: .05 }); },
    king: () => { hiss(1.5, { f: 260, to: 1700, v: .5, type: 'lowpass', a: .3 }); tone(55, 1.4, { type: 'sawtooth', v: .15, to: 41 }); for (let i = 0; i < 16; i++) hiss(.03, { f: 3500, v: .2, wait: .3 + Math.random() }); },
    seventh: () => { [0, .14, .28].forEach(w => tone(1900, .03, { type: 'square', v: .09, wait: w })); [220, 277, 415, 554].forEach(f => tone(f, 1.8, { v: .11, wait: .42 })); hiss(.6, { f: 300, to: 60, v: .5, wait: .42, type: 'lowpass' }); },
    robber: () => { for (let i = 0; i < 7; i++) tone(90 + Math.random() * 900, .06, { type: 'square', v: .08, wait: i * .06 }); tone(400, .8, { type: 'sawtooth', to: 30, v: .16, wait: .3 }); hiss(.8, { f: 1800, to: 80, v: .35, wait: .35, type: 'lowpass' }); },
    trump: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, { type: 'triangle', v: .12, wait: i * .055 })),
    slash: () => { hiss(.18, { f: 900, to: 6000, v: .28 }); tone(880, .4, { to: 1760, v: .08, type: 'triangle' }); },
    place: () => { tone(440 + Math.random() * 120, .16, { type: 'triangle', v: .14, to: 660 }); hiss(.05, { f: 2600, v: .16 }); },
    pass: () => { tone(200, .14, { type: 'square', v: .045, to: 150 }); tone(150, .2, { type: 'square', v: .045, to: 110, wait: .13 }); },
    fanfare: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => { tone(f, .3, { type: 'triangle', v: .15, wait: i * .1 }); tone(f / 2, .3, { type: 'sawtooth', v: .03, wait: i * .1 }); }),
    sad: () => [392, 370, 349, 294].forEach((f, i) => tone(f, .4, { type: 'triangle', v: .12, wait: i * .2 })),
    omen: () => { tone(98, .5, { to: 65, v: .3 }); tone(104, .5, { to: 62, v: .2, type: 'triangle' }); },
    tick: () => tone(1500, .025, { type: 'square', v: .03 }),
  };
  const play = (n, ...a) => { if (on && ac && S[n]) try { S[n](...a); } catch {} };
  /* Background music: slow soft chords with a few music-box notes over them, in a large room.
     Only sine waves, so nothing hums or buzzes. Notes are MIDI numbers; each world has its own chords and pace. */
  const TUNE = {
    menu:    { chords: [[57, 64, 69, 72], [53, 60, 69, 72], [55, 62, 67, 71], [52, 59, 67, 71]], scale: [69, 72, 74, 76, 79, 81], bar: 6, notes: 4 },
    tricks:  { chords: [[50, 57, 64, 69], [48, 55, 64, 67], [46, 53, 62, 69], [48, 55, 62, 67]], scale: [74, 76, 79, 81, 84, 86], bar: 7, notes: 5 },
    hearts:  { chords: [[57, 60, 64, 71], [53, 60, 64, 69], [50, 57, 65, 69], [52, 59, 64, 68]], scale: [69, 71, 72, 76, 77, 81], bar: 6.5, notes: 3 },
    queens:  { chords: [[52, 59, 66, 71], [48, 59, 64, 67], [55, 62, 66, 71], [50, 57, 66, 69]], scale: [79, 83, 86, 88, 90, 91], bar: 7.5, notes: 5 },
    men:     { chords: [[50, 57, 62, 65], [46, 58, 62, 65], [55, 58, 62, 67], [57, 61, 64, 69]], scale: [69, 70, 74, 77, 79, 81], bar: 6.5, notes: 3 },
    king:    { chords: [[52, 59, 64, 67], [53, 60, 64, 69], [50, 57, 65, 69], [52, 59, 64, 68]], scale: [71, 72, 76, 77, 79, 83], bar: 6, notes: 4 },
    seventh: { chords: [[55, 62, 67, 71], [52, 59, 67, 71], [48, 60, 64, 67], [50, 57, 62, 66]], scale: [74, 76, 79, 81, 83, 86], bar: 6, notes: 8, even: true },
    robber:  { chords: [[49, 56, 64, 68], [45, 57, 61, 64], [54, 57, 61, 66], [56, 60, 63, 68]], scale: [68, 71, 73, 75, 76, 80], bar: 6, notes: 4 },
    trump:   { chords: [[48, 55, 64, 67], [53, 57, 60, 69], [45, 57, 60, 64], [55, 59, 62, 67]], scale: [72, 74, 76, 79, 81, 84], bar: 5, notes: 6 },
    lottery: { chords: [[53, 60, 65, 69], [50, 57, 65, 69], [46, 58, 62, 65], [48, 55, 64, 67]], scale: [77, 79, 81, 84, 86, 89], bar: 4.8, notes: 6, even: true },
  };
  let music = true, room, tuneName = 'menu';
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function makeRoom() { // soft echo: decaying noise with the harsh top taken off
    const n = ac.sampleRate * 3 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .22; d[i] = y * (1 - i / n) ** 3; } }
    room = ac.createConvolver(); room.buffer = b; room.connect(out);
  }
  function soft(bus, note, at, rise, fall, v, pan) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz(note); o.detune.value = Math.random() * 6 - 3;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + rise); g.gain.setTargetAtTime(0, at + rise, fall / 4); o.connect(g);
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(bus); } else g.connect(bus);
    o.start(at); o.stop(at + rise + fall * 1.6);
  }
  function bar(b) { // one chord and its melody
    const t = TUNE[b.name], at = b.next, last = t.scale.length - 1;
    t.chords[b.n++ % 4].forEach((n, i) => { soft(b.g, n, at + i * .12, t.bar * .42, t.bar * .8, i ? .05 : .065, i * .3 - .45); });
    for (let i = 0; i < t.notes; i++) {
      if (!t.even && Math.random() < .3) continue;
      b.step = Math.min(last, Math.max(0, b.step + [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0]));
      const when = at + (i + (t.even ? 0 : Math.random() * .25)) * t.bar / t.notes, n = t.scale[b.step], v = .035 + Math.random() * .025, pan = Math.random() * 1.2 - .6;
      soft(b.g, n, when, .012, 1.6, v, pan); soft(b.g, n + 12, when, .008, .7, v * .22, pan);
    }
    b.next += t.bar;
  }
  const fill = until => { while (bed && bed.next < until) bar(bed); };
  function ambience(name = tuneName) {
    tuneName = name; if (bed && bed.name === name && on && music) return; // same round, let it play on
    if (bed) { const b = bed; bed = null; clearInterval(b.timer); b.g.gain.setTargetAtTime(0, ac.currentTime, .5); setTimeout(() => b.g.disconnect(), 3500); }
    if (!on || !music || !ac) return; if (!room) makeRoom();
    const g = ac.createGain(), wet = ac.createGain(); g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(1, ac.currentTime + 2.5); wet.gain.value = .5; g.connect(out); g.connect(wet); wet.connect(room);
    bed = { name, g, n: 0, step: 2, next: ac.currentTime + .15 }; bed.timer = setInterval(() => fill(ac.currentTime + 2.5), 500); fill(ac.currentTime + 2.5);
  }
  document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });
  return { play, wake, ambience, get on() { return on; }, fill, set(v) { on = v; if (v) wake(); ambience(); }, setMusic(v) { music = v; ambience(); } };
})();
