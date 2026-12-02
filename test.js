const M = require('./mahjong.js');
const P = (n) => 9 + n - 1, MN = (n) => n - 1, S = (n) => 18 + n - 1;
const base = { melds: [], tsumo: false, bakaze: 0, jikaze: 1, dora: 0, honba: 0 };
function run(name, o, expect) {
  const r = M.analyze(Object.assign({}, base, o));
  const got = r.ok ? `${r.yakumanCount ? 'Y' + r.yakumanCount : r.han + 'h' + r.fuTotal}f ${r.points.total}` : 'ERR ' + r.error;
  console.log((got === expect ? 'OK  ' : 'FAIL') + ' ' + name + ' => ' + got + (r.ok ? ' [' + r.yaku.map((y) => y.name + y.han).join(',') + '] wait=' + r.wait : ''));
}
const user = [P(1), P(2), P(7), P(8), P(9), 32, 32, 33, 33, 33, MN(9), MN(9), MN(9), P(3)];
run('user ron 3p', { hand: user, winTile: P(3) }, '3h50f 6400');
run('user tsumo 3p', { hand: user, winTile: P(3), tsumo: true }, '4h40f 8000');
run('user ron 9m shanpon', { hand: user, winTile: MN(9) }, '3h50f 6400');
run('user dealer ron', { hand: user, winTile: P(3), jikaze: 0 }, '3h50f 9600');
const pin = [MN(2), MN(3), MN(4), P(5), P(6), P(7), S(3), S(4), S(5), S(6), S(7), P(2), P(2), S(8)];
run('pinfu tanyao ron', { hand: pin, winTile: S(8) }, '2h30f 2000');
run('pinfu tanyao tsumo', { hand: pin, winTile: S(8), tsumo: true }, '3h20f 2600');
run('riichi pinfu tsumo dealer', { hand: pin, winTile: S(8), tsumo: true, riichi: true, jikaze: 0 }, '4h20f 7800');
const chi = [MN(1), MN(1), P(4), P(4), P(7), P(7), S(2), S(2), S(9), S(9), 27, 27, 33, 33];
run('chiitoi ron', { hand: chi, winTile: 33 }, '2h25f 1600');
run('chiitoi riichi tsumo', { hand: chi, winTile: 33, tsumo: true, riichi: true }, '4h25f 6400');
run('noyaku', { hand: [MN(1), MN(2), MN(3), P(4), P(5), P(6), S(7), S(8), S(9), MN(5), MN(5), MN(5), P(9), P(9)], winTile: MN(5) }, 'ERR');
const kok = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33, 33];
run('kokushi', { hand: kok, winTile: 33 }, 'Y1f 32000');
run('open tanyao pon', { hand: [MN(2), MN(3), MN(4), P(5), P(6), P(7), S(3), S(4), S(6), S(6), S(2)], melds: [{ type: 'pon', tile: P(8) }], winTile: S(2) }, '1h30f 1000');
run('chinitsu ittsu', { hand: [MN(1), MN(2), MN(3), MN(4), MN(5), MN(6), MN(7), MN(8), MN(9), MN(2), MN(3), MN(4), MN(5), MN(5)], winTile: MN(5), riichi: true }, '');
run('daisangen', { hand: [31,31,31,32,32,32,33,33,MN(1),MN(2),MN(3),P(5),P(5),33], winTile: 33 }, 'Y1f 32000');
// sanma
const sb = Object.assign({}, base, { sanma: true });
const sh = [P(2), P(3), P(4), P(5), P(6), P(7), S(3), S(4), S(6), S(7), S(8), 31, 31];
const w = M.findWaits(Object.assign({}, sb, { hand: sh, nuki: 1, doraIndicators: [P(4)] }));
w.forEach((x) => console.log('wait', M.tileName(x.tile), x.remaining, x.ron.ok ? x.ron.points.total : 'noyaku', x.tsumo.ok ? x.tsumo.points.total + ' ' + x.tsumo.points.pays.map((p) => p.who + p.amount + 'x' + p.n).join(',') : 'noyaku'));
run('sanma riichi tsumo mangan ツモ損', Object.assign({}, sb, { hand: sh.concat([S(5)]), winTile: S(5), tsumo: true, riichi: true, nuki: 1, doraIndicators: [P(4)] }), '');
run('sanma setsu', Object.assign({}, sb, { setsu: true, hand: sh.concat([S(5)]), winTile: S(5), tsumo: true, riichi: true, nuki: 1, doraIndicators: [P(4)] }), '');
console.log(M.doraNext(0, true), M.doraNext(8, true), M.doraNext(30), M.doraNext(33), M.doraNext(17));
