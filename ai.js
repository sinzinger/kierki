/* Computer players. They see only Kierki.viewFor(state, seat), never the other hands.
   'easy' follows a rule of thumb. 'normal' and 'hard' guess the hidden cards many times over,
   play each guess to the end of the deal and take the card that came out best. */
const KierkiAI = (() => {
  const E = typeof Kierki !== 'undefined' ? Kierki : require('./engine.js');
  const { suit, rank } = E;
  const pick = a => a[(Math.random() * a.length) | 0];
  const best = (a, f) => { let b = a[0], v = -1e9; for (const x of a) { const y = f(x); if (y > v) { v = y; b = x; } } return b; };

  function thumb(s) {
    const L = E.legal(s), p = s.turn, h = s.hands[p];
    if (L.length < 2) return L[0];
    if (s.type === 'lottery') return best(L, c => { // open the way to cards still held, keep blockers
      const r = rank(c), m = E.startRank(s), d = Math.sign(r - m); let v = Math.abs(r - m) * .4;
      for (const x of h) if (x !== c && suit(x) === suit(c) && (!d || (rank(x) - r) * d > 0)) v += 2 + Math.abs(rank(x) - m) * .3;
      return v;
    });
    const led = s.trick.length ? suit(s.trick[0].c) : -1, lastSeat = s.trick.length === 3;
    const w = led < 0 ? null : E.winning(s.trick, s.trump);
    const beats = c => suit(c) === suit(w.c) ? rank(c) > rank(w.c) : suit(c) === s.trump;
    if (s.type === 'trump') {
      if (led < 0) return best(L, c => rank(c) === 12 ? 20 : rank(c) + (suit(c) === s.trump ? 3 : 0) - (rank(c) > 7 ? 3 : 0));
      const win = L.filter(beats);
      if (!win.length) return best(L, c => -rank(c) - (suit(c) === s.trump ? 20 : 0));
      if (lastSeat || suit(win[0]) !== led) return best(win, c => -rank(c));
      const top = best(win, rank);
      return rank(top) > 9 ? top : best(L, c => -rank(c));
    }
    const pain = c => -E.cardPoints(s.type, c);
    if (led < 0) return best(L, c => -rank(c) - pain(c) * .2 - (s.type === 'king' && suit(c) === 1 ? 9 : 0));
    if (suit(L[0]) !== led) return best(L, c => pain(c) * 1.5 + rank(c) + (s.type === 'king' && suit(c) === 1 ? rank(c) : 0));
    const under = L.filter(c => !beats(c));
    const costly = E.trickPoints(s.type, s.trick.map(t => t.c), s.trickNo) < 0;
    if (lastSeat && !costly) { const clean = L.filter(c => !pain(c)); if (clean.length && s.type !== 'tricks') return best(clean, rank); }
    if (under.length) return best(under, c => pain(c) * 1.5 + rank(c));
    return lastSeat ? best(L, c => rank(c) - pain(c)) : best(L, c => -rank(c) - pain(c));
  }

  // One guess at the hidden hands that fits the counts and the suits people have shown they lack.
  function guess(v) {
    const mine = new Set([...v.hands[v.me], ...v.seen]), un = [];
    for (let c = 0; c < 52; c++) if (!mine.has(c)) un.push(c);
    const free = s => [0, 1, 2, 3].filter(p => p !== v.me && !v.voids[p][s]).length;
    for (let tries = 0; tries < 12; tries++) {
      const need = v.counts.slice(); need[v.me] = 0;
      const hands = [[], [], [], []], order = un.map(c => [free(suit(c)) + Math.random() * .9, c]).sort((a, b) => a[0] - b[0]);
      let ok = true;
      for (const [, c] of order) {
        let tot = 0; const who = [];
        for (let p = 0; p < 4; p++) if (need[p] && (!v.voids[p][suit(c)] || tries === 11)) { who.push(p); tot += need[p]; }
        if (!who.length) { ok = false; break; }
        let x = Math.random() * tot, p = who[0];
        for (const q of who) { p = q; x -= need[q]; if (x < 0) break; }
        hands[p].push(c); need[p]--;
      }
      if (ok) { hands[v.me] = v.hands[v.me].slice(); return hands; }
    }
    return null;
  }

  function playOut(s) {
    let n = 0;
    while (s.phase === 'play' && n++ < 400) {
      const L = E.legal(s);
      if (!L.length) { E.apply(s, { pass: true }); continue; }
      E.apply(s, { card: Math.random() < .08 ? pick(L) : thumb(s) });
    }
    return s.score;
  }

  function chooseCard(v, level = 'normal') {
    const L = E.legal(v);
    if (!L.length) return { pass: true };
    if (L.length === 1) return { card: L[0] };
    if (level === 'easy') return { card: Math.random() < .12 ? pick(L) : thumb(v) };
    const sum = L.map(() => 0), rounds = level === 'hard' ? 160 : 14, stop = Date.now() + (level === 'hard' ? 110 : 45);
    for (let i = 0; i < rounds && (i < 4 || Date.now() < stop); i++) {
      const hands = guess(v); if (!hands) break;
      L.forEach((c, k) => {
        const s = E.copy({ ...v, hands });
        E.apply(s, { card: c });
        sum[k] += playOut(s)[v.me];
      });
    }
    return { card: L[sum.indexOf(Math.max(...sum))] };
  }

  function chooseTrump(v) {
    const h = v.hands[v.me];
    return { trump: best([0, 1, 2, 3], s => h.reduce((n, c) => suit(c) === s ? n + 3 + Math.max(0, rank(c) - 7) * .7 : n, 0)) };
  }
  const decide = (v, level) => v.phase === 'chooseTrump' ? chooseTrump(v) : chooseCard(v, level);
  return { decide, chooseCard, chooseTrump };
})();
if (typeof module !== 'undefined') module.exports = KierkiAI;
