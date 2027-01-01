/* The table: turns engine events into cards, scenes and sound. Seat 0 is the person at this screen. */
{
const E = Kierki, $ = id => document.getElementById(id), { suit, rank } = E;
const NAMES = ['You', 'Babcia Zosia', 'Wujek Staszek', 'Kuzynka Ola'], SHORT = ['You', 'Zosia', 'Staszek', 'Ola'];
const ROUND = {
  tricks:  { pl: 'Bez lew', en: 'No tricks', rule: 'Every trick you take costs 20.', d: 'The whirlpool swallows every trick, and the winner pays 20 points for it. Stay low.', show: [12, 24, 38], a: '#075064' },
  hearts:  { pl: 'Bez kierów', en: 'No hearts', rule: 'Every heart costs 20.', d: 'Each heart you take costs 20 points.', show: [18, 25, 22], a: '#8d0c25' },
  queens:  { pl: 'Bez dam', en: 'No queens', rule: 'Every queen costs 60.', d: 'Four ice queens, 60 points each. Aces and kings are how you end up with them.', show: [10, 23, 36, 49], a: '#2f86b5' },
  men:     { pl: 'Bez panów', en: 'No kings or jacks', rule: 'Every king and jack costs 30.', d: 'The gentlemen draw lightning: 30 points for each king and each jack.', show: [11, 22, 35, 50], a: '#3d4766' },
  king:    { pl: 'Król kier', en: 'No king of hearts', rule: 'The king of hearts costs 150.', d: 'One burning card, 150 points.', show: [24], a: '#a53208' },
  seventh: { pl: 'Trzecia, siódma i ostatnia', en: 'Third, seventh and last trick', rule: 'Tricks 3, 7 and 13 cost 50 each.', d: 'Only three tricks matter: the third, the seventh and the last, 50 points each. Watch the clock hand.', show: [1, 5, 12], a: '#0d5450' },
  robber:  { pl: 'Rozbójnik', en: 'The robber', rule: 'All six penalties at once.', d: 'Tricks, hearts, queens, kings and jacks, the king of hearts, the third, seventh and last trick: everything costs at the same time, 1,300 points in all.', show: [36, 24, 48], a: '#0d3a22' },
  trump:   { pl: 'Odgrywka', en: 'Win it back', rule: 'Every trick earns 25.', d: 'Now you want tricks: 25 points each. The dealer names the trump suit from their first five cards.', show: [12, 25, 38, 51], a: '#b36c10' },
  lottery: { pl: 'Loteryjka', en: 'The little lottery', rule: 'Rows start with an eight. First out: 800, second: 500.', d: 'Whoever holds the eight of hearts starts by playing it. Only an eight can start a row. Each row then grows up and down. If a card fits you must play one, otherwise you pass. First out wins 800, second 500.', show: [18, 19, 20], tile: 19, a: '#b8322f' },
};
const HOT = { tricks: '#8df0ff', hearts: '#ff3b52', queens: '#d8f4ff', men: '#c3d2ff', king: '#ff8a2a', robber: '#3dff8a' };
const TRUMP_PL = ['piki', 'kiery', 'kara', 'trefle'];
const LINES = { hurt: ['Ojej!', 'No nie!', 'O rany…', 'Za co?!', 'Au!'], glad: ['Ha!', 'Proszę bardzo!', 'Pięknie!', 'Moje!'] };
const pick = a => a[(Math.random() * a.length) | 0], fmt = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en');
const cls = n => n < 0 ? 'neg' : n > 0 ? 'posi' : '';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('kierki.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('kierki.' + k) : localStorage.setItem('kierki.' + k, JSON.stringify(v)); } catch {} } };
const prefs = { level: 'normal', speed: 'normal', sound: true, music: true, ...store.get('prefs') };

let S = null, run = 0, G = {}, hand = [], table = [], laid = [], waiting = null, mood = ['calm', 'calm', 'calm', 'calm'], single = false, busy = false;
const wait = ms => new Promise(r => setTimeout(r, prefs.speed === 'fast' ? ms * .45 : ms));

/* ---------- layout ---------- */
function geo() {
  const W = innerWidth, H = innerHeight, phone = W < 700, two = W < 620, lot = S && S.type === 'lottery';
  let cw = Math.max(50, Math.min(W / (two ? 6.4 : 8.5), H / (two ? 7.4 : 6.6), 122)); const ch = cw * 1.4167, top = phone ? 124 : 112;
  const handTop = two ? H - ch * 1.62 - 14 : H - ch * .5 - 22 - ch * .5;
  const seatY = phone ? 134 : lot ? 104 : 0;
  G = { W, H, phone, two, cw, ch, top, lot, cx: W / 2, seatY };
  const meY = (two ? handTop - 68 : handTop - 72);
  G.cy = two ? (seatY + 100 + meY) / 2 + 4 : (top + 40 + handTop - 40) / 2 + (H > 640 ? 6 : 0);
  G.meY = meY; G.handTop = handTop;
  const dx = Math.min(cw * .95, W * .17), dy = Math.min(ch * .52, (meY - G.cy) * .55 + 10);
  G.slot = [[0, dy, 3], [-dx, 0, -7], [0, -dy, -3], [dx, 0, 8]].map(([x, y, r]) => ({ x: G.cx + x, y: G.cy + y, rot: r }));
  const sw = phone ? 78 : 92;
  G.seat = lot ? [{ x: G.cx - 88, y: meY }, { x: W * .2 - sw / 2, y: seatY }, { x: W * .5 - sw / 2, y: seatY }, { x: W * .8 - sw / 2, y: seatY }]
    : phone ? [{ x: 12, y: meY }, { x: 8, y: G.cy - 60 }, { x: W / 2 - sw / 2, y: seatY }, { x: W - sw - 8, y: G.cy - 60 }]
    : [{ x: Math.max(14, G.cx - Math.min(W * .47, 560)), y: handTop - 72 }, { x: Math.max(12, G.cx - 520), y: G.cy - 62 }, { x: G.cx - Math.min(cw * 2 + 90, W * .3), y: Math.max(top - 6, 100) }, { x: Math.min(W - sw - 12, G.cx + 520 - sw), y: G.cy - 62 }];
  G.face = G.seat.map((s, p) => p ? { x: s.x + sw / 2, y: s.y + (phone ? 25 : 31) } : { x: s.x + 26, y: s.y + 26 });
  if (lot) { const y0 = seatY + (phone ? 116 : 126), hh = meY - 10 - y0; G.bw = Math.min((W - 16) / 13 - 2, 78, (hh / 4 - 3) / 1.4167); G.bh = Math.min(G.bw * 1.4167, hh / 4 - 3); G.bx = G.cx - (G.bw + 2) * 6.5; G.by = y0 + (hh - (G.bh + 3) * 4) / 2; }
  document.documentElement.style.setProperty('--cw', cw + 'px'); document.documentElement.style.setProperty('--ch', ch + 'px');
}
const tf = p => `translate(${p.x - G.cw / 2}px,${p.y - G.ch / 2}px) rotate(${p.rot || 0}deg) scale(${p.s ?? 1})`;
const cellAt = c => ({ x: G.bx + rank(c) * (G.bw + 2) + G.bw / 2, y: G.by + [0, 1, 3, 2].indexOf(suit(c)) * (G.bh + 3) + G.bh / 2, rot: 0, s: G.bw / G.cw });
function cardEl(c, tag = 'div') {
  const el = document.createElement(tag); el.className = 'card'; el.append(Art.clone(c, S.type, false)); el.dataset.c = c;
  if (E.cardPoints(S.type, c)) { el.classList.add('hot'); el.style.setProperty('--hot', HOT[S.type]); }
  if (tag === 'button') el.setAttribute('aria-label', Art.label(c)); return el;
}
const ORDER = [0, 1, 3, 2]; // black and red suits alternate
const sorted = h => [...h].sort((a, b) => ORDER.indexOf(suit(a)) - ORDER.indexOf(suit(b)) || rank(b) - rank(a));
function placeHand() {
  const n = hand.length, ok = waiting ? E.legal(S, 0) : null; if (!n) { FX.hazards = hazards(); return; }
  hand.forEach((o, i) => {
    let x, y, r = 0;
    if (G.two) { const a = n > 7 ? Math.ceil(n / 2) : n, row = i < a ? 0 : 1, m = row ? n - a : a, k = row ? i - a : i, st = Math.min((G.W - 14 - G.cw) / Math.max(1, m - 1), G.cw * .97); x = G.cx + (k - (m - 1) / 2) * st; y = (n > 7 ? G.handTop : G.handTop + G.ch * .5) + G.ch / 2 + row * G.ch * .62; }
    else { const st = Math.min((Math.min(G.W - 30, 1100) - G.cw) / Math.max(1, n - 1), G.cw * .74), k = i - (n - 1) / 2; x = G.cx + k * st; y = G.H - G.ch / 2 - 8 + Math.abs(k) ** 1.9 * .55 - 10; r = k * 1.15; }
    const can = ok && ok.includes(o.c); o.pos = { x, y: y - (can ? 14 : 0), rot: r };
    o.el.style.transform = tf(o.pos); o.el.style.zIndex = 30 + i; o.el.classList.toggle('ok', !!can); o.el.classList.toggle('dim', !!ok && !can); o.el.classList.remove('hint'); o.el.disabled = !can;
  });
  FX.hazards = hazards();
}
function hazards() {
  if (!S || S.phase !== 'play' || !$('panel').hidden) return []; const t = S.type;
  return [...hand, ...table].filter(o => o.pos && E.cardPoints(t, o.c)).map(o => ({ k: t === 'robber' ? (o.c === 24 ? 'king' : rank(o.c) === 10 ? 'queens' : suit(o.c) === 1 ? 'hearts' : 'men') : t, big: o.c === 24 && (t === 'king' || t === 'robber'), x: o.pos.x, y: o.pos.y, w: G.cw * .8, h: G.ch * .9 }));
}
function relayout() {
  World.resize(); FX.resize(); if (!S || $('hud').hidden) return; geo(); drawSeats(); placeHand();
  for (const o of table) { o.pos = G.slot[o.p]; o.el.style.transform = tf(o.pos); }
  drawBoard(); for (const o of laid) o.el.style.transform = tf(cellAt(o.c)); FX.hazards = hazards(); sayAt();
}
addEventListener('resize', relayout);

function drawSeats() {
  $('seats').innerHTML = [0, 1, 2, 3].map(p => `<div class="seat ${p ? '' : 'wide'} ${S.phase !== 'dealEnd' && S.turn === p && !busy ? 'turn' : ''}" style="transform:translate(${G.seat[p].x}px,${G.seat[p].y}px)"><div class="face">${Art.portrait(p, mood[p])}${S.dealer === p ? '<span class="dealer" title="Dealer">D</span>' : ''}</div><div class="tag">${SHORT[p]}<b class="${cls(S.score[p])}">${fmt(S.score[p])}</b><small>${S.type === 'lottery' && p ? S.hands[p].length + ' cards' : 'total ' + fmt(S.totals[p])}</small></div></div>`).join('');
}
function talk(p, text) { const el = document.createElement('div'); el.className = 'talk'; el.textContent = text; $('seats').children[p]?.append(el); setTimeout(() => el.remove(), 1900); }
function drawBoard() {
  $('board').innerHTML = S.type !== 'lottery' ? '' : Array.from({ length: 52 }, (_, c) => { const q = cellAt(c); return `<div class="cell ${rank(c) === E.startRank(S) ? 'seven' : ''}" style="left:${q.x - G.bw / 2}px;top:${q.y - G.bh / 2}px;width:${G.bw}px;height:${G.bh}px">${rank(c) === E.startRank(S) ? Art.suitSvg(suit(c)) : ''}</div>`; }).join('');
}
function drawHud() {
  const t = S.type, r = ROUND[t], seen = new Set(S.seen), gone = c => seen.has(c) && !S.trick.some(x => x.c === c);
  $('round').textContent = r.pl; $('rule').textContent = t === 'trump' && S.trump >= 0 ? `Trump: ${TRUMP_PL[S.trump]} (${Art.SUITS[S.trump]}). Every trick earns 25.` : r.rule + (E.NO_HEART_LEAD[t] ? ' Hearts can’t be led.' : '');
  const i = (x, g, c = '') => `<i class="${g ? 'gone' : ''} ${c}">${x}</i>`, all = f => Array.from({ length: 52 }, (_, c) => c).filter(f);
  const cards = f => all(f).map(c => i(Art.RANKS[rank(c)] + Art.suitSvg(suit(c)), gone(c), 'pill')).join('');
  $('left').innerHTML = t === 'hearts' ? all(c => suit(c) === 1).map(c => i(Art.suitSvg(1), gone(c))).join('')
    : t === 'queens' ? cards(c => rank(c) === 10) : t === 'men' ? cards(c => rank(c) === 9 || rank(c) === 11) : t === 'king' ? cards(c => c === 24)
    : t === 'lottery' ? [800, 500].map((v, k) => i(`${k ? '2nd' : '1st'} ${v}${S.out[k] != null ? ': ' + SHORT[S.out[k]] : ''}`, 0, 'pill')).join('')
    : `<i class="pill">Trick ${Math.min(13, S.trickNo)} of 13</i>` + (t === 'trump' && S.trump >= 0 ? i(Art.suitSvg(S.trump) + 'trump', 0, 'pill') : t === 'seventh' ? i('3rd', S.trickNo > 3, 'pill') + i('7th', S.trickNo > 7, 'pill') + i('last', 0, 'pill') : t === 'robber' ? i(`${1300 + S.score.reduce((a, b) => a + b)} still to lose`, 0, 'pill') : '');
  $('b-last').hidden = t === 'lottery'; $('b-last').disabled = !S.last; $('b-hint').disabled = !waiting;
  World.progress(S.trickNo - 1 + S.trick.length / 4);
}
function sayAt() { const b = $('say'); b.style.top = (G.lot ? G.meY + 8 : G.two ? G.meY + 12 : G.handTop - 58) + 'px'; b.style.left = G.two || G.lot && G.phone ? 'auto' : '50%'; b.style.right = G.two || G.lot && G.phone ? '10px' : 'auto'; b.style.transform = G.two || G.lot && G.phone ? 'none' : ''; b.style.maxWidth = G.two ? (G.W - 192) + 'px' : ''; if (G.lot && !G.phone) { b.style.left = 'auto'; b.style.right = '20px'; b.style.transform = 'none'; } }
function say(t = '') { $('say').textContent = t; sayAt(); }
function banner(t) { $('banner').innerHTML = `<span>${t}</span>`; setTimeout(() => { if ($('banner').textContent === t) $('banner').innerHTML = ''; }, 1500); }
function pop(p, n) { if (!n) return; const el = document.createElement('div'); el.className = 'pop' + (n > 0 ? ' good' : ''); el.textContent = fmt(n); el.style.left = Math.min(G.W - 55, Math.max(55, G.face[p].x)) + 'px'; el.style.top = G.face[p].y - 8 + 'px'; $('stage').append(el); setTimeout(() => el.remove(), 1600); }
function shake(v) { if (still) return; const k = []; for (let i = 0; i < 9; i++) k.push({ transform: `translate(${(Math.random() - .5) * v * (1 - i / 9)}px,${(Math.random() - .5) * v * (1 - i / 9)}px)` }); k.push({ transform: 'none' }); $('stage').animate(k, 420); }

/* ---------- a deal on the table ---------- */
function setTable(deal) {
  geo(); $('cards').innerHTML = ''; hand = []; table = []; laid = []; waiting = null; Art.clear(); $('hud').hidden = false;
  World.set(S.type, S.trump); FX.air = S.type; Sound.ambience(S.type); mood = ['calm', 'calm', 'calm', 'calm'];
  drawBoard(); drawSeats(); drawHud(); say();
  pickUp();
  for (const t of S.trick) { const el = cardEl(t.c); $('cards').append(el); const o = { ...t, el, pos: G.slot[t.p] }; el.style.transform = tf(o.pos); el.style.zIndex = 5; table.push(o); }
  S.board.forEach((b, s) => { if (b && S.type === 'lottery') for (let r = b[0]; r <= b[1]; r++) lay(s * 13 + r); });
  if (deal && !still) { hand.forEach((o, i) => { o.el.style.transitionDelay = i * 35 + 'ms'; Sound.play('deal', i); }); setTimeout(() => hand.forEach(o => { o.el.style.transitionDelay = ''; }), 900); }
  $('cards').offsetWidth; placeHand();
}
function pickUp() { // take the cards this seat may see and does not hold yet
  const held = new Map(hand.map(o => [o.c, o]));
  hand = sorted(E.visible(S, 0)).map(c => { if (held.has(c)) return held.get(c); const el = cardEl(c, 'button'); el.onclick = () => choose(c); el.style.transform = tf({ x: G.cx, y: G.cy, s: .3, rot: 180 }); $('cards').append(el); return { c, el }; });
}
function lay(c, from) {
  const el = cardEl(c), q = cellAt(c); if (G.bw < 58) { el.innerHTML = ''; el.append(Art.clone(c, S.type, true)); } el.style.zIndex = 4; el.style.transform = tf(q); $('cards').append(el); laid.push({ c, el });
  if (from && !still) el.animate([{ transform: tf(from) }, { transform: tf({ ...q, s: q.s * 1.5, y: q.y - 24 }), offset: .7 }, { transform: tf(q) }], { duration: 420, easing: 'ease-out' });
}
function choose(c) { if (!waiting || !E.legal(S, 0).includes(c)) return; const w = waiting; waiting = null; w({ card: c }); }

async function showEvents(ev, my) {
  for (const e of ev) {
    if (my !== run) return;
    if (e.e === 'play') await showPlay(e);
    if (e.e === 'pass') { Sound.play('pass'); talk(e.p, 'Pas'); if (!e.p) say('Pas: nothing in your hand fits.'); await wait(e.p ? 420 : 900); if (!e.p) say(); }
    if (e.e === 'trick') await showTrick(e, my);
    if (e.e === 'out') { pop(e.p, e.pts); Sound.play('fanfare'); FX.many('confetti', 70, G.face[e.p].x, G.face[e.p].y, 1.2); FX.many('coin', 20, G.face[e.p].x, G.face[e.p].y); banner(e.place === 1 ? (e.p ? SHORT[e.p] + '!' : 'Pierwszy!') : 'Drugi!'); mood[e.p] = 'glad'; drawSeats(); await wait(1300); }
    if (e.e === 'trump') { World.set('trump', e.suit); Sound.play('fanfare'); drawHud(); banner(TRUMP_PL[e.suit][0].toUpperCase() + TRUMP_PL[e.suit].slice(1) + '!'); FX.many('star', 60, G.cx, G.cy, 1.6); await wait(900); if (my !== run) return; pickUp(); [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => Sound.play('deal', i)); $('cards').offsetWidth; placeHand(); await wait(500); }
  }
}
async function showPlay({ p, c }) {
  const i = hand.findIndex(o => o.c === c); let from = { ...G.face[p], s: .3, rot: 160 };
  if (i >= 0) { from = hand[i].pos; hand[i].el.remove(); hand.splice(i, 1); }
  if (S.type === 'lottery') {
    const opens = rank(c) === E.startRank(S); lay(c, from); placeHand(); drawSeats(); drawHud(); await wait(330); const q = cellAt(c); Sound.play('place'); FX.land('lottery', q.x, q.y, opens); if (opens) FX.many('confetti', 30, q.x, q.y); await wait(120); return;
  }
  const o = { p, c, el: cardEl(c), pos: G.slot[p] }, t = S.type; $('cards').append(o.el); o.el.style.zIndex = 5 + table.length; o.el.style.transform = tf(o.pos);
  const hot = E.cardPoints(t, c) && (t !== 'hearts'), big = c === E.KING_H && (t === 'king' || t === 'robber');
  if (!still) o.el.animate([{ transform: tf(from) }, { transform: tf({ ...o.pos, s: big ? 1.9 : hot ? 1.35 : 1.12, rot: o.pos.rot * 2, y: o.pos.y - 26 }), offset: big ? .55 : .7 }, { transform: tf(o.pos) }], { duration: big ? 780 : hot ? 460 : 330, easing: 'cubic-bezier(.3,.1,.4,1)' });
  // was the trick just cut by a trump?
  const before = table.map(x => ({ p: x.p, c: x.c })), cut = t === 'trump' && before.length && suit(c) === S.trump && suit(before[0].c) !== S.trump && E.winning([...before, { p, c }], S.trump).p === p;
  table.push(o); placeHand(); drawHud(); if (big) { Sound.play('omen'); }
  await new Promise(r => setTimeout(r, still ? 60 : big ? 720 : hot ? 400 : 270));
  Sound.play(cut ? 'slash' : 'card'); FX.land(t, o.pos.x, o.pos.y, hot); if (cut) { FX.slash(o.pos.x, o.pos.y); shake(9); }
  if (hot) shake(big ? 26 : 9); if (big) { banner('Król kier!'); World.pulse(1); FX.many('ember', 60, o.pos.x, o.pos.y, 2); await wait(500); }
  const w = E.winning(table, S.trump); table.forEach(x => x.el.classList.toggle('win', x === w));
}
async function showTrick(e, my) {
  busy = true; const t = S.type; await wait(prefs.speed === 'fast' ? 500 : 520); if (my !== run) return;
  const boom = E.MARKED.includes(e.no);
  const cs = table.map(o => ({ cv: Art.face(o.c, t), ...o.pos, rot: o.pos.rot * Math.PI / 180, w: G.cw, h: G.ch, win: o.p === e.w, hot: t === 'tricks' || t === 'trump' || !!E.cardPoints(t, o.c), cold: rank(o.c) === 10, spark: rank(o.c) === 9 || rank(o.c) === 11, heart: suit(o.c) === 1, fire: o.c === E.KING_H }));
  const kind = t === 'seventh' ? (boom ? t : 'plain') : cs.some(c => c.hot) || t === 'robber' ? t : 'plain';
  table.forEach(o => o.el.remove()); table = []; FX.hazards = hazards(); Sound.play(kind === 'plain' ? 'sweep' : kind); if (kind === 'seventh') banner({ 3: 'Trzecia!', 7: 'Siódma!', 13: 'Ostatnia!' }[e.no]);
  if (kind === 'king' || kind === 'men' || kind === 'seventh') setTimeout(() => shake(18), 250); if (kind === 'robber') setTimeout(() => shake(10 + cs.filter(c => c.hot).length * 5), 330);
  await FX.capture(kind, cs, G.face[e.w]); if (my !== run) return; busy = false;
  pop(e.w, e.pts); if (e.pts) mood[e.w] = e.pts > 0 ? 'glad' : 'hurt'; drawSeats(); drawHud();
  if (e.w && e.pts && Math.abs(e.pts) > 24 && Math.random() < .6) talk(e.w, pick(LINES[e.pts < 0 ? 'hurt' : 'glad']));
  if (kind !== 'plain' && kind !== 'trump' && kind !== 'tricks') await wait(350);
  setTimeout(() => { if (my === run) { mood[e.w] = 'calm'; if (S.phase === 'play') drawSeats(); } }, 1500);
}
function save() { store.set('save', S && S.phase !== 'gameEnd' ? { state: S, single } : null); }

async function loop(my) {
  while (my === run) {
    if (S.phase === 'dealEnd') { await wait(500); if (my !== run) return; if (!await roundEnd(my)) return; E.apply(S, { next: true }); save(); if (S.phase === 'gameEnd') { gameEnd(); return; } if (!await intro(my)) return; setTable(true); await wait(700); continue; }
    if (S.phase === 'gameEnd') { gameEnd(); return; }
    const p = S.turn; let a; drawSeats();
    if (S.phase === 'chooseTrump') {
      if (p) { say(`${SHORT[p]} is choosing the trump suit`); await wait(1100); a = KierkiAI.decide(E.viewFor(S, p)); say(); } else a = await askTrump();
    } else if (p === 0) {
      const L = E.legal(S);
      if (!L.length) a = { pass: true };
      else { a = await new Promise(r => { waiting = r; placeHand(); drawHud(); say(S.type === 'lottery' && !laid.length ? 'You start with the 8 of hearts' : S.trick.length || S.type === 'lottery' ? 'Your turn' : 'Your lead'); }); waiting = null; say(); }
    } else {
      const t0 = performance.now(); await wait(60); if (my !== run) return; a = KierkiAI.decide(E.viewFor(S, p), prefs.level);
      const think = (S.type === 'lottery' ? 420 : 560) - (performance.now() - t0); if (think > 0) await wait(think);
    }
    if (my !== run) return;
    const ev = E.apply(S, a); save(); await showEvents(ev, my);
  }
}

/* ---------- panels ---------- */
const back = [];
function open(html, cl = 'sheet') { const p = $('panel'); p.innerHTML = `<div class="${cl}">${html}</div>`; p.hidden = false; p.scrollTop = 0; $('stage').inert = true; FX.hazards = []; const f = p.querySelector('[data-main]'); if (f && cl !== 'menu') f.focus({ preventScroll: true }); return p; }
function close() { $('panel').hidden = true; $('panel').innerHTML = ''; $('panel').style.background = ''; $('stage').inert = false; FX.hazards = hazards(); }
const on = (sel, f) => $('panel').querySelectorAll(sel).forEach(b => { b.onclick = () => f(b); });
const ask = (...sels) => new Promise(r => sels.forEach((s, i) => on(s, () => r(i))));

async function intro(my) {
  const r = ROUND[S.type]; $('hud').hidden = true; $('seats').innerHTML = $('board').innerHTML = $('cards').innerHTML = ''; hand = []; table = []; laid = []; say();
  Sound.ambience(S.type); Sound.play(S.type === 'lottery' ? 'fanfare' : S.type);
  const p = open(`<h2>${r.pl}</h2><p class="en">${r.en}</p><div class="show"></div><p class="d">${r.d}${E.NO_HEART_LEAD[S.type] ? ' You can’t lead a heart while you hold any other suit.' : ''}</p><div class="row"><button class="btn" data-main>Deal the cards</button></div>`, 'intro');
  World.set(S.type); FX.air = S.type; p.style.background = 'none'; r.show.forEach((c, i) => { const cv = Art.clone(c, S.type); cv.style.setProperty('--r', (i - (r.show.length - 1) / 2) * 9 + 'deg'); cv.style.animationDelay = .15 + i * .09 + 's'; p.querySelector('.show').append(cv); });
  await ask('[data-main]'); if (my !== run) return false; close(); return true;
}
async function askTrump() {
  const n = [0, 1, 2, 3].map(s => E.visible(S, 0).filter(c => suit(c) === s).length);
  const p = open(`<h2>Choose the trump</h2><p>You deal, so you decide on your first five cards. Then the rest are dealt and Zosia leads.</p><div class="suits">${ORDER.map(s => `<button data-s="${s}">${Art.suitSvg(s)}${TRUMP_PL[s]}<br>${n[s]} in hand</button>`).join('')}</div>`);
  p.style.background = 'none'; p.style.alignItems = 'start'; p.style.paddingBottom = G.H - G.handTop + 'px';
  return new Promise(r => on('[data-s]', b => { p.style.alignItems = p.style.paddingBottom = ''; close(); r({ trump: +b.dataset.s }); }));
}
const facesRows = (order, main, small, bar) => `<div class="res">${order.map(p => `<div><span class="face">${Art.portrait(p, mood[p])}</span><b>${NAMES[p]}</b><em class="${cls(main(p))}">${main(p) ? fmt(main(p)) : '0'}</em><span class="bar"><i class="${main(p) > 0 ? 'good' : ''}" style="width:${bar(p)}%"></i></span><small>${small(p)}</small></div>`).join('')}</div>`;
async function roundEnd(my) {
  const sc = S.score, mx = Math.max(1, ...sc.map(Math.abs)), bestS = Math.max(...sc), worst = Math.min(...sc); mood = sc.map(v => v === bestS ? 'glad' : v === worst ? 'hurt' : 'calm');
  const mine = sc[0] === bestS; if (mine) { FX.party(3); Sound.play('fanfare'); } else if (sc[0] === worst) Sound.play('sad');
  const early = ['hearts', 'queens', 'men', 'king'].includes(S.type) && S.trickNo <= 13 ? 'Nothing left to lose, so the round stops here. ' : '', nx = S.deals[S.deal + 1];
  const head = sc[0] === 0 && bestS === 0 ? 'Clean hands' : mine ? 'Your round' : sc[0] === worst ? 'That one hurt' : 'Round over';
  open(`<h2>${head}</h2><p>${early}${single ? ROUND[S.type].pl + '.' : `Round ${S.deal + 1} of ${S.deals.length}, ${ROUND[S.type].pl}.`}</p>${facesRows([0, 1, 2, 3].sort((a, b) => sc[b] - sc[a]), p => sc[p], p => single ? '' : 'total ' + fmt(S.totals[p]), p => Math.abs(sc[p]) / mx * 100)}
   <div class="row"><button class="btn" data-main>${single ? 'Play it again' : nx ? 'Next: ' + ROUND[nx].pl : 'Final result'}</button>${single ? '<button class="btn alt" data-menu>Menu</button>' : ''}</div>`);
  const k = await ask('[data-main]', '[data-menu]'); if (my !== run) return false;
  if (k === 1) { store.set('save', null); menu(); return false; } if (single) { begin({ deals: [S.type] }, true); return false; } close(); return true;
}
function gameEnd() {
  const o = [0, 1, 2, 3].sort((a, b) => S.totals[b] - S.totals[a]), mx = Math.max(1, ...S.totals.map(Math.abs)), place = S.totals.filter(v => v > S.totals[0]).length, draw = S.totals.filter(v => v === S.totals[o[0]]).length > 1; mood = S.totals.map((v, p) => v === S.totals[o[0]] ? 'glad' : p === o[3] ? 'hurt' : 'calm');
  $('hud').hidden = true; $('seats').innerHTML = $('board').innerHTML = $('cards').innerHTML = ''; World.set('lottery'); store.set('save', null);
  if (!place) { FX.party(12); } Sound.play(place < 2 ? 'fanfare' : 'sad');
  open(`<h2>${!place && draw ? 'Remis!' : ['You won!', 'Second place', 'Third place', 'Last this time'][place]}</h2><p>${draw ? 'A draw: the top score is shared.' : place ? NAMES[o[0]] + ' takes the game.' : 'Brawo! The table is yours.'}</p>${facesRows(o, p => S.totals[p], () => '', p => Math.abs(S.totals[p]) / mx * 100)}<div class="row"><button class="btn" data-main>New game</button><button class="btn alt" data-sh>Score sheet</button><button class="btn alt" data-menu>Menu</button></div>`);
  on('[data-main]', () => begin({ deals: S.deals })); on('[data-menu]', menu); on('[data-sh]', () => sheet(gameEnd));
}
function sheet(then) {
  const rows = S.sheet.map(r => `<tr><th>${ROUND[r.type].pl}${r.trump >= 0 ? ' ' + Art.suitSvg(r.trump) : ''}</th>${r.score.map(v => `<td class="${cls(v)}">${v ? fmt(v) : '0'}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="5" style="text-align:left">The first round is still being played.</td></tr>';
  open(`<h2>Scores</h2><table><thead><tr><th>Round</th>${SHORT.map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>${rows}</tbody><tfoot><tr><th>Total</th>${S.totals.map(v => `<td class="${cls(v)}">${v ? fmt(v) : '0'}</td>`).join('')}</tr></tfoot></table><div class="row"><button class="btn" data-main>Back</button></div>`);
  on('[data-main]', then || close);
}
function lastTrick() {
  if (!S.last) return; open(`<h2>Last trick</h2><p>${S.last.w ? NAMES[S.last.w] + ' took it' : 'You took it'}${S.last.pts ? ', ' + fmt(S.last.pts) : ''}.</p><div class="lastc"></div><div class="row"><button class="btn" data-main>Back</button></div>`);
  for (const t of S.last.cards) { const f = document.createElement('figure'); f.className = t.p === S.last.w ? 'w' : ''; f.append(Art.clone(t.c, S.type), SHORT[t.p]); $('panel').querySelector('.lastc').append(f); } on('[data-main]', close);
}
function rules(then) {
  open(`<h2>How to play</h2><p>Four players, 13 cards each, aces high. The deal moves to the left each round, and the player on the dealer’s left leads. Play goes clockwise. Follow the suit that was led if you can, otherwise play anything. The highest card of the led suit takes the trick and leads the next one.</p>
  <h3>First you lose points</h3><p>In these seven rounds you can lead a heart only when hearts are all you have left.</p><ul>${['tricks', 'hearts', 'queens', 'men', 'king', 'seventh', 'robber'].map(t => `<li><b>${ROUND[t].pl}</b> (${ROUND[t].en.toLowerCase()}): ${ROUND[t].rule}</li>`).join('')}</ul>
  <h3>Then you win them back</h3><ul><li><b>Odgrywka</b>: four rounds with a trump suit. Each player deals once and names the trump from their first five cards. You may lead any suit, hearts included. A trump beats any other suit, and you never have to play one. Every trick earns 25.</li><li><b>Loteryjka</b>: whoever holds the eight of hearts starts by playing it. Only an eight can start a row, and each row grows up and down one card at a time. Play if you can, pass if you can’t. First out gets 800, second 500.</li></ul>
  <p>All penalties and prizes cancel out, so the four totals always add up to zero. The short game leaves out Rozbójnik and Loteryjka, which balance each other.</p>
  <div class="row"><button class="btn" data-main>Back</button></div>`, 'sheet rules'); on('[data-main]', then || close);
}
const seg = (id, label, opts, v) => `<fieldset><legend>${label}</legend><div class="seg">${opts.map(([k, t]) => `<label><input type="radio" id="${id}-${k}" name="${id}" value="${k}" ${String(v) === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
const settings = () => `<div class="opts">${seg('level', 'Opponents', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], prefs.level)}${seg('speed', 'Speed', [['normal', 'Normal'], ['fast', 'Fast']], prefs.speed)}${seg('sound', 'Sound', [['true', 'On'], ['false', 'Off']], prefs.sound)}${seg('music', 'Music', [['true', 'On'], ['false', 'Off']], prefs.music)}</div>`;
function wireSettings() { $('panel').querySelectorAll('.seg input').forEach(i => { i.onchange = () => { prefs[i.name] = /sound|music/.test(i.name) ? i.value === 'true' : i.value; store.set('prefs', prefs); if (i.name === 'sound') Sound.set(prefs.sound); if (i.name === 'music') Sound.setMusic(prefs.music); }; }); }
function pause() {
  open(`<h2>Menu</h2>${settings()}<div class="row"><button class="btn" data-main>Back to the table</button><button class="btn alt" data-rules>How to play</button><button class="btn alt" data-quit>Leave table</button></div><p style="margin-top:12px;font-size:15px">Your game is kept in this browser, so you can leave and continue it later.</p>`);
  wireSettings(); on('[data-main]', close); on('[data-rules]', () => rules(pause)); on('[data-quit]', menu);
}
function menu() {
  run++; waiting = null; busy = false; FX.clear(); $('hud').hidden = true; $('seats').innerHTML = $('board').innerHTML = $('cards').innerHTML = $('banner').innerHTML = ''; hand = []; table = []; laid = []; say();
  World.set('menu'); FX.air = 'menu'; Sound.ambience('menu'); const sv = store.get('save');
  const p = open(`<div class="hero"><div><h1>Kierki</h1><p>Seven rounds to dodge, five to win it all back, against three members of the family who show no mercy.</p></div><div class="fan"></div>
   <div class="row" style="margin:0">${sv ? '<button class="btn" data-cont data-main>Continue</button>' : ''}<button class="btn ${sv ? 'alt' : ''}" data-full ${sv ? '' : 'data-main'}>Full game, 12 rounds</button><button class="btn alt" data-short>Short game, 10 rounds</button><button class="btn alt" data-rules>How to play</button></div></div>
   ${settings()}<div><h2 style="margin-bottom:10px">Or play a single round</h2><div class="worlds">${Object.entries(ROUND).map(([k, r]) => `<button class="tile" data-w="${k}" style="--a:${r.a}"><h3>${r.pl}</h3><span>${r.en}</span></button>`).join('')}</div></div>`, 'menu');
  p.style.background = 'none';
  [[10, 'queens', -118, -19], [5, 'seventh', -62, -9], [24, 'king', 0, 0], [35, 'men', 62, 10], [48, 'robber', 118, 19]].forEach(([c, k, x, r]) => { const cv = Art.clone(c, k); cv.style.setProperty('--x', x + 'px'); cv.style.setProperty('--r', r + 'deg'); if (c === 24) cv.style.zIndex = 2; p.querySelector('.fan').append(cv); });
  p.querySelectorAll('.tile').forEach(b => { const k = b.dataset.w; b.append(Art.clone(ROUND[k].tile ?? ROUND[k].show[0], k)); b.onpointerenter = b.onfocus = () => { World.set(k); FX.air = k; }; b.onpointerleave = b.onblur = () => { if (!$('panel').querySelector('.menu')) return; World.set('menu'); FX.air = 'menu'; }; });
  wireSettings(); on('[data-cont]', () => resume(sv)); on('[data-full]', () => begin({})); on('[data-short]', () => begin({ deals: E.SHORT })); on('[data-rules]', () => rules(menu)); on('[data-w]', b => begin({ deals: [b.dataset.w] }, true));
}
async function begin(opt, one = false) { Sound.wake(); const my = ++run; single = one; FX.clear(); if (one && opt.deals[0] === 'trump') opt.first = 0; S = E.create(opt); save(); if (!await intro(my)) return; setTable(true); await wait(700); loop(my); }
function resume(sv) { Sound.wake(); const my = ++run; S = sv.state; single = sv.single; close(); setTable(true); loop(my); }

$('b-hint').onclick = () => { if (!waiting) return; const a = KierkiAI.chooseCard(E.viewFor(S, 0), 'hard'), o = hand.find(x => x.c === a.card); hand.forEach(x => x.el.classList.toggle('hint', x === o)); };
$('b-last').onclick = lastTrick; $('b-sheet').onclick = () => sheet(); $('b-menu').onclick = pause;
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('hud').hidden) { const m = $('panel').querySelector('.sheet [data-main]'); if ($('panel').hidden) pause(); else if (m && m.textContent.startsWith('Back')) m.click(); }
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && waiting && $('panel').hidden) { const ok = hand.filter(o => !o.el.disabled), i = ok.findIndex(o => o.el === document.activeElement), d = e.key === 'ArrowRight' ? 1 : -1; ok[i < 0 ? 0 : (i + d + ok.length) % ok.length]?.el.focus(); e.preventDefault(); }
});
// Phones allow sound only from a finished tap, not from the first touch. Every tap tries again, in case the phone paused it.
for (const k of ['touchend', 'click', 'keydown']) addEventListener(k, () => { if (!prefs.sound) return; Sound.wake(); Sound.ambience(); }, { capture: true });

World.init($('bg'), still); FX.init($('fx'), still); if (!prefs.music) Sound.setMusic(false); if (!prefs.sound) Sound.set(false);
let last = performance.now(); const tick = now => { const dt = Math.min(200, now - last); last = now; World.frame(now, dt); FX.frame(now, dt); requestAnimationFrame(tick); }; requestAnimationFrame(tick);

function boot(d) { const go = () => { if (d && d.playing) { const sv = store.get('save') || d.save; if (sv) return resume(sv); } menu(); }; Promise.race([Promise.all([document.fonts.load('800 60px "Alegreya Sans"'), document.fonts.load('800 60px "Grenze Gotisch"', 'Kł')]), new Promise(r => setTimeout(r, 2500))]).then(go, go); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ playing: !$('hud').hidden, save: S && S.phase !== 'gameEnd' ? { state: S, single } : null }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
