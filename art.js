/* Card faces, drawn on canvases. Every kind of round has its own "skin": material, inks and edge ornament.
   The effects layer cuts, burns and shatters these same canvases. */
const Art = (() => {
  const W = 240, H = 340;
  const SUIT = [
    'M50 6C30 32 8 44 8 64c0 12 9 20 20 20 8 0 14-4 18-10-1 9-5 15-12 20h32c-7-5-11-11-12-20 4 6 10 10 18 10 11 0 20-8 20-20C92 44 70 32 50 6z',
    'M50 92C20 64 6 47 6 30 6 16 17 8 28 8c10 0 18 6 22 15C54 14 62 8 72 8c11 0 22 8 22 22 0 17-14 34-44 62z',
    'M50 4C60 24 72 38 86 50 72 62 60 76 50 96 40 76 28 62 14 50 28 38 40 24 50 4z',
    'M50 6a21 21 0 0 0-17 33A21 21 0 1 0 45 71c-1 10-5 17-12 23h34c-7-6-11-13-12-23A21 21 0 1 0 67 39 21 21 0 0 0 50 6z'];
  const PATH = SUIT.map(d => new Path2D(d));
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const NAMES = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
  const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  // paper: top and bottom colour; ink: one per suit; edge: ornament
  const SKIN = {
    tricks:  { paper: ['#0d4a5c', '#04222e'], ink: ['#d9f6ff', '#ff7d86', '#ffcf5c', '#6ff0b4'], line: '#4fc3d4', edge: 'wave' },
    hearts:  { paper: ['#5a0a1c', '#22030b'], ink: ['#ffe3e0', '#ff3b52', '#ffb35c', '#a5e8b0'], line: '#d3263f', edge: 'vein' },
    queens:  { paper: ['#ffffff', '#bfe4f5'], ink: ['#123a5e', '#d0164a', '#c55a00', '#08705c'], line: '#6fb6d8', edge: 'frost' },
    men:     { paper: ['#3b4358', '#151a28'], ink: ['#f4f6ff', '#ff6b7c', '#ffd84a', '#7ff0a8'], line: '#c9d6ff', edge: 'bolt' },
    king:    { paper: ['#33120a', '#0e0403'], ink: ['#ffe9cf', '#ff4a2b', '#ffc02e', '#b6e06a'], line: '#ff7a1f', edge: 'burn' },
    seventh: { paper: ['#f0cf86', '#c4913c'], ink: ['#2b1a07', '#a01313', '#8a3d00', '#17502c'], line: '#6b4410', edge: 'gear' },
    robber:  { paper: ['#16181c', '#050607'], ink: ['#f2fff0', '#ff3d8b', '#ffe14a', '#3dff8a'], line: '#3dff8a', edge: 'glitch' },
    trump:   { paper: ['#fffaf0', '#f3dfb4'], ink: ['#1d1a3a', '#cf1230', '#d86a00', '#0c6b3a'], line: '#c9962e', edge: 'deco' },
    lottery: { paper: ['#fff6e6', '#ffd9c2'], ink: ['#2a2350', '#d81f3c', '#d96a00', '#0b7550'], line: '#e24b3a', edge: 'ticket' },
  };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  function pip(g, s, x, y, size, col, flip) {
    g.save(); g.translate(x, y); if (flip) g.rotate(Math.PI); g.scale(size / 100, size / 100); g.translate(-50, -50);
    g.fillStyle = col; g.fill(PATH[s]); g.restore();
  }

  function edge(g, k, c) {
    const r = seeded(c * 97 + 11); g.save(); g.strokeStyle = k.line; g.fillStyle = k.line; g.lineWidth = 2.5; g.lineCap = 'round';
    const P = f => { g.beginPath(); f(); g.stroke(); };
    if (k.edge === 'wave') { g.globalAlpha = .45; for (let y = 262; y < 340; y += 17) P(() => { for (let x = -10; x < 250; x += 4) g.lineTo(x, y + Math.sin(x * .055 + y) * 7); }); for (let i = 0; i < 9; i++) P(() => g.arc(r() * W, 20 + r() * 230, 2 + r() * 7, 0, 7)); }
    if (k.edge === 'vein') { g.globalAlpha = .4; for (let i = 0; i < 9; i++) P(() => { let x = i % 2 ? 0 : W, y = r() * H; g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (i % 2 ? 1 : -1) * r() * 20; y += (r() - .5) * 46; g.lineTo(x, y); } }); }
    if (k.edge === 'frost') { g.globalAlpha = .5; g.lineWidth = 1.8; const br = (x, y, a, l) => { if (l < 6) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; P(() => { g.moveTo(x, y); g.lineTo(X, Y); }); br(X, Y, a, l * .72); br(X, Y, a + .9, l * .5); br(X, Y, a - .9, l * .5); }; br(0, H, -.9, 30); br(W, 0, 2.3, 30); br(W, H, -2.2, 22); br(0, 0, .8, 14); }
    if (k.edge === 'bolt') { g.globalAlpha = .4; for (let i = 0; i < 3; i++) P(() => { let x = 30 + r() * 180, y = 0; g.moveTo(x, y); while (y < H) { y += 14 + r() * 26; x += (r() - .5) * 44; g.lineTo(x, y); } }); }
    if (k.edge === 'burn') { for (const [col, m, a] of [['#ff7a1f', 9, .5], ['#ffc04a', 3, .55], ['#000', -3, .9]]) { g.globalAlpha = a; g.fillStyle = col; for (let i = 0; i < 90; i++) { const t = r(), e = i % 4, q = Math.max(1, m + r() * 9); g.beginPath(); g.arc(e === 0 ? 0 : e === 1 ? W : t * W, e === 2 ? 0 : e === 3 ? H : t * H, q, 0, 7); g.fill(); } } }
    if (k.edge === 'gear') { g.globalAlpha = .28; g.lineWidth = 9; for (const [x, y, R, n] of [[205, 300, 52, 14], [30, 40, 40, 11]]) { P(() => g.arc(x, y, R, 0, 7)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; P(() => { g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a) * (R + 13), y + Math.sin(a) * (R + 13)); }); } } }
    if (k.edge === 'glitch') { for (let i = 0; i < 16; i++) { g.globalAlpha = .16 + r() * .3; g.fillStyle = r() < .5 ? k.line : '#ff3d8b'; g.fillRect(r() * W - 20, r() * H, 20 + r() * 80, 2 + r() * 5); } }
    if (k.edge === 'deco') { g.globalAlpha = .75; rr(g, 9, 9, W - 18, H - 18, 13); g.stroke(); g.globalAlpha = .1; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.moveTo(120, 170); g.arc(120, 170, 260, a, a + .13); g.fill(); } }
    if (k.edge === 'ticket') { g.globalAlpha = .9; g.setLineDash([2, 11]); g.lineWidth = 6; rr(g, 9, 9, W - 18, H - 18, 12); g.stroke(); }
    g.restore();
  }

  // A bold half-figure: jack with feathered cap, queen with loose hair, king with beard.
  function court(g, r, s, k) {
    const ink = k.ink[s], hair = ['#2c2230', '#8e3b1a', '#e0a63a', '#5a3820'][s], skin = ['#f0c6a0', '#f6cfae', '#e9b98e', '#d89f74'][s];
    const robe = ['#33417f', '#b51733', '#d9720f', '#157a4c'][s], robe2 = ['#1e2752', '#780c20', '#9c4806', '#0b4d30'][s], gold = '#f6c545', dark = '#1c1218';
    g.save(); rr(g, 42, 52, 156, 246, 14); g.save(); g.clip();
    g.fillStyle = robe2; g.fillRect(42, 52, 156, 246);
    g.fillStyle = robe; g.globalAlpha = .75; for (let i = 0; i < 18; i += 1) { const a = i / 18 * 6.283; g.beginPath(); g.moveTo(120, 150); g.arc(120, 150, 240, a, a + .17); g.fill(); } g.globalAlpha = 1;
    const F = (c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
    if (r === 10) F(hair, 'M120 88C70 88 66 140 68 178c2 34-14 44-14 74h132c0-30-16-40-14-74 2-38-2-90-52-90z');
    F(robe, 'M42 300c0-54 34-72 78-74 44 2 78 20 78 74z'); F(robe2, 'M120 226c44 2 78 20 78 74h-60z');
    F(gold, 'M88 230l32 34 32-34 8 6-40 46-40-46z');
    F(skin, 'M104 196h32v36l-16 16-16-16z'); g.globalAlpha = .25; F(dark, 'M104 206c10 14 22 14 32 0v14c-10 8-22 8-32 0z'); g.globalAlpha = 1;
    F(skin, 'M120 108c30 0 40 22 38 50-2 32-20 54-38 54s-36-22-38-54c-2-28 8-50 38-50z');
    g.globalAlpha = .14; F('#7a2410', 'M120 108c30 0 40 22 38 50-2 32-20 54-38 54 14-20 20-60 0-104z'); g.globalAlpha = 1;
    if (r === 11) { F(hair, 'M81 150c-6 50 16 92 39 96 23-4 45-46 39-96-4 22-12 32-22 34-10-8-24-8-34 0-10-2-18-12-22-34z'); F(skin, 'M106 194c8 7 20 7 28 0-4-6-24-6-28 0z'); F('#8c1f2b', 'M109 194c7 5 15 5 22 0-5-3-17-3-22 0z'); F(hair, 'M100 185c8-9 16-8 20-3 4-5 12-6 20 3-8 5-15 5-20 1-5 4-12 4-20-1z'); }
    if (r === 10) { F(hair, 'M82 160c-4-44 14-60 38-60s42 16 38 60c-6-24-18-34-38-36-20 2-32 12-38 36z'); F('#c21f3a', 'M108 193c5-5 9-5 12-2 3-3 7-3 12 2-6 9-18 9-24 0z'); g.globalAlpha = .3; F('#e2314a', 'M88 176a9 7 0 1 0 18 0 9 7 0 1 0-18 0zM134 176a9 7 0 1 0 18 0 9 7 0 1 0-18 0z'); g.globalAlpha = 1; }
    if (r === 9) { F(hair, 'M80 168c-8-46 10-62 40-62s48 16 40 62l-10-32c-20 2-40-2-54-10-6 12-12 24-16 42z'); F('#9c2f33', 'M108 195c8 6 18 6 26-2-4 11-20 13-26 2z'); }
    // eyes
    for (const [x, m] of [[104, 1], [136, -1]]) {
      F('#fff', `M${x - 10} 158q10-9 20 0-10 9-20 0z`); g.fillStyle = dark; g.beginPath(); g.arc(x + 1, 158, 4.3, 0, 7); g.fill();
      g.strokeStyle = r === 10 ? dark : hair; g.lineWidth = r === 11 ? 6 : 3.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 11 * m, 145); g.quadraticCurveTo(x, 138, x + 10 * m, r === 11 ? 149 : 144); g.stroke();
    }
    g.strokeStyle = 'rgba(90,30,20,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(121, 160); g.lineTo(116, 178); g.lineTo(123, 179); g.stroke();
    if (r === 11) { F(gold, 'M78 118l-8-54 26 24 24-36 24 36 26-24-8 54c-26-9-58-9-84 0z'); F('#b97e16', 'M78 118c26-9 58-9 84 0l-1 10c-26-8-56-8-82 0z'); F(ink === '#f2fff0' ? '#fff' : '#d62240', 'M120 84l8 12-8 12-8-12z'); }
    if (r === 10) { F(gold, 'M84 112l-4-34 20 16 20-28 20 28 20-16-4 34c-22-8-50-8-72 0z'); for (const [x, y] of [[80, 76], [120, 64], [160, 76]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); } F('#b97e16', 'M84 112c22-8 50-8 72 0v8c-22-7-50-7-72 0z'); }
    if (r === 9) { F(robe2, 'M74 122c-4-30 22-48 52-44 26 3 42 20 40 42-28-12-62-12-92 2z'); F(gold, 'M74 122c30-14 64-14 92-2l-1 10c-28-10-62-10-90 2z'); F('#fff', 'M150 104c34-6 40-34 34-50-10 18-34 14-42 46z'); g.strokeStyle = '#b9b2c4'; g.lineWidth = 2; g.beginPath(); g.moveTo(147, 102); g.quadraticCurveTo(172, 88, 182, 62); g.stroke(); }
    pip(g, s, 120, 276, 34, '#fff');
    g.restore(); g.strokeStyle = k.line; g.lineWidth = 4; rr(g, 42, 52, 156, 246, 14); g.stroke(); g.restore();
  }

  const L = 76, M = 120, R = 164;
  const PIPS = { 0: [[M, 78], [M, 262]], 1: [[M, 78], [M, 170], [M, 262]], 2: [[L, 84], [R, 84], [L, 256], [R, 256]], 3: [[L, 84], [R, 84], [M, 170], [L, 256], [R, 256]],
    4: [[L, 84], [R, 84], [L, 170], [R, 170], [L, 256], [R, 256]], 5: [[L, 84], [R, 84], [M, 127], [L, 170], [R, 170], [L, 256], [R, 256]],
    6: [[L, 84], [R, 84], [M, 127], [L, 170], [R, 170], [M, 213], [L, 256], [R, 256]], 7: [[L, 76], [R, 76], [L, 138], [R, 138], [M, 170], [L, 202], [R, 202], [L, 264], [R, 264]],
    8: [[L, 76], [R, 76], [M, 107], [L, 138], [R, 138], [L, 202], [R, 202], [M, 233], [L, 264], [R, 264]] };

  function draw(c, name, mini) {
    const s = (c / 13) | 0, r = c % 13, k = SKIN[name], ink = k.ink[s];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    rr(g, 0, 0, W, H, 20); g.clip();
    const p = g.createLinearGradient(0, 0, W * .5, H); p.addColorStop(0, k.paper[0]); p.addColorStop(1, k.paper[1]); g.fillStyle = p; g.fillRect(0, 0, W, H);
    if (!mini) edge(g, k, c);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
    if (mini) {
      g.font = '800 170px "Alegreya Sans",sans-serif'; if (r === 8) { g.save(); g.scale(.8, 1); g.fillText('10', 148, 100); g.restore(); } else g.fillText(RANKS[r], 120, 100);
      pip(g, s, 120, 250, 140, ink);
    } else {
      const corner = () => {
        g.save(); g.font = '800 62px "Alegreya Sans",sans-serif';
        if (r === 8) { g.translate(31, 36); g.scale(.78, 1); g.fillText('10', 0, 0); } else g.fillText(RANKS[r], 28, 36);
        g.restore(); pip(g, s, 28, 82, 34, ink);
      };
      if (r > 8 && r < 12) court(g, r, s, k);
      else if (r === 12) { g.globalAlpha = .16; pip(g, s, 120, 170, 224, ink); g.globalAlpha = 1; pip(g, s, 120, 170, 150, ink); pip(g, s, 120, 172, 74, k.paper[0]); pip(g, s, 120, 172, 40, ink); }
      else for (const [x, y] of PIPS[r]) pip(g, s, x, y, r > 6 ? 46 : 54, ink, y > 170);
      corner(); g.save(); g.translate(W, H); g.rotate(Math.PI); corner(); g.restore();
    }
    g.strokeStyle = k.line; g.lineWidth = 5; g.globalAlpha = .8; rr(g, 2.5, 2.5, W - 5, H - 5, 18); g.stroke();
    return cv;
  }

  function drawBack(name) {
    const k = SKIN[name], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    rr(g, 0, 0, W, H, 20); g.clip(); g.fillStyle = '#7d1024'; g.fillRect(0, 0, W, H);
    g.fillStyle = k.line; g.globalAlpha = .5; for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) pip(g, (x + y) % 4, 20 + x * 40, 10 + y * 40, 24, '#f3c6a0');
    g.globalAlpha = 1; g.strokeStyle = '#ffe9cf'; g.lineWidth = 10; rr(g, 5, 5, W - 10, H - 10, 16); g.stroke();
    g.fillStyle = '#7d1024'; g.beginPath(); g.arc(120, 170, 58, 0, 7); g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = '#ffe9cf'; g.font = '800 88px "Grenze Gotisch",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', 120, 174);
    return cv;
  }
  const cache = new Map();
  function face(c, name, mini = false) {
    const key = name + c + mini; if (!cache.has(key)) cache.set(key, c < 0 ? drawBack(name) : draw(c, name, mini)); return cache.get(key);
  }
  function clone(c, name, mini) { const a = face(c, name, mini), b = document.createElement('canvas'); b.width = W; b.height = H; b.getContext('2d').drawImage(a, 0, 0); return b; }
  const suitSvg = (s, cls = '') => `<svg class="suit s${s} ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT[s]}"/></svg>`;
  const label = c => `${NAMES[c % 13]} of ${SUITS[(c / 13) | 0]}`;

  // Players at the table. mood: calm, glad, hurt, think
  function portrait(who, mood = 'calm') {
    const look = [
      { bg: '#e9a13b', skin: '#f3c9a5', hair: '#4b2a1c' }, { bg: '#c8475c', skin: '#f2cdb0', hair: '#d9d6d8' },
      { bg: '#3f7f77', skin: '#e8b48c', hair: '#6a4630' }, { bg: '#6b5bb0', skin: '#f6d0b2', hair: '#c33d1f' }][who];
    const P = (d, f) => `<path d="${d}" fill="${f}"/>`, S = (d, c = '#2a1518', w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const back = [P('M24 60C20 24 38 14 50 14s32 8 27 46z', look.hair), P('M40 16a11 11 0 1 1 20 0z', look.hair) + P('M20 58C16 26 34 16 50 16s34 10 30 42z', look.hair), '', P('M18 80C12 30 30 12 50 12s38 18 32 68z', look.hair)][who];
    const body = P('M10 104c2-22 20-28 40-28s38 6 40 28z', ['#23405e', '#f0e2c8', '#7a3b22', '#23303f'][who]);
    const face_ = P('M50 24c18 0 24 13 23 28-1 18-12 30-23 30S28 70 27 52c-1-15 5-28 23-28z', look.skin);
    const front = [P('M26 50c-2-20 8-30 25-30s25 10 23 28c-6-10-16-13-26-13-8 0-16 4-22 15z', look.hair),
      P('M25 50c0-18 10-28 25-28s25 10 25 28c-6-14-14-18-25-18s-19 4-25 18z', look.hair) + `<g fill="none" stroke="#7d1024" stroke-width="2.6"><circle cx="39" cy="52" r="9"/><circle cx="61" cy="52" r="9"/><path d="M48 52h4"/></g>` + P('M24 84c14 10 38 10 52 0l4 14H20z', '#c21f3a') + `<g fill="#ffd37a"><circle cx="36" cy="93" r="2.6"/><circle cx="50" cy="95" r="2.6"/><circle cx="64" cy="93" r="2.6"/></g>`,
      P('M20 38c2-20 16-26 32-26 18 0 30 10 30 24l-14 2c-14-4-34-4-48 0z', '#39424f') + P('M16 40c16-8 44-10 66-3l6 7c-24-6-48-6-70 2z', '#242b36') + P('M32 66c6-8 14-8 18-3 4-5 12-5 18 3-6 5-13 5-18 1-5 4-12 4-18-1z', look.hair),
      P('M26 54c-4-24 8-34 24-34s29 10 24 32c-4-12-10-16-20-17-8 6-18 9-28 19z', look.hair) + S('M22 50C20 22 34 9 50 9s31 13 28 41', '#17202b', 5) + P('M16 46h9v18h-9zM75 46h9v18h-9z', '#ffd23f')][who];
    const up = mood === 'hurt' ? 1 : 0, eyes = mood === 'glad' ? S('M34 53q5-6 10 0M56 53q5-6 10 0') : mood === 'hurt' ? '<circle cx="39" cy="52" r="5" fill="#fff"/><circle cx="61" cy="52" r="5" fill="#fff"/><circle cx="39" cy="52" r="2" fill="#2a1518"/><circle cx="61" cy="52" r="2" fill="#2a1518"/>'
      : `<circle cx="${mood === 'think' ? 41 : 39}" cy="${mood === 'think' ? 55 : 52}" r="3" fill="#2a1518"/><circle cx="${mood === 'think' ? 63 : 61}" cy="${mood === 'think' ? 55 : 52}" r="3" fill="#2a1518"/>`;
    const brows = up ? S('M33 42l9-4M67 42l-9-4', look.hair === '#d9d6d8' ? '#a7a0a6' : look.hair) : S(mood === 'think' ? 'M33 44l10 2M57 43l10-3' : 'M33 43q5-3 10-1M57 42q5-2 10 1', look.hair === '#d9d6d8' ? '#a7a0a6' : look.hair);
    const mouth = who === 2 && mood !== 'hurt' && mood !== 'glad' ? '' : mood === 'glad' ? P('M39 69q11 3 22 0-4 11-11 11t-11-11z', '#7c1626') : mood === 'hurt' ? '<ellipse cx="50" cy="74" rx="5" ry="5.5" fill="#7c1626"/>' : mood === 'think' ? S('M45 73l10-2') : S('M43 71q7 5 14 0');
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${look.bg}"/><circle cx="50" cy="50" r="40" fill="#fff" opacity=".13"/>${back}${body}${P('M42 76h16v8q-8 6-16 0z', look.skin)}${face_}${front}${eyes}${brows}${S('M50 56l-2 7h4', '#a5613f', 2)}${mouth}</svg>`;
  }
  return { W, H, SKIN, PATH, face, clone, suitSvg, portrait, label, RANKS, SUITS, pip, clear: () => cache.clear() };
})();
