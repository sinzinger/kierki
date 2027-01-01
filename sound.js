/* All sound is synthesised, there are no audio files. */
const Sound = (() => {
  let ac, out, on = true, noiseBuf, bed;
  function wake() { if (!on) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .7; out.connect(g); g.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch { on = false; } }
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
  // A quiet bed of filtered noise and two notes for each world.
  const BED = { tricks: [320, 65, 98], hearts: [160, 49, 73], queens: [2600, 220, 330], men: [260, 55, 82], king: [420, 41, 62], seventh: [900, 110, 165], robber: [200, 46, 69], trump: [700, 131, 196], lottery: [900, 147, 220], menu: [500, 98, 147] };
  let bedName = 'menu';
  function ambience(name = bedName) {
    bedName = name; if (bed) { const b = bed; bed = null; try { b.g.gain.setTargetAtTime(.0001, ac.currentTime, .4); b.n.forEach(x => x.stop(ac.currentTime + 2)); } catch {} }
    if (!on || !ac) return; const [f, a, b] = BED[name], g = ac.createGain(); g.gain.value = .0001; g.gain.setTargetAtTime(.05, ac.currentTime, 1.2); g.connect(out);
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; s.connect(q); q.connect(g); s.start();
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .11; lg.gain.value = f * .5; lfo.connect(lg); lg.connect(q.frequency); lfo.start();
    const os = [a, b].map(h => { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = h; o.connect(g); o.start(); return o; }); bed = { g, n: [s, lfo, ...os] };
  }
  return { play, wake, ambience, get on() { return on; }, set(v) { on = v; if (v) { wake(); ambience(); } else if (ac) ambience(); } };
})();
