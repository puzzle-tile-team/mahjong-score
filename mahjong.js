(function (root) {
  const SUITS = ['萬', '筒', '索'];
  const HONORS = ['東', '南', '西', '北', '白', '發', '中'];
  const WIND_NAMES = ['東', '南', '西', '北'];

  const tileName = (t) => (t < 27 ? (t % 9 + 1) + SUITS[Math.floor(t / 9)] : HONORS[t - 27]);
  const isHonor = (t) => t >= 27;
  const isTerminal = (t) => t < 27 && (t % 9 === 0 || t % 9 === 8);
  const isYaochu = (t) => isHonor(t) || isTerminal(t);
  const isDragon = (t) => t >= 31;
  const isWind = (t) => t >= 27 && t <= 30;
  const suitOf = (t) => (t < 27 ? Math.floor(t / 9) : 3);
  const GREEN = new Set([19, 20, 21, 23, 25, 32]);

  function groupTiles(g) {
    if (g.kind === 'seq') return [g.tile, g.tile + 1, g.tile + 2];
    if (g.kind === 'tri') return [g.tile, g.tile, g.tile];
    return [g.tile, g.tile, g.tile, g.tile];
  }

  function groupLabel(g) {
    if (g.kind === 'seq') return g.open ? '順子（チー）' : '順子';
    if (g.kind === 'tri') {
      if (g.open) return '明刻（ポン）';
      return g.concealed ? '暗刻' : '明刻（ロンで完成）';
    }
    return g.concealed ? '暗槓' : '明槓';
  }

  function findGroups(counts, start, acc, out) {
    let i = start;
    while (i < 34 && counts[i] === 0) i++;
    if (i === 34) { out.push(acc.slice()); return; }
    if (counts[i] >= 3) {
      counts[i] -= 3; acc.push({ kind: 'tri', tile: i });
      findGroups(counts, i, acc, out);
      acc.pop(); counts[i] += 3;
    }
    if (i < 27 && i % 9 <= 6 && counts[i + 1] > 0 && counts[i + 2] > 0) {
      counts[i]--; counts[i + 1]--; counts[i + 2]--; acc.push({ kind: 'seq', tile: i });
      findGroups(counts, i, acc, out);
      acc.pop(); counts[i]++; counts[i + 1]++; counts[i + 2]++;
    }
  }

  function decompose(counts) {
    const out = [];
    for (let p = 0; p < 34; p++) {
      if (counts[p] < 2) continue;
      counts[p] -= 2;
      const gs = [];
      findGroups(counts, 0, [], gs);
      counts[p] += 2;
      gs.forEach((groups) => out.push({ pair: p, groups }));
    }
    return out;
  }

  function seqWait(start, win) {
    if (win === start + 1) return 'kanchan';
    if (win === start) return start % 9 === 6 ? 'penchan' : 'ryanmen';
    return start % 9 === 0 ? 'penchan' : 'ryanmen';
  }

  const WAIT_NAMES = {
    ryanmen: '両面待ち', kanchan: '嵌張（カンチャン）待ち', penchan: '辺張（ペンチャン）待ち',
    shanpon: '双碰（シャンポン）待ち', tanki: '単騎待ち', chiitoi: '単騎待ち（七対子）', kokushi: '国士無双の待ち',
  };

  function calcPoints(han, fu, yakuman, dealer, tsumo, honba) {
    let base; let rank = '';
    if (yakuman > 0) { base = 8000 * yakuman; rank = yakuman > 1 ? `${yakuman}倍役満` : '役満'; }
    else if (han >= 13) { base = 8000; rank = '数え役満'; }
    else if (han >= 11) { base = 6000; rank = '三倍満'; }
    else if (han >= 8) { base = 4000; rank = '倍満'; }
    else if (han >= 6) { base = 3000; rank = '跳満'; }
    else {
      base = fu * Math.pow(2, han + 2);
      if (han >= 5 || base > 2000) { base = 2000; rank = '満貫'; }
    }
    const up = (x) => Math.ceil(x / 100) * 100;
    const rawBase = yakuman > 0 || han >= 6 ? null : fu * Math.pow(2, han + 2);
    if (!tsumo) {
      const ron = up(base * (dealer ? 6 : 4)) + 300 * honba;
      return { base, rawBase, rank, ron, total: ron, mult: dealer ? 6 : 4 };
    }
    if (dealer) {
      const all = up(base * 2) + 100 * honba;
      return { base, rawBase, rank, all, total: all * 3 };
    }
    const dealerPays = up(base * 2) + 100 * honba;
    const childPays = up(base) + 100 * honba;
    return { base, rawBase, rank, dealerPays, childPays, total: dealerPays + childPays * 2 };
  }

  function situationYaku(c, menzen) {
    const y = [];
    if (menzen && c.doubleRiichi) y.push({ name: 'ダブルリーチ', han: 2, desc: '最初の捨て牌でリーチ' });
    else if (menzen && c.riichi) y.push({ name: 'リーチ', han: 1, desc: '門前でリーチ宣言' });
    if (menzen && (c.riichi || c.doubleRiichi) && c.ippatsu) y.push({ name: '一発', han: 1, desc: 'リーチ後1巡以内に和了' });
    if (menzen && c.tsumo) y.push({ name: '門前清自摸和', han: 1, desc: '鳴かずにツモ和了' });
    if (c.haitei) y.push(c.tsumo ? { name: '海底摸月', han: 1, desc: '最後の牌でツモ' } : { name: '河底撈魚', han: 1, desc: '最後の捨て牌でロン' });
    if (c.rinshan && c.tsumo) y.push({ name: '嶺上開花', han: 1, desc: 'カン後の嶺上牌でツモ' });
    if (c.chankan && !c.tsumo) y.push({ name: '槍槓', han: 1, desc: '他家の加槓牌でロン' });
    return y;
  }

  function evalStandard(groups, pair, wait, c, menzen) {
    const all = [];
    groups.forEach((g) => all.push(...groupTiles(g)));
    all.push(pair, pair);
    const bakazeTile = 27 + c.bakaze; const jikazeTile = 27 + c.jikaze;
    const trips = groups.filter((g) => g.kind !== 'seq');
    const seqs = groups.filter((g) => g.kind === 'seq');
    const concealedTrips = trips.filter((g) => g.concealed).length;
    const kans = groups.filter((g) => g.kind === 'kan').length;
    const suits = new Set(all.filter((t) => t < 27).map(suitOf));
    const hasHonor = all.some(isHonor);

    const yakuman = [];
    if (concealedTrips === 4) yakuman.push({ name: wait === 'tanki' ? '四暗刻単騎' : '四暗刻', han: 13, desc: '暗刻4つ' });
    if (trips.filter((g) => isDragon(g.tile)).length === 3) yakuman.push({ name: '大三元', han: 13, desc: '白發中すべて刻子' });
    const windTrips = trips.filter((g) => isWind(g.tile)).length;
    if (windTrips === 4) yakuman.push({ name: '大四喜', han: 13, desc: '風牌4種すべて刻子' });
    else if (windTrips === 3 && isWind(pair)) yakuman.push({ name: '小四喜', han: 13, desc: '風牌3種刻子＋1種雀頭' });
    if (all.every(isHonor)) yakuman.push({ name: '字一色', han: 13, desc: '字牌だけ' });
    if (all.every((t) => GREEN.has(t))) yakuman.push({ name: '緑一色', han: 13, desc: '23468索と發だけ' });
    if (all.every(isTerminal)) yakuman.push({ name: '清老頭', han: 13, desc: '1と9だけ' });
    if (kans === 4) yakuman.push({ name: '四槓子', han: 13, desc: '槓子4つ' });
    if (menzen && suits.size === 1 && !hasHonor && groups.every((g) => !g.open && g.kind !== 'kan')) {
      const cnt = new Array(9).fill(0);
      all.forEach((t) => cnt[t % 9]++);
      if (cnt[0] >= 3 && cnt[8] >= 3 && cnt.slice(1, 8).every((x) => x >= 1)) yakuman.push({ name: '九蓮宝燈', han: 13, desc: '1112345678999＋1枚' });
    }
    if (yakuman.length) return { yakuman, yaku: yakuman };

    const yaku = situationYaku(c, menzen);
    const isYakuhaiTile = (t) => isDragon(t) || t === bakazeTile || t === jikazeTile;
    const pinfu = menzen && seqs.length === 4 && !isYakuhaiTile(pair) && wait === 'ryanmen';
    if (pinfu) yaku.push({ name: '平和', han: 1, desc: '門前・全部順子・役牌でない雀頭・両面待ち' });
    if (!all.some(isYaochu)) yaku.push({ name: '断么九', han: 1, desc: '2〜8の数牌だけ' });
    if (menzen) {
      const sc = {};
      seqs.forEach((g) => { sc[g.tile] = (sc[g.tile] || 0) + 1; });
      const peiko = Object.values(sc).reduce((a, n) => a + Math.floor(n / 2), 0);
      if (peiko === 2) yaku.push({ name: '二盃口', han: 3, desc: '同じ順子2組が2セット' });
      else if (peiko === 1) yaku.push({ name: '一盃口', han: 1, desc: '同じ順子が2組' });
    }
    trips.forEach((g) => {
      if (isDragon(g.tile)) yaku.push({ name: `役牌 ${tileName(g.tile)}`, han: 1, desc: '三元牌の刻子' });
      if (g.tile === bakazeTile) yaku.push({ name: `場風 ${tileName(g.tile)}`, han: 1, desc: '場風の刻子' });
      if (g.tile === jikazeTile) yaku.push({ name: `自風 ${tileName(g.tile)}`, han: 1, desc: '自風の刻子' });
    });
    const k = (closedHan) => (menzen ? closedHan : closedHan - 1);
    for (let n = 0; n < 7; n++) {
      if ([n, 9 + n, 18 + n].every((s) => seqs.some((g) => g.tile === s))) { yaku.push({ name: '三色同順', han: k(2), desc: '萬筒索で同じ数の順子' }); break; }
    }
    for (let s = 0; s < 3; s++) {
      if ([0, 3, 6].every((o) => seqs.some((g) => g.tile === s * 9 + o))) { yaku.push({ name: '一気通貫', han: k(2), desc: '同じ色で123・456・789' }); break; }
    }
    const groupHasYaochu = (g) => (g.kind === 'seq' ? g.tile % 9 === 0 || g.tile % 9 === 6 : isYaochu(g.tile));
    const allYaochu = all.every(isYaochu);
    if (allYaochu) yaku.push({ name: '混老頭', han: 2, desc: '1・9・字牌だけ' });
    else if (groups.every(groupHasYaochu) && isYaochu(pair) && seqs.length > 0) {
      if (hasHonor) yaku.push({ name: '混全帯么九（チャンタ）', han: k(2), desc: '全部の面子と雀頭に1・9・字牌' });
      else yaku.push({ name: '純全帯么九（ジュンチャン）', han: k(3), desc: '全部の面子と雀頭に1・9（字牌なし）' });
    }
    if (trips.length === 4) yaku.push({ name: '対々和', han: 2, desc: '全部刻子' });
    if (concealedTrips === 3) yaku.push({ name: '三暗刻', han: 2, desc: '暗刻3つ' });
    if (kans === 3) yaku.push({ name: '三槓子', han: 2, desc: '槓子3つ' });
    for (let n = 0; n < 9; n++) {
      if ([n, 9 + n, 18 + n].every((s) => trips.some((g) => g.tile === s))) { yaku.push({ name: '三色同刻', han: 2, desc: '萬筒索で同じ数の刻子' }); break; }
    }
    if (trips.filter((g) => isDragon(g.tile)).length === 2 && isDragon(pair)) yaku.push({ name: '小三元', han: 2, desc: '三元牌2種刻子＋1種雀頭' });
    if (suits.size === 1) {
      if (hasHonor) yaku.push({ name: '混一色', han: k(3), desc: '1種類の数牌＋字牌' });
      else yaku.push({ name: '清一色', han: k(6), desc: '1種類の数牌だけ' });
    }

    // 符
    const fu = [];
    let fuTotal; let fuRaw;
    if (pinfu && c.tsumo) {
      fu.push({ label: '平和ツモは20符固定', fu: 20 });
      fuTotal = fuRaw = 20;
    } else {
      fu.push({ label: '副底（基本）', fu: 20 });
      if (menzen && !c.tsumo) fu.push({ label: '門前ロン', fu: 10 });
      if (c.tsumo) fu.push({ label: 'ツモ', fu: 2 });
      groups.forEach((g) => {
        if (g.kind === 'seq') return;
        let v = g.kind === 'tri' ? 2 : 8;
        if (g.concealed) v *= 2;
        if (isYaochu(g.tile)) v *= 2;
        fu.push({ label: `${groupLabel(g)} ${tileName(g.tile)}（${isYaochu(g.tile) ? '1・9・字牌' : '2〜8'}）`, fu: v });
      });
      if (isDragon(pair)) fu.push({ label: `雀頭 ${tileName(pair)}（三元牌）`, fu: 2 });
      if (pair === bakazeTile) fu.push({ label: `雀頭 ${tileName(pair)}（場風）`, fu: 2 });
      if (pair === jikazeTile) fu.push({ label: `雀頭 ${tileName(pair)}（自風）`, fu: 2 });
      if (wait === 'kanchan' || wait === 'penchan' || wait === 'tanki') fu.push({ label: WAIT_NAMES[wait], fu: 2 });
      fuRaw = fu.reduce((a, f) => a + f.fu, 0);
      fuTotal = Math.ceil(fuRaw / 10) * 10;
      if (fuTotal === 20 && !c.tsumo) {
        fuTotal = 30;
        fu.push({ label: '鳴いた手のロンは最低30符', fu: 0 });
      }
    }
    return { yakuman: [], yaku, fu, fuRaw, fuTotal };
  }

  function analyze(input) {
    const c = input;
    const hand = c.hand || [];
    const melds = c.melds || [];
    const counts = new Array(34).fill(0);
    hand.forEach((t) => counts[t]++);
    const used = counts.slice();
    melds.forEach((m) => {
      if (m.type === 'chi') { used[m.tile]++; used[m.tile + 1]++; used[m.tile + 2]++; }
      else used[m.tile] += m.type === 'pon' ? 3 : 4;
    });
    const need = 14 - melds.length * 3;
    if (hand.length !== need) return { ok: false, error: `手牌があと${need - hand.length}枚必要です（鳴き${melds.length}組なら手牌は${need}枚）` };
    if (used.some((n) => n > 4)) return { ok: false, error: '同じ牌は4枚までです' };
    const win = c.winTile;
    if (win == null || counts[win] === 0) return { ok: false, error: '和了牌（最後に引いた・ロンした牌）を選んでください' };
    const menzen = melds.every((m) => m.type === 'ankan');
    if (c.jikaze === 0) c.dealer = true; else c.dealer = false;

    const warnings = [];
    if (!menzen && (c.riichi || c.doubleRiichi)) warnings.push('鳴いているのでリーチは付けていません');
    if (c.rinshan && !c.tsumo) warnings.push('嶺上開花はツモのときだけです');
    if (c.chankan && c.tsumo) warnings.push('槍槓はロンのときだけです');

    const meldGroups = melds.map((m) => ({
      kind: m.type === 'chi' ? 'seq' : m.type === 'pon' ? 'tri' : 'kan',
      tile: m.tile,
      open: m.type !== 'ankan',
      concealed: m.type === 'ankan',
      called: true,
    }));

    const candidates = [];

    if (melds.length === 0) {
      const yao = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
      if (yao.every((t) => counts[t] >= 1) && yao.reduce((a, t) => a + counts[t], 0) === 14) {
        const y = [{ name: '国士無双', han: 13, desc: '1・9・字牌13種＋どれか1枚' }];
        candidates.push({ form: 'kokushi', wait: 'kokushi', yakuman: y, yaku: y, groups: [], pair: null, fu: [], fuTotal: 0 });
      }
      const pairs = counts.filter((n) => n === 2).length;
      if (pairs === 7) {
        const all = hand;
        let y = situationYaku(c, true);
        let ym = [];
        if (all.every(isHonor)) ym.push({ name: '字一色', han: 13, desc: '字牌だけ' });
        if (ym.length) y = ym;
        else {
          y.push({ name: '七対子', han: 2, desc: '対子7組' });
          if (!all.some(isYaochu)) y.push({ name: '断么九', han: 1, desc: '2〜8の数牌だけ' });
          if (all.every(isYaochu)) y.push({ name: '混老頭', han: 2, desc: '1・9・字牌だけ' });
          const suits = new Set(all.filter((t) => t < 27).map(suitOf));
          if (suits.size === 1) {
            if (all.some(isHonor)) y.push({ name: '混一色', han: 3, desc: '1種類の数牌＋字牌' });
            else y.push({ name: '清一色', han: 6, desc: '1種類の数牌だけ' });
          }
        }
        const pairList = [];
        counts.forEach((n, t) => { if (n === 2) pairList.push(t); });
        candidates.push({
          form: 'chiitoi', wait: 'chiitoi', yakuman: ym, yaku: y, pairs: pairList, groups: [], pair: null,
          fu: [{ label: '七対子は25符固定', fu: 25 }], fuRaw: 25, fuTotal: 25,
        });
      }
    }

    decompose(counts).forEach((d) => {
      const options = [];
      if (d.pair === win) options.push({ idx: -1, wait: 'tanki' });
      d.groups.forEach((g, i) => {
        if (g.kind === 'tri' && g.tile === win) options.push({ idx: i, wait: 'shanpon' });
        if (g.kind === 'seq' && win >= g.tile && win <= g.tile + 2) options.push({ idx: i, wait: seqWait(g.tile, win) });
      });
      options.forEach((o) => {
        const groups = d.groups.map((g, i) => ({
          kind: g.kind, tile: g.tile, open: false,
          concealed: g.kind === 'tri' ? !(i === o.idx && !c.tsumo) : false,
          isWin: i === o.idx,
        }));
        const allGroups = groups.concat(meldGroups);
        const r = evalStandard(allGroups, d.pair, o.wait, c, menzen);
        candidates.push(Object.assign({ form: 'standard', groups: allGroups, pair: d.pair, pairIsWin: o.idx === -1, wait: o.wait }, r));
      });
    });

    if (!candidates.length) return { ok: false, error: 'この14枚は和了の形になっていません（4面子1雀頭・七対子・国士無双のどれでもない）' };

    const results = candidates.map((cd) => {
      const ymCount = cd.yakuman.length;
      const yakuHan = cd.yaku.reduce((a, y) => a + y.han, 0);
      const hasYaku = ymCount > 0 || yakuHan > 0;
      const dora = ymCount ? 0 : (c.dora || 0);
      const han = ymCount ? 0 : yakuHan + dora;
      const points = hasYaku ? calcPoints(han, cd.fuTotal, ymCount, c.dealer, c.tsumo, c.honba || 0) : null;
      return Object.assign(cd, { ok: true, han, yakuHan, dora, hasYaku, points, dealer: c.dealer, tsumo: c.tsumo, warnings, yakumanCount: ymCount });
    });
    results.sort((a, b) => {
      if (a.hasYaku !== b.hasYaku) return a.hasYaku ? -1 : 1;
      const pa = a.points ? a.points.total : 0; const pb = b.points ? b.points.total : 0;
      if (pa !== pb) return pb - pa;
      if (a.han !== b.han) return b.han - a.han;
      return b.fuTotal - a.fuTotal;
    });
    const best = results[0];
    if (!best.hasYaku) return Object.assign(best, { ok: false, noYaku: true, error: '役がありません（ドラだけでは和了れません）。リーチやツモなどの条件を確認してください' });
    best.alternatives = results.length;
    return best;
  }

  const api = { analyze, tileName, isHonor, groupTiles, groupLabel, WAIT_NAMES, WIND_NAMES, calcPoints };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Mahjong = api;
})(this);
