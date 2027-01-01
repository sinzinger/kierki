/* Effects layer above the table: particles, plus set pieces that destroy or carry off the cards of a trick. */
const FX = (() => {
  let cv, g, W = 0, H = 0, still = false, live = false; const P = [], A = []; let hazards = [], ambientKind = '', cap = 900;
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), TAU = Math.PI * 2;
  const pick = a => a[(Math.random() * a.length) | 0], cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = k => k * k * (3 - 2 * k);
  const glows = {};
  function glow(col) { // soft light, painted once per colour
    if (glows[col]) return glows[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff'); r.addColorStop(.18, col); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return glows[col] = c;
  }
  function init(canvas, reduced) { cv = canvas; g = cv.getContext('2d'); still = reduced; cap = reduced ? 90 : 900; resize(); }
  function resize() { if (!cv) return; const d = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  const add = o => { if (P.length < cap) P.push({ vx: 0, vy: 0, g: 0, drag: .99, life: 1, age: 0, size: 4, rot: rnd(TAU), vr: rnd(-6, 6), k: 'glow', c: '#fff', ...o }); };
  const act = (dur, draw, wait = 0) => new Promise(done => A.push({ t: -wait, dur, draw, done }));

  // Particle recipes
  const R = {
    ember: (x, y, s = 1) => add({ x, y, vx: rnd(-50, 50) * s, vy: rnd(-190, -40) * s, g: -60, drag: .97, life: rnd(.5, 1.3), size: rnd(3, 9), c: pick(['#ff5a1a', '#ff9a2a', '#ffd257']) }),
    smoke: (x, y) => add({ k: 'smoke', x, y, vx: rnd(-20, 20), vy: rnd(-70, -30), life: rnd(.8, 1.6), size: rnd(10, 26), c: '#1a1210' }),
    spark: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(80, 420) * s; add({ k: 'streak', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, drag: .95, life: rnd(.2, .7), size: 2, c: pick(['#fff', '#b9ccff', '#ffe45c']) }); },
    heart: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(40, 330) * s; add({ k: 'suit', s: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 240, drag: .96, life: rnd(.6, 1.5), size: rnd(8, 24), c: pick(['#ff2b48', '#d10f2f', '#ff7a88', '#8d0820']) }); },
    drop: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(60, 360) * s; add({ k: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 700, drag: .985, life: rnd(.5, 1.1), size: rnd(2, 6), c: pick(['#e3132f', '#a30a20']) }); },
    ice: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(60, 380) * s; add({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 500, drag: .98, life: rnd(.5, 1.3), size: rnd(4, 15), c: pick(['#eafaff', '#a5dcf2', '#5fb5dc']) }); },
    flake: (x, y) => add({ k: 'flake', x, y, vx: rnd(-14, 14), vy: rnd(8, 40), life: rnd(1, 2.2), size: rnd(2.5, 6), c: '#eafaff' }),
    bubble: (x, y, s = 1) => add({ k: 'ring', x, y, vx: rnd(-40, 40) * s, vy: rnd(-150, -40) * s, g: -40, drag: .97, life: rnd(.6, 1.6), size: rnd(2, 9), c: '#bff3ff' }),
    sand: (x, y, s = 1) => add({ k: 'dot', x, y, vx: rnd(-40, 40) * s, vy: rnd(-40, 80) * s, g: 520, drag: .985, life: rnd(.6, 1.4), size: rnd(1.4, 3.4), c: pick(['#f6d38a', '#d79c3c', '#8a5a1c']) }),
    cog: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(90, 380) * s; add({ k: 'cog', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 520, drag: .985, life: rnd(.8, 1.6), size: rnd(8, 20), c: pick(['#e0a94a', '#a5752a', '#f7d489']) }); },
    bit: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(30, 420) * s; add({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .93, life: rnd(.3, 1), size: rnd(4, 22), c: pick(['#3dff8a', '#ff3d8b', '#f2fff0']) }); },
    coin: (x, y, s = 1) => { const a = rnd(-2.6, -.5), v = rnd(140, 480) * s; add({ k: 'coin', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 820, drag: .99, life: rnd(.8, 1.5), size: rnd(6, 11), vr: rnd(7, 16), c: '#ffc93c' }); },
    confetti: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(60, 480) * s; add({ k: 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, g: 300, drag: .955, life: rnd(1, 2.4), size: rnd(5, 11), c: pick(['#ffcf3f', '#e5233f', '#2aa7a0', '#fff4df', '#3a56c5']) }); },
    star: (x, y, s = 1) => { const a = rnd(TAU), v = rnd(60, 360) * s; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, drag: .95, life: rnd(.5, 1.2), size: rnd(4, 11), c: pick(['#ffd34f', '#fff2b8', '#ff9d2e']) }); },
  };
  const many = (k, n, x, y, s) => { if (still) n = Math.min(n, 6); for (let i = 0; i < n; i++) R[k](x, y, s); };
  const ring = (x, y, col, r = 180, dur = 550, lw = 8) => act(dur, (q, k) => { q.globalAlpha = 1 - k; q.strokeStyle = col; q.lineWidth = lw * (1 - k) + 1; q.beginPath(); q.arc(x, y, r * (1 - (1 - k) ** 3), 0, TAU); q.stroke(); });
  const flash = (col, a = .5, dur = 260) => still || act(dur, (q, k) => { q.globalAlpha = a * (1 - k); q.fillStyle = col; q.fillRect(0, 0, W, H); });
  function card(q, c, x = c.x, y = c.y, s = 1, rot = c.rot, al = 1, sx = 1) { q.save(); q.globalAlpha = al; q.translate(x, y); q.rotate(rot); q.scale(s * sx, s); q.drawImage(c.cv, -c.w / 2, -c.h / 2, c.w, c.h); q.restore(); }

  function boltPath(x0, y0, x1, y1, j) { let pts = [[x0, y0], [x1, y1]]; for (let n = 0; n < 5; n++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; o.push([(a[0] + b[0]) / 2 + rnd(-j, j), (a[1] + b[1]) / 2 + rnd(-j, j)], b); } pts = o; j *= .52; } return pts; }
  function bolt(x, y, wait = 0) {
    const b = [boltPath(x + rnd(-130, 130), -20, x, y, 80)]; for (let i = 0; i < 2; i++) { const s = b[0][(8 + rnd(16)) | 0]; b.push(boltPath(s[0], s[1], s[0] + rnd(-150, 150), s[1] + rnd(60, 170), 34)); }
    act(330, (q, k) => { if (k > .22 && k < .36) return; q.globalCompositeOperation = 'lighter'; q.lineJoin = 'round'; b.forEach((p, i) => { for (const [w, c, a] of [[16, '#3350c8', .3], [6, '#8ea8ff', .7], [2.4, '#fff', 1]]) { q.globalAlpha = a * (1 - k); q.lineWidth = i ? w * .45 : w; q.strokeStyle = c; q.beginPath(); p.forEach(t => q.lineTo(t[0], t[1])); q.stroke(); } }); }, wait);
  }
  // Break a card into triangles fanned around a point of impact
  function shatter(c, o = {}) {
    const { dur = 1100, power = 260, tint, to, grav = 700, wait = 0 } = o, cx = rnd(-.2, .2) * c.w, cy = rnd(-.2, .2) * c.h, hw = c.w / 2, hh = c.h / 2;
    const e = [[-hw, -hh], [rnd(-.3, .3) * hw, -hh], [hw, -hh], [hw, rnd(-.6, -.2) * hh], [hw, rnd(.2, .6) * hh], [hw, hh], [rnd(-.3, .3) * hw, hh], [-hw, hh], [-hw, rnd(.2, .6) * hh], [-hw, rnd(-.6, -.2) * hh]], f = [];
    e.forEach((a, i) => { const b = e[(i + 1) % e.length], t = rnd(.4, .62), m = [cx + (a[0] - cx) * t, cy + (a[1] - cy) * t], n = [cx + (b[0] - cx) * t, cy + (b[1] - cy) * t]; f.push([[cx, cy], m, n], [m, a, b, n]); });
    const S = f.map(p => { const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length, d = Math.hypot(mx - cx, my - cy) + 1, v = rnd(.5, 1.3) * power; return { p, mx, my, vx: (mx - cx) / d * v, vy: (my - cy) / d * v - power * .3, vr: rnd(-7, 7) }; });
    return act(dur, (q, k) => {
      const t = k * dur / 1000, cr = Math.cos(c.rot), sr = Math.sin(c.rot);
      for (const s of S) {
        let x = c.x + s.mx * cr - s.my * sr + s.vx * t, y = c.y + s.mx * sr + s.my * cr + s.vy * t + grav * t * t / 2, z = 1;
        if (to) { const h = ease(cl((k - .35) / .65)); x += (to.x - x) * h; y += (to.y - y) * h; z = 1 - h * .85; }
        q.save(); q.translate(x, y); q.rotate(c.rot + s.vr * t); q.scale(z, z); q.globalAlpha = to ? 1 : 1 - cl((k - .6) / .4);
        q.beginPath(); s.p.forEach(a => q.lineTo(a[0] - s.mx, a[1] - s.my)); q.closePath(); q.save(); q.clip(); q.drawImage(c.cv, -hw - s.mx, -hh - s.my, c.w, c.h); if (tint) { q.fillStyle = tint; q.fillRect(-c.w, -c.h, c.w * 2, c.h * 2); } q.restore();
        q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = 1; q.stroke(); q.restore();
      }
    }, wait);
  }
  const fly = (c, to, wait = 0, dur = 430) => act(dur, (q, k) => { const e = ease(cl(k)); card(q, c, c.x + (to.x - c.x) * e, c.y + (to.y - c.y) * e - Math.sin(e * 3.14) * 40, 1 - e * .72, c.rot + e * 2.4, 1 - cl((k - .8) / .2)); }, wait);
  const hold = (c, dur, f) => act(dur, (q, k) => { q.save(); f ? f(q, k) : card(q, c); q.restore(); });

  const SET = {
    async tricks(cs, to) { // dragged down the whirlpool, then thrown up at the winner
      const X = W / 2, Y = cs.reduce((s, c) => s + c.y, 0) / cs.length; World.pulse(.5);
      ring(X, Y, '#8df0ff', 210, 900, 5);
      await Promise.all(cs.map((c, i) => { const d = Math.hypot(c.x - X, c.y - Y), a = Math.atan2(c.y - Y, c.x - X); return act(950, (q, k) => { const e = k * k, r = d * (1 - e) * (1 + Math.sin(k * 3.1) * .5), b = a + e * 8; const x = X + Math.cos(b) * r, y = Y + Math.sin(b) * r; card(q, c, x, y, 1 - e * .93, c.rot + e * 11); if (rnd() < .5) R.bubble(x, y, .6); }, i * 45); }));
      many('bubble', 26, X, Y, 2); const D = { x: X, y: Y };
      await act(330, (q, k) => { const e = ease(k), x = D.x + (to.x - D.x) * e, y = D.y + (to.y - D.y) * e; for (let i = 0; i < 3; i++) R.bubble(x + rnd(-9, 9), y + rnd(-9, 9), .5); q.globalCompositeOperation = 'lighter'; q.drawImage(glow('#4fd8ee'), x - 50, y - 50, 100, 100); });
      ring(to.x, to.y, '#8df0ff', 90); many('bubble', 22, to.x, to.y, 1.6);
    },
    async hearts(cs, to) {
      const hot = cs.filter(c => c.hot); cs.filter(c => !c.hot).forEach(c => fly(c, to, 330));
      await Promise.all(hot.map(c => hold(c, 430, (q, k) => { const b = 1 + .2 * Math.abs(Math.sin(k * 6.28)) * (.5 + k); card(q, c, c.x, c.y, b); q.globalCompositeOperation = 'lighter'; q.globalAlpha = k * .8; q.drawImage(glow('#ff2b48'), c.x - c.h, c.y - c.h, c.h * 2, c.h * 2); })));
      World.pulse(.6); hot.forEach(c => { shatter(c, { power: 330, dur: 900, to }); many('heart', 24, c.x, c.y); many('drop', 28, c.x, c.y); ring(c.x, c.y, '#ff5268', 150); });
      await act(800, () => {}); many('drop', 14, to.x, to.y, .6); many('heart', 8, to.x, to.y, .6);
    },
    async queens(cs, to) {
      cs.filter(c => !c.hot).forEach(c => fly(c, to, 380));
      await Promise.all(cs.filter(c => c.hot).map(async c => {
        const br = Array.from({ length: 9 }, () => { const s = [[rnd(-.5, .5) * c.w, rnd() < .5 ? -c.h / 2 : c.h / 2]]; for (let i = 0; i < 7; i++) s.push([cl(s[i][0] + rnd(-.24, .24) * c.w, -c.w / 2, c.w / 2), cl(s[i][1] - Math.sign(s[0][1]) * rnd(.08, .22) * c.h, -c.h / 2, c.h / 2)]); return s; });
        await hold(c, 560, (q, k) => { card(q, c); q.translate(c.x, c.y); q.rotate(c.rot); q.fillStyle = '#cdeeff'; q.globalAlpha = k * .55; q.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); q.globalAlpha = 1; q.strokeStyle = '#fff'; q.lineWidth = 1.8; for (const s of br) { q.beginPath(); s.slice(0, 1 + Math.ceil(k * 7)).forEach(a => q.lineTo(a[0], a[1])); q.stroke(); } if (rnd() < .5) R.flake(c.x + rnd(-40, 40), c.y + rnd(-60, 60)); });
        World.pulse(.7); flash('#dff6ff', .35); shatter(c, { tint: 'rgba(190,232,255,.45)', power: 380, dur: 1150 }); many('ice', 46, c.x, c.y); ring(c.x, c.y, '#dff6ff', 210);
      }));
      await act(620, () => {}); many('ice', 12, to.x, to.y, .5);
    },
    async men(cs, to) {
      const hot = cs.filter(c => c.hot); cs.filter(c => !c.hot).forEach(c => fly(c, to, 260));
      await Promise.all(hot.map(async (c, i) => {
        const w = i * 260; hold(c, 170 + w);
        await act(110 + w, () => {}); bolt(c.x, c.y); World.pulse(1); flash('#dfe6ff', .5, 200); many('spark', 34, c.x, c.y); await act(90, () => {}); bolt(c.x + rnd(-20, 20), c.y + rnd(-30, 30));
        await hold(c, 260, (q, k) => { q.filter = 'none'; card(q, c, c.x + rnd(-5, 5), c.y + rnd(-5, 5)); q.globalCompositeOperation = 'lighter'; q.globalAlpha = .75 * (1 - k); q.drawImage(glow('#8ea8ff'), c.x - c.h, c.y - c.h, c.h * 2, c.h * 2); });
        shatter(c, { power: 430, dur: 760, to, tint: 'rgba(20,24,50,.35)' }); many('spark', 26, c.x, c.y, 1.2); ring(c.x, c.y, '#b9ccff', 170);
      }));
      await act(620, () => {}); many('spark', 16, to.x, to.y, .7);
    },
    async king(cs, to) {
      const X = cs.find(c => c.hot) || cs[0]; World.pulse(1.4); flash('#ff7a1f', .4, 700);
      act(1700, q => { for (let i = 0; i < 5; i++) R.ember(rnd(W), H + 8, 2.8); });
      ring(X.x, X.y, '#ffb347', Math.max(W, H) * .6, 1300, 16);
      await Promise.all(cs.map((c, i) => act(1250, (q, k) => { // the burning line climbs the card
        const y = c.h / 2 - k * c.h, e = []; for (let j = 0; j <= 12; j++) e.push([-c.w / 2 + j / 12 * c.w, y + Math.sin(j * 1.9 + k * 13 + i) * 5 + Math.sin(j * 4.1) * 4]);
        q.save(); q.translate(c.x, c.y); q.rotate(c.rot); q.save(); q.beginPath(); q.moveTo(-c.w / 2, -c.h / 2); q.lineTo(c.w / 2, -c.h / 2); [...e].reverse().forEach(a => q.lineTo(a[0], a[1])); q.closePath(); q.clip(); q.drawImage(c.cv, -c.w / 2, -c.h / 2, c.w, c.h); q.restore();
        for (const [w, col] of [[11, '#2a0c04'], [6, '#ff5a1a'], [2.5, '#ffe28a']]) { q.lineWidth = w; q.strokeStyle = col; q.beginPath(); e.forEach(a => q.lineTo(a[0], a[1])); q.stroke(); } q.restore();
        for (let n = 0; n < 3; n++) R.ember(c.x + rnd(-.5, .5) * c.w, c.y + y, 1); if (rnd() < .4) R.smoke(c.x + rnd(-.4, .4) * c.w, c.y + y);
      }, c.hot ? 0 : 200)));
      act(420, (q, k) => { const e = ease(k), x = X.x + (to.x - X.x) * e, y = X.y + (to.y - X.y) * e; q.globalCompositeOperation = 'lighter'; q.drawImage(glow('#ff7a1f'), x - 80, y - 80, 160, 160); for (let i = 0; i < 5; i++) R.ember(x, y, .7); });
      await act(440, () => {}); many('ember', 50, to.x, to.y, 1.8); ring(to.x, to.y, '#ff9a2a', 130);
    },
    async seventh(cs, to) { // time runs backwards for a moment, then the cards fall as sand
      const X = W / 2, Y = cs.reduce((s, c) => s + c.y, 0) / cs.length;
      await Promise.all(cs.map(c => hold(c, 430, (q, k) => { const e = Math.sin(k * 3.14) * .25; card(q, c, c.x + (X - c.x) * e, c.y + (Y - c.y) * e, 1 - e * .3, c.rot - e * 1.4); })));
      World.pulse(1.4); flash('#ffd88a', .5); ring(X, Y, '#ffe0a0', 320, 900, 14); ring(X, Y, '#e0a94a', 200, 700, 8); many('cog', 30, X, Y, 1.2);
      await Promise.all(cs.map(c => act(1050, (q, k) => { const n = 16, h = c.h / n; for (let i = 0; i < n; i++) { const d = cl(k * 1.9 - (n - i) / n * .75), y = -c.h / 2 + i * h; if (d >= 1) continue; q.save(); q.translate(c.x, c.y + d * d * 190); q.rotate(c.rot); q.globalAlpha = 1 - d; q.drawImage(c.cv, 0, i / n * c.cv.height, c.cv.width, c.cv.height / n, -c.w / 2 + Math.sin(i * 5) * d * 18, y, c.w, h + .6); q.restore(); if (d > 0 && rnd() < .3) R.sand(c.x + rnd(-.5, .5) * c.w, c.y + y + d * d * 190); } })));
      many('sand', 34, to.x, to.y, 2);
    },
    async robber(cs, to) {
      const X = W / 2, Y = cs.reduce((s, c) => s + c.y, 0) / cs.length, hot = cs.filter(c => c.hot).length; World.pulse(.5 + hot * .3);
      await Promise.all(cs.map(c => hold(c, 330, (q, k) => { for (let i = 0; i < 9; i++) { const j = c.hot ? 26 : 12, o = rnd() < .4 ? rnd(-j, j) : 0; q.drawImage(c.cv, 0, i / 9 * c.cv.height, c.cv.width, c.cv.height / 9, c.x - c.w / 2 + o, c.y - c.h / 2 + i / 9 * c.h, c.w, c.h / 9); } if (c.hot) R.bit(c.x + rnd(-40, 40), c.y + rnd(-50, 50), .4); })));
      cs.forEach(c => { if (c.hot) { many('bit', 26, c.x, c.y); if (c.fire) { many('ember', 40, c.x, c.y, 1.7); bolt(c.x, c.y); flash('#ff3d8b', .4); } if (c.cold) many('ice', 24, c.x, c.y); if (c.heart) many('heart', 10, c.x, c.y); if (c.spark) { bolt(c.x, c.y); many('spark', 16, c.x, c.y); } } });
      ring(X, Y, '#3dff8a', 230, 700, 6);
      await Promise.all(cs.map((c, i) => act(620, (q, k) => { const e = k * k * k, n = 10; for (let j = 0; j < n; j++) { const z = cl(e * 1.5 - j / n * .5), sx = 1 - z * .9; q.drawImage(c.cv, 0, j / n * c.cv.height, c.cv.width, c.cv.height / n + 1, c.x + (X - c.x) * z - c.w / 2 * sx, c.y + (j / n - .5) * c.h * (1 - z) + (Y - c.y) * z, c.w * sx, c.h / n * (1 - z) + .7); } }, i * 40)));
      many('bit', 30, X, Y); many('coin', 14, to.x, to.y, .8); many('bit', 18, to.x, to.y, .6);
    },
    async trump(cs, to) {
      World.pulse(.55); const w = cs.find(c => c.win) || cs[0];
      await Promise.all(cs.map((c, i) => hold(c, 260, (q, k) => { const e = ease(k); if (c === w) { q.globalCompositeOperation = 'lighter'; q.globalAlpha = e; q.drawImage(glow('#ffc23c'), c.x - c.h, c.y - c.h, c.h * 2, c.h * 2); q.globalCompositeOperation = 'source-over'; } card(q, c, c.x, c.y - (c === w ? e * 14 : 0), c === w ? 1 + e * .14 : 1 - e * .06); })));
      many('star', 24, w.x, w.y); cs.forEach((c, i) => fly(c, to, i * 55, 470)); await act(560, () => {});
      many('coin', 15, to.x, to.y, .85); ring(to.x, to.y, '#ffd34f', 95);
    },
    async plain(cs, to) { cs.forEach((c, i) => fly(c, to, i * 30)); await act(500, () => {}); },
  };
  async function capture(kind, cs, to) { if (still || !live || document.hidden) return; await (SET[kind] || SET.plain)(cs, to); }

  // A card landing on the table
  const LAND = { tricks: 'bubble', hearts: 'heart', queens: 'ice', men: 'spark', king: 'ember', seventh: 'sand', robber: 'bit', trump: 'star', lottery: 'confetti' };
  const TINT = { tricks: '#8df0ff', hearts: '#ff5268', queens: '#dff6ff', men: '#b9ccff', king: '#ffb347', seventh: '#ffe0a0', robber: '#3dff8a', trump: '#ffd34f', lottery: '#ffcf3f' };
  function land(kind, x, y, hot) { many(LAND[kind], hot ? 30 : 5, x, y, hot ? 1 : .5); ring(x, y, TINT[kind], hot ? 170 : 62, hot ? 650 : 380, hot ? 9 : 3); if (hot && kind === 'men') bolt(x, y); if (hot) World.pulse(.4); }
  function slash(x, y) { flash('#fff3c4', .25); act(360, (q, k) => { const e = cl(k * 2.2), l = 230; q.globalCompositeOperation = 'lighter'; q.globalAlpha = 1 - k; q.lineCap = 'round'; for (const [w, c] of [[16, '#ff9d2e'], [5, '#fff']]) { q.strokeStyle = c; q.lineWidth = w * (1 - k); q.beginPath(); q.moveTo(x - l * .7, y + l * .45); q.lineTo(x - l * .7 + l * 1.4 * e, y + l * .45 - l * .9 * e); q.stroke(); } }); many('star', 30, x, y); }
  function party(n = 5) { for (let i = 0; i < n; i++) setTimeout(() => { const x = rnd(.15, .85) * W, y = rnd(.12, .55) * H; many('confetti', 42, x, y, 1.1); many('star', 20, x, y, 1.2); ring(x, y, '#ffd34f', 140); }, i * 260); }

  function drawP(q, p, k) {
    const a = 1 - k * k; q.globalAlpha = a; const s = p.size;
    if (p.k === 'glow') { q.globalCompositeOperation = 'lighter'; const z = s * 2.6 * (1 - k * .5); q.drawImage(glow(p.c), p.x - z, p.y - z, z * 2, z * 2); q.globalCompositeOperation = 'source-over'; return; }
    if (p.k === 'streak') { q.strokeStyle = p.c; q.lineWidth = s; q.beginPath(); q.moveTo(p.x, p.y); q.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); q.stroke(); return; }
    if (p.k === 'smoke') { q.globalAlpha = a * .22; q.fillStyle = p.c; q.beginPath(); q.arc(p.x, p.y, s * (1 + k * 1.6), 0, TAU); q.fill(); return; }
    if (p.k === 'ring') { q.strokeStyle = p.c; q.lineWidth = 1.4; q.beginPath(); q.arc(p.x, p.y, s, 0, TAU); q.stroke(); return; }
    if (p.k === 'dot') { q.fillStyle = p.c; q.fillRect(p.x, p.y, s, s); return; }
    if (p.k === 'bit') { q.fillStyle = p.c; q.fillRect(p.x, p.y, s, s * .3); return; }
    q.save(); q.translate(p.x, p.y); q.fillStyle = p.c;
    if (p.k === 'drop') { q.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2); q.beginPath(); q.moveTo(0, -s * 2.4); q.quadraticCurveTo(s * 1.3, 0, 0, s); q.quadraticCurveTo(-s * 1.3, 0, 0, -s * 2.4); q.fill(); }
    else {
      q.rotate(p.rot);
      if (p.k === 'suit') { q.scale(s / 100, s / 100); q.translate(-50, -50); q.fill(Art.PATH[p.s]); }
      else if (p.k === 'shard') { q.beginPath(); q.moveTo(-s, s * .4); q.lineTo(s * .3, -s); q.lineTo(s * .8, s * .6); q.fill(); }
      else if (p.k === 'flake') { q.strokeStyle = p.c; q.lineWidth = 1.2; q.beginPath(); for (let i = 0; i < 3; i++) { const b = i * 1.047; q.moveTo(-Math.cos(b) * s, -Math.sin(b) * s); q.lineTo(Math.cos(b) * s, Math.sin(b) * s); } q.stroke(); }
      else if (p.k === 'coin') { q.scale(Math.cos(p.age * p.vr) || .05, 1); q.beginPath(); q.arc(0, 0, s, 0, TAU); q.fill(); q.fillStyle = '#a8690c'; q.beginPath(); q.arc(0, 0, s * .62, 0, TAU); q.fill(); q.fillStyle = '#ffe48a'; q.beginPath(); q.arc(0, 0, s * .5, 0, TAU); q.fill(); }
      else if (p.k === 'paper') { q.scale(1, Math.cos(p.age * 9 + p.rot)); q.fillRect(-s / 2, -s / 3, s, s * .66); }
      else if (p.k === 'cog') { q.strokeStyle = p.c; q.lineWidth = s * .34; q.beginPath(); q.arc(0, 0, s * .55, 0, TAU); q.stroke(); q.setLineDash([s * .28, s * .27]); q.beginPath(); q.arc(0, 0, s * .84, 0, TAU); q.stroke(); }
    }
    q.restore();
  }
  const AIR = { tricks: ['bubble', .10], hearts: ['', 0], queens: ['flake', .16], king: ['ember', .22], seventh: ['', 0], robber: ['bit', .04], lottery: ['confetti', .05], trump: ['star', .03], menu: ['star', .03] };
  const FROM = { king: 'ember', queens: 'flake', men: 'spark', hearts: 'drop', robber: 'bit' };
  function frame(now, dt) {
    if (!g) return; live = true; const t = Math.min(dt, 50) / 1000; g.clearRect(0, 0, W, H);
    if (!still) {
      const a = AIR[ambientKind]; if (a && rnd() < a[1] * dt / 16) { const k = a[0]; k === 'flake' || k === 'confetti' ? R[k](rnd(W), -8, .2) : k === 'ember' || k === 'bubble' ? R[k](rnd(W), H + 6, 1.6) : R[k](rnd(W), rnd(H), .15); }
      for (const z of hazards) if (rnd() < (z.big ? .55 : .09) * dt / 16) { const k = z.k === 'king' && !z.big ? 'ember' : FROM[z.k]; if (k) { const x = z.x + rnd(-.5, .5) * z.w, y = z.y + (k === 'drop' ? .5 : k === 'ember' ? -.45 : rnd(-.5, .5)) * z.h; R[k](x, y, k === 'spark' ? .35 : k === 'bit' ? .2 : k === 'drop' ? .12 : .7); } }
    }
    for (let i = A.length - 1; i >= 0; i--) { const a = A[i]; a.t += dt; if (a.t < 0) { continue; } const k = Math.min(1, a.t / a.dur); g.save(); a.draw(g, k); g.restore(); if (k >= 1) { A.splice(A.indexOf(a), 1); a.done(); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.age += t; const k = p.age / p.life; if (k >= 1) { P[i] = P[P.length - 1]; P.pop(); continue; } const d = Math.pow(p.drag, dt / 16); p.vx *= d; p.vy = p.vy * d + p.g * t; p.x += p.vx * t; p.y += p.vy * t; p.rot += p.vr * t; drawP(g, p, k); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  return { init, resize, frame, capture, land, slash, party, many, ring, bolt, flash, set hazards(v) { hazards = v; }, set air(v) { ambientKind = v; }, clear() { P.length = 0; A.splice(0).forEach(a => a.done()); } };
})();
