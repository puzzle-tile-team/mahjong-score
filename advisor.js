(function (root) {
  const M = typeof module !== 'undefined' && module.exports ? require('./mahjong.js') : root.Mahjong;
  const isHonor = (t) => t >= 27;
  const isYaochu = (t) => t >= 27 || t % 9 === 0 || t % 9 === 8;
  const isSanmaBlocked = (sanma, t) => sanma && t >= 1 && t <= 7;

  function stdShanten(c, meldCount) {
    let best = 8;
    const rec = (i, m, t, p) => {
      while (i < 34 && c[i] === 0) i++;
      if (i >= 34) {
        const s = 8 - 2 * m - Math.min(t, 4 - m) - p;
        if (s < best) best = s;
        return;
      }
      if (c[i] >= 3) { c[i] -= 3; rec(i, m + 1, t, p); c[i] += 3; }
      if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; rec(i, m + 1, t, p); c[i]++; c[i + 1]++; c[i + 2]++; }
      if (m + t < 4 || !p) {
        if (c[i] >= 2 && !p) { c[i] -= 2; rec(i, m, t, 1); c[i] += 2; }
        if (m + t < 4) {
          if (c[i] >= 2) { c[i] -= 2; rec(i, m, t + 1, p); c[i] += 2; }
          if (i < 27 && i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; rec(i, m, t + 1, p); c[i]++; c[i + 1]++; }
          if (i < 27 && i % 9 <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; rec(i, m, t + 1, p); c[i]++; c[i + 2]++; }
        }
      }
      c[i]--; rec(i, m, t, p); c[i]++;
    };
    rec(0, meldCount, 0, 0);
    return best;
  }

  function chiitoiShanten(c) {
    let pairs = 0; let kinds = 0;
    c.forEach((n) => { if (n >= 2) pairs++; if (n >= 1) kinds++; });
    return 6 - pairs + Math.max(0, 7 - kinds);
  }

  const YAO = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  function kokushiShanten(c) {
    let kinds = 0; let pair = 0;
    YAO.forEach((t) => { if (c[t]) kinds++; if (c[t] >= 2) pair = 1; });
    return 13 - kinds - pair;
  }

  function shanten(c, meldCount) {
    let s = stdShanten(c.slice(), meldCount);
    if (meldCount === 0) s = Math.min(s, chiitoiShanten(c), kokushiShanten(c));
    return s;
  }

  function countsOf(hand) { const c = new Array(34).fill(0); hand.forEach((t) => c[t]++); return c; }

  function meldTiles(m) {
    if (m.type === 'chi') return [m.tile, m.tile + 1, m.tile + 2];
    return new Array(m.type === 'pon' ? 3 : 4).fill(m.tile);
  }

  function yakuTargets(c, st) {
    const melds = st.melds || [];
    const mc = melds.length;
    const menzen = melds.every((m) => m.type === 'ankan');
    const openMelds = melds;
    const mTiles = [].concat(...melds.map(meldTiles));
    const out = [];
    const keep = (pred) => c.map((n, t) => (pred(t) ? n : 0));
    const k = (h) => (menzen ? h : h - 1);

    // 役牌
    const yakuhai = [];
    [31, 32, 33].forEach((t) => yakuhai.push({ t, name: `役牌 ${M.tileName(t)}` }));
    yakuhai.push({ t: 27 + st.bakaze, name: `場風 ${M.tileName(27 + st.bakaze)}` });
    if (!st.sanma || st.jikaze <= 2) yakuhai.push({ t: 27 + st.jikaze, name: `自風 ${M.tileName(27 + st.jikaze)}` });
    const seen = new Set();
    yakuhai.forEach(({ t, name }) => {
      if (seen.has(t)) { const prev = out.find((o) => o.tile === t); if (prev) { prev.name += '・' + name.split(' ')[0]; prev.han++; } return; }
      seen.add(t);
      if (melds.some((m) => m.type !== 'chi' && m.tile === t)) { out.push({ name, tile: t, han: 1, dist: -2, note: '鳴いて確定' }); return; }
      if (c[t] >= 3) {
        const r = c.slice(); r[t] -= 3;
        out.push({ name, tile: t, han: 1, dist: stdShanten(r, mc + 1), note: '刻子あり（確定）' });
      } else if (c[t] === 2) {
        const r = c.slice(); r[t] -= 2;
        out.push({ name, tile: t, han: 1, dist: 1 + stdShanten(r, mc + 1), note: 'あと1枚で刻子（ポン可）', need: [t] });
      }
    });

    // タンヤオ
    if (!mTiles.some(isYaochu)) {
      const bad = c.reduce((a, n, t) => a + (isYaochu(t) ? n : 0), 0);
      out.push({ name: '断么九', han: 1, dist: stdShanten(keep((t) => !isYaochu(t)), mc), note: bad ? `1・9・字牌が${bad}枚（切っていく）` : '1・9・字牌なし' });
    }

    // 混一色・清一色
    for (let s = 0; s < 3; s++) {
      if (st.sanma && s === 0) continue;
      if (mTiles.some((t) => t < 27 && Math.floor(t / 9) !== s)) continue;
      const other = c.reduce((a, n, t) => a + (t < 27 && Math.floor(t / 9) !== s ? n : 0), 0);
      if (other > 5) continue;
      const suit = ['萬子', '筒子', '索子'][s];
      const hon = stdShanten(keep((t) => isHonor(t) || Math.floor(t / 9) === s), mc);
      const honors = c.reduce((a, n, t) => a + (isHonor(t) ? n : 0), 0) + mTiles.filter(isHonor).length;
      if (!mTiles.some(isHonor)) {
        const chin = stdShanten(keep((t) => t < 27 && Math.floor(t / 9) === s), mc);
        out.push({ name: `清一色（${suit}）`, han: k(6), dist: chin, note: `${suit}以外が${other + honors}枚` });
      }
      out.push({ name: `混一色（${suit}）`, han: k(3), dist: hon, note: `${suit}と字牌以外が${other}枚` });
    }

    // 対々和
    if (!melds.some((m) => m.type === 'chi')) {
      let T = mc; let P = 0;
      c.forEach((n) => { if (n >= 3) T++; else if (n === 2) P++; });
      const dist = 8 - 2 * T - Math.min(P, 5 - T);
      out.push({ name: '対々和', han: 2, dist, note: `刻子${T}・対子${P}` });
    }

    // 七対子・国士
    if (mc === 0) {
      const pairs = c.filter((n) => n >= 2).length;
      out.push({ name: '七対子', han: 2, dist: chiitoiShanten(c), note: `対子${pairs}組` });
      const ks = kokushiShanten(c);
      if (ks <= 4) out.push({ name: '国士無双', han: 13, dist: ks, note: '1・9・字牌13種' });
    }

    // 一気通貫・三色同順（形を固定して残りで計算）
    const forced = (tiles, name, han) => {
      const r = c.slice(); let missing = 0;
      const meldSeq = melds.filter((m) => m.type === 'chi').map((m) => m.tile);
      let fixed = 0;
      for (let i = 0; i < tiles.length; i += 3) {
        const start = tiles[i];
        if (meldSeq.includes(start)) { fixed++; continue; }
        for (let j = 0; j < 3; j++) { const t = tiles[i + j]; if (r[t] > 0) r[t]--; else missing++; }
      }
      if (missing > 3) return;
      const otherOpen = melds.filter((m) => !(m.type === 'chi' && tiles.includes(m.tile))).length;
      if (otherOpen + 3 > 4) return;
      out.push({ name, han, dist: missing + stdShanten(r, otherOpen + 3), note: missing ? `あと${missing}種` : '形がそろっている' });
    };
    for (let s = 0; s < 3; s++) {
      if (st.sanma && s === 0) continue;
      const b = s * 9;
      forced([b, b + 1, b + 2, b + 3, b + 4, b + 5, b + 6, b + 7, b + 8], `一気通貫（${['萬子', '筒子', '索子'][s]}）`, k(2));
    }
    if (!st.sanma) {
      for (let n = 0; n < 7; n++) forced([n, n + 1, n + 2, 9 + n, 10 + n, 11 + n, 18 + n, 19 + n, 20 + n], `三色同順（${n + 1}${n + 2}${n + 3}）`, k(2));
    }

    if (menzen) out.push({ name: 'リーチ', han: 1, dist: shanten(c, mc), note: '門前ならどの形でも付けられる' });

    // 同じ役は一番近いものだけ
    const best = {};
    out.forEach((o) => {
      const key = o.name.replace(/（.*）/, '');
      if (!best[key] || o.dist < best[key].dist) best[key] = o;
    });
    return Object.values(best).sort((a, b) => a.dist - b.dist || b.han - a.han);
  }

  function ukeire(c, meldCount, st, base) {
    const list = [];
    for (let t = 0; t < 34; t++) {
      if (isSanmaBlocked(st.sanma, t)) continue;
      const own = c[t];
      if (own >= 4) continue;
      c[t]++;
      const s = shanten(c, meldCount);
      c[t]--;
      if (s < base) list.push({ tile: t, remaining: Math.max(0, 4 - M.visibleCount(st, t)) });
    }
    return list;
  }

  function discardPriority(t, st) {
    if (t >= 27) {
      const yakuhai = t >= 31 || t === 27 + st.bakaze || t === 27 + st.jikaze;
      return yakuhai ? 1 : 0;
    }
    const n = t % 9;
    if (n === 0 || n === 8) return 2;
    if (n === 1 || n === 7) return 3;
    return 4;
  }

  function advise(st) {
    const mc = (st.melds || []).length;
    const hand = st.hand;
    const c = countsOf(hand);
    const cur = shanten(c, mc);
    const rows = [];
    const done = new Set();
    hand.forEach((t) => {
      if (done.has(t)) return;
      done.add(t);
      const r = c.slice(); r[t]--;
      const s = shanten(r, mc);
      const uk = ukeire(r, mc, st, s);
      const yaku = yakuTargets(r, st);
      rows.push({
        discard: t, shanten: s, ukeire: uk, ukeireCount: uk.reduce((a, u) => a + u.remaining, 0),
        yaku, bestYaku: Math.min(99, ...yaku.filter((y) => y.name !== 'リーチ').map((y) => y.dist)),
        priority: discardPriority(t, st),
        menzen: (st.melds || []).every((m) => m.type === 'ankan'),
      });
    });
    rows.sort((a, b) => a.shanten - b.shanten || b.ukeireCount - a.ukeireCount || a.bestYaku - b.bestYaku || a.priority - b.priority);
    return { current: cur, rows };
  }

  const api = { advise, shanten, stdShanten, yakuTargets, countsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Advisor = api;
})(this);
