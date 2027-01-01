const E = require('../engine.js'), AI = require('../ai.js'), assert = require('assert');
const C = (s, r) => s * 13 + r;
assert.equal(E.trickPoints('robber', [C(1, 11)], 1), -220);          // K of hearts: trick, heart, man, king
assert.equal(E.winning([{ p: 0, c: C(0, 5) }, { p: 1, c: C(2, 12) }, { p: 2, c: C(0, 9) }, { p: 3, c: C(3, 0) }], -1).p, 2);
assert.equal(E.winning([{ p: 0, c: C(0, 12) }, { p: 1, c: C(3, 0) }, { p: 2, c: C(3, 4) }, { p: 3, c: C(0, 9) }], 3).p, 2);
{ // dealer names the trump, the player on the left leads
  const s = E.create({ deals: ['trump', 'lottery'], first: 2, seed: 9 }); assert.equal(s.turn, 2); E.apply(s, { trump: 1 }); assert.equal(s.turn, 3);
  while (s.phase !== 'dealEnd') E.apply(s, { card: E.legal(s)[0] }); E.apply(s, { next: true });
  for (let seed = 0; seed < 300; seed++) { // holder of 8 of hearts starts, rows open on eights only
    const l = E.create({ deals: ['lottery'], seed }); assert(l.hands[l.turn].includes(19)); assert.deepEqual(E.legal(l), [19]); const open = [0, 0, 0, 0];
    while (l.phase === 'play') { const L = E.legal(l); if (!L.length) { assert(l.hands[l.turn].every(c => E.rank(c) !== 6)); E.apply(l, { pass: true }); continue; } const c = L[seed % L.length]; if (!open[E.suit(c)]) { assert.equal(E.rank(c), 6); open[E.suit(c)] = 1; } E.apply(l, { card: c }); }
  }
  const n = E.create({ deals: ['tricks'], first: 1 }); assert.equal(n.turn, 2);
}
for (let no = 1; no <= 13; no++) { // third, seventh and last trick
  assert.equal(E.trickPoints('seventh', [0, 1, 2, 3], no), [3, 7, 13].includes(no) ? -50 : 0);
  assert.equal(E.trickPoints('robber', [0, 1, 2, 3], no), [3, 7, 13].includes(no) ? -70 : -20);
}
const want = { tricks: -260, hearts: -260, queens: -240, men: -240, king: -150, seventh: -150, robber: -1300, trump: 325, lottery: 1300 };
const play = (levels, opt) => {
  const s = E.create(opt); let n = 0;
  while (s.phase !== 'gameEnd') {
    assert(n++ < 3000);
    if (s.phase === 'dealEnd') {
      assert.equal(s.score.reduce((a, b) => a + b), want[s.type], s.type);
      E.apply(s, { next: true }); continue;
    }
    const L = E.legal(s);
    if (s.phase === 'play' && !s.trick.length && E.FULL.slice(0, 7).includes(s.type) && L.some(c => E.suit(c) === 1))
      assert(s.hands[s.turn].every(c => E.suit(c) === 1));
    if (s.phase === 'play' && s.type === 'trump' && !s.trick.length) assert.equal(L.length, s.hands[s.turn].length);
    const v = E.viewFor(s, s.turn);
    assert(v.hands.filter(Boolean).length === 1); assert(!v.peek);
    if (s.phase === 'chooseTrump') { assert.equal(v.hands[s.turn].length, 5); assert(v.hands[s.turn].every(c => s.hands[s.turn].includes(c))); }
    E.apply(s, AI.decide(v, levels[s.turn]));
  }
  assert.equal(s.totals.reduce((a, b) => a + b), 0);
  return s;
};
for (let i = 0; i < 300; i++) play(['easy', 'easy', 'easy', 'easy'], { seed: i });
for (let i = 0; i < 50; i++) play(['easy', 'easy', 'easy', 'easy'], { seed: i, deals: E.SHORT });
const a = play(['easy', 'easy', 'easy', 'easy'], { seed: 5 }); assert.equal(a.sheet.length, 12);
let t = 0, N = 12; const t0 = Date.now();
for (let i = 0; i < N; i++) { const s = play(['normal', 'easy', 'easy', 'easy'], { seed: i }); t += s.totals[0]; }
console.log('normal vs 3 easy, mean total per game:', t / N, 'ms/game', (Date.now() - t0) / N);
t = 0; for (let i = 0; i < 6; i++) t += play(['hard', 'normal', 'normal', 'normal'], { seed: i }).totals[0];
console.log('hard vs 3 normal:', t / 6);
console.log('all ok');
