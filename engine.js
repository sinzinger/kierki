/* Kierki rules engine, after https://pl.wikipedia.org/wiki/Kierki (the Kurnik.pl variant, four players). No DOM, no timers: state is plain JSON and every change goes
   through apply(state, action). A server or a peer can run this same file unchanged.
   Card = 0..51, suit = floor(c/13) [0 spades, 1 hearts, 2 diamonds, 3 clubs], rank = c%13 [0 = two .. 12 = ace]. */
const Kierki = (() => {
  const suit = c => (c / 13) | 0, rank = c => c % 13;
  const J = 9, Q = 10, K = 11, EIGHT = 6, KING_H = 13 + K, EIGHT_H = 13 + EIGHT;
  const FULL = ['tricks', 'hearts', 'queens', 'men', 'king', 'seventh', 'robber', 'trump', 'trump', 'trump', 'trump', 'lottery'];
  const SHORT = FULL.filter(t => t !== 'robber' && t !== 'lottery');
  // House rule: in rounds 1-7 a heart may be led only from a hand of nothing but hearts.
  // (Wikipedia has this for rounds 2, 5 and 7 only.) Free in the trump rounds.
  const NO_HEART_LEAD = { tricks: 1, hearts: 1, queens: 1, men: 1, king: 1, seventh: 1, robber: 1 };
  // House rule: the 3rd, 7th and last trick. Wikipedia has only the 7th and last at 75; three at 50 keep the
  // round at 150 in all, so the four totals still cancel out.
  const MARKED = [3, 7, 13], MARKED_COST = 50;
  const LOTTERY_PRIZES = [800, 500];

  // Small seeded generator, its state lives in the game state so that a game can be replayed.
  function rand(s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function create({ deals = FULL, seed = (Math.random() * 2 ** 31) | 0, first = null } = {}) {
    const s = { v: 1, rng: seed, deals: [...deals], deal: -1, totals: [0, 0, 0, 0], sheet: [], phase: 'idle' };
    s.first = first ?? (rand(s) * 4) | 0;
    nextDeal(s);
    return s;
  }

  function nextDeal(s) {
    s.deal++;
    if (s.deal >= s.deals.length) { s.phase = 'gameEnd'; return s; }
    s.type = s.deals[s.deal];
    const d = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) { const j = (rand(s) * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    s.hands = [0, 1, 2, 3].map(p => d.slice(p * 13, p * 13 + 13).sort((a, b) => a - b));
    s.peek = [0, 1, 2, 3].map(p => d.slice(p * 13, p * 13 + 5)); // the trump is named on the first five cards
    s.dealer = (s.first + s.deal) % 4; s.leader = (s.dealer + 1) % 4; // the deal moves left, the dealer's left leads
    // House rule: in the lottery only eights open a row, and the eight of hearts is always the first card.
    s.turn = s.type === 'trump' ? s.dealer : s.type === 'lottery' ? s.hands.findIndex(h => h.includes(EIGHT_H)) : s.leader;
    s.start = EIGHT;
    s.trump = -1; s.trick = []; s.last = null; s.trickNo = 1;
    s.score = [0, 0, 0, 0]; s.won = [0, 0, 0, 0];
    s.seen = []; s.voids = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    s.board = [null, null, null, null]; s.out = [];
    s.phase = s.type === 'trump' ? 'chooseTrump' : 'play';
    return s;
  }

  // Rank that opens a row. Lotteries saved half-way under earlier rules keep the rank they began with.
  const startRank = s => s.start >= 0 ? s.start : s.start == null ? 5 : EIGHT;
  function legal(s, p = s.turn) {
    const h = s.hands[p];
    if (s.phase !== 'play' || p !== s.turn) return [];
    if (s.type === 'lottery' && startRank(s) === EIGHT && h.includes(EIGHT_H) && s.board.every(b => !b)) return [EIGHT_H]; // always the first card
    if (s.type === 'lottery') return h.filter(c => {
      const b = s.board[suit(c)], r = rank(c);
      return b ? r === b[0] - 1 || r === b[1] + 1 : r === startRank(s);
    });
    if (s.trick.length) {
      const f = h.filter(c => suit(c) === suit(s.trick[0].c));
      return f.length ? f : h.slice();
    }
    if (NO_HEART_LEAD[s.type]) {
      const f = h.filter(c => suit(c) !== 1);
      return f.length ? f : h.slice();
    }
    return h.slice();
  }

  // Points one card carries by itself in this kind of deal.
  function cardPoints(type, c) {
    const r = rank(c); let v = 0;
    if ((type === 'hearts' || type === 'robber') && suit(c) === 1) v -= 20;
    if ((type === 'queens' || type === 'robber') && r === Q) v -= 60;
    if ((type === 'men' || type === 'robber') && (r === J || r === K)) v -= 30;
    if ((type === 'king' || type === 'robber') && c === KING_H) v -= 150;
    return v;
  }
  function trickPoints(type, cards, no) {
    if (type === 'trump') return 25;
    let v = 0;
    for (const c of cards) v += cardPoints(type, c);
    if (type === 'tricks' || type === 'robber') v -= 20;
    if ((type === 'seventh' || type === 'robber') && MARKED.includes(no)) v -= MARKED_COST;
    return v;
  }
  function winning(trick, trump) {
    let b = trick[0];
    for (const t of trick) {
      if (suit(t.c) === suit(b.c) ? rank(t.c) > rank(b.c) : suit(t.c) === trump) b = t;
    }
    return b;
  }
  // Card rounds stop as soon as nothing is left to lose.
  function leftToLose(s) {
    if (!{ hearts: 1, queens: 1, men: 1, king: 1 }[s.type]) return true;
    return s.hands.some(h => h.some(c => cardPoints(s.type, c)));
  }

  function endDeal(s, ev) {
    s.phase = 'dealEnd';
    for (let p = 0; p < 4; p++) s.totals[p] += s.score[p];
    s.sheet.push({ type: s.type, trump: s.trump, score: [...s.score] });
    ev.push({ e: 'dealEnd' });
  }

  // Actions: {trump:0..3}, {card:c}, {pass:true}, {next:true}. Returns the events to show.
  function apply(s, a) {
    const ev = [], p = s.turn;
    if (a.next) {
      if (s.phase !== 'dealEnd') throw Error('deal not over');
      nextDeal(s); ev.push({ e: s.phase === 'gameEnd' ? 'gameEnd' : 'deal' }); return ev;
    }
    if (a.trump != null) {
      if (s.phase !== 'chooseTrump' || !(a.trump >= 0 && a.trump < 4)) throw Error('no trump to choose');
      s.trump = a.trump; s.phase = 'play'; s.turn = s.leader; return [{ e: 'trump', p, suit: a.trump }];
    }
    const ok = legal(s);
    if (a.pass) {
      if (s.phase !== 'play' || s.type !== 'lottery' || ok.length) throw Error('cannot pass');
      ev.push({ e: 'pass', p }); s.turn = nextIn(s, p); return ev;
    }
    const c = a.card;
    if (!ok.includes(c)) throw Error('illegal card ' + c);
    s.hands[p].splice(s.hands[p].indexOf(c), 1);
    s.seen.push(c);
    ev.push({ e: 'play', p, c });

    if (s.type === 'lottery') {
      const b = s.board[suit(c)], r = rank(c);
      if (!b) s.board[suit(c)] = [r, r]; else if (r < b[0]) b[0] = r; else b[1] = r;
      if (!s.hands[p].length) {
        const pts = LOTTERY_PRIZES[s.out.length];
        s.out.push(p); s.score[p] += pts; ev.push({ e: 'out', p, place: s.out.length, pts });
        if (s.out.length === LOTTERY_PRIZES.length) { endDeal(s, ev); return ev; }
      }
      s.turn = nextIn(s, p); return ev;
    }

    if (s.trick.length && suit(c) !== suit(s.trick[0].c)) s.voids[p][suit(s.trick[0].c)] = 1;
    s.trick.push({ p, c });
    if (s.trick.length < 4) { s.turn = (p + 1) % 4; return ev; }
    const w = winning(s.trick, s.trump).p, pts = trickPoints(s.type, s.trick.map(t => t.c), s.trickNo);
    s.score[w] += pts; s.won[w]++;
    ev.push({ e: 'trick', w, pts, no: s.trickNo, cards: s.trick });
    s.last = { w, pts, cards: s.trick }; s.trick = []; s.turn = s.leader = w; s.trickNo++;
    if (!s.hands[0].length || !leftToLose(s)) endDeal(s, ev);
    return ev;
  }
  const nextIn = (s, p) => { do p = (p + 1) % 4; while (!s.hands[p].length); return p; };

  // Cards a seat has picked up so far: five until the trump is named, then all.
  const visible = (s, p) => [...(s.phase === 'chooseTrump' && s.peek ? s.peek[p] : s.hands[p])];

  // What one seat may know. Computer players, and later remote players, get only this.
  function viewFor(s, p) {
    const v = JSON.parse(JSON.stringify(s));
    v.me = p; v.counts = s.hands.map(h => h.length); v.rng = 0;
    v.hands = s.hands.map((h, i) => i === p ? visible(s, p) : null); delete v.peek;
    return v;
  }
  function copy(s) { // for look-ahead only: no history
    return { type: s.type, phase: s.phase, turn: s.turn, leader: s.leader, trump: s.trump, trickNo: s.trickNo,
      hands: s.hands.map(h => h.slice()), trick: s.trick.slice(), score: s.score.slice(), won: [0, 0, 0, 0],
      totals: [0, 0, 0, 0], sheet: [], seen: [], voids: [[], [], [], []], out: s.out.slice(), start: startRank(s),
      board: s.board.map(b => b && b.slice()) };
  }

  return { FULL, SHORT, NO_HEART_LEAD, MARKED, KING_H, LOTTERY_PRIZES, suit, rank, create, legal, apply, visible, startRank, viewFor, copy, winning, cardPoints, trickPoints };
})();
if (typeof module !== 'undefined') module.exports = Kierki;
