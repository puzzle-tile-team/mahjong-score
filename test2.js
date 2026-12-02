const A = require('./advisor.js'); const M = require('./mahjong.js');
const P = (n) => 9 + n - 1, MN = (n) => n - 1, S = (n) => 18 + n - 1;
const st = { melds: [], bakaze: 0, jikaze: 1, sanma: false, doraIndicators: [], uraIndicators: [], nuki: 0 };
function show(hand, extra) {
  const s = Object.assign({}, st, extra || {}, { hand });
  const t0 = Date.now(); const r = A.advise(s);
  console.log('hand', hand.map(M.tileName).join(' '), 'cur', r.current, 'ms', Date.now() - t0);
  r.rows.slice(0, 4).forEach((x) => console.log('  切', M.tileName(x.discard), x.shanten, '受', x.ukeireCount, x.ukeire.map((u) => M.tileName(u.tile)).join(''), '|', x.yaku.slice(0, 4).map((y) => `${y.name}:${y.dist}`).join(', ')));
}
show([P(1), P(2), P(7), P(8), P(9), 32, 32, 33, 33, 33, MN(9), MN(9), MN(9), P(3)]);
show([MN(1), MN(4), MN(7), P(2), P(5), P(8), S(3), S(6), S(9), 27, 28, 31, 32, 33]);
show([MN(2), MN(3), MN(5), MN(6), P(3), P(4), P(4), S(5), S(6), S(7), S(8), 33, 33, 29]);
show([S(1), S(2), S(3), S(5), S(5), S(6), S(7), S(9), 31, 31, P(2), P(7), MN(4), 28]);
show([MN(1), MN(1), MN(1), MN(1), MN(2), MN(2), MN(2), MN(2), MN(3), MN(3), MN(3), MN(3), MN(5), MN(5)]);
