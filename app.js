(function () {
  const M = window.Mahjong;
  const state = {
    sanma: false, setsu: false,
    hand: [], win: -1, melds: [], mode: 'hand',
    doraIndicators: [], uraIndicators: [],
    tsumo: false, bakaze: 0, jikaze: 1,
    riichi: false, doubleRiichi: false, ippatsu: false, haitei: false, rinshan: false, chankan: false,
    aka: 0, nuki: 0, honba: 0,
    doubleYakuman: false, tenhou: false, chiihou: false, nagashi: false,
  };
  const MODES = [
    { id: 'hand', name: '手牌', hint: '牌をタップして手牌に入れます（鳴いていない牌）。13枚で待ち牌を表示します' },
    { id: 'chi', name: 'チー', hint: '順子のいちばん小さい牌をタップ（例：3萬→345萬）', yon: true },
    { id: 'pon', name: 'ポン', hint: 'ポンした牌をタップ' },
    { id: 'minkan', name: '明槓', hint: '明槓（大明槓・加槓）した牌をタップ' },
    { id: 'ankan', name: '暗槓', hint: '暗槓した牌をタップ' },
    { id: 'dora', name: 'ドラ表示', hint: 'ドラ表示牌をタップ（カンドラも追加できます）。その次の牌がドラになります' },
    { id: 'ura', name: '裏ドラ', hint: '裏ドラ表示牌をタップ（リーチしたときだけ数えます）' },
  ];
  const MELD_NAMES = { chi: 'チー', pon: 'ポン', minkan: '明槓', ankan: '暗槓' };
  const CHECKS = [
    ['riichi', 'リーチ'], ['doubleRiichi', 'ダブルリーチ'], ['ippatsu', '一発'],
    ['haitei', '海底・河底'], ['rinshan', '嶺上開花'], ['chankan', '槍槓'],
    ['tenhou', '天和'], ['chiihou', '地和'], ['nagashi', '流し満貫'],
  ];
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const fmt = (n) => n.toLocaleString('ja-JP');
  const isSanmaBlocked = (t) => state.sanma && t >= 1 && t <= 7;

  function tileEl(t, opts = {}) {
    const b = el(opts.button ? 'button' : 'span', 'tile' + (opts.small ? ' sm' : ''));
    b.innerHTML = window.TileArt.tileSvg(t);
    b.setAttribute('aria-label', M.tileName(t));
    return b;
  }

  const visible = (t) => M.visibleCount(state, t);
  const slots = () => state.hand.length + state.melds.length * 3;

  function canAdd(t) {
    if (isSanmaBlocked(t)) return false;
    const mode = state.mode;
    if (mode === 'hand') return slots() < 14 && visible(t) < 4;
    if (mode === 'dora') return state.doraIndicators.length < 5 && visible(t) < 4;
    if (mode === 'ura') return state.uraIndicators.length < 5 && visible(t) < 4;
    if (slots() + 3 > 14 || state.melds.length >= 4) return false;
    if (mode === 'chi') return !state.sanma && t < 27 && t % 9 <= 6 && [t, t + 1, t + 2].every((x) => visible(x) < 4);
    if (mode === 'pon') return visible(t) <= 1;
    return visible(t) === 0;
  }

  function add(t) {
    if (!canAdd(t)) return;
    if (state.mode === 'hand') { state.hand.push(t); state.win = state.hand.length - 1; }
    else if (state.mode === 'dora') state.doraIndicators.push(t);
    else if (state.mode === 'ura') state.uraIndicators.push(t);
    else state.melds.push({ type: state.mode, tile: t });
    render();
  }

  function setSanma(on) {
    state.sanma = on;
    if (on) {
      state.hand = state.hand.filter((t) => !isSanmaBlocked(t));
      state.melds = state.melds.filter((m) => m.type !== 'chi' && !isSanmaBlocked(m.tile));
      state.doraIndicators = state.doraIndicators.filter((t) => !isSanmaBlocked(t));
      state.uraIndicators = state.uraIndicators.filter((t) => !isSanmaBlocked(t));
      if (state.jikaze > 2) state.jikaze = 1;
      if (state.bakaze > 1) state.bakaze = 0;
      if (state.mode === 'chi') state.mode = 'hand';
    } else state.nuki = 0;
    state.win = state.hand.length - 1;
  }

  function seg(id, items, get, set) {
    const box = $(id); box.innerHTML = '';
    items.forEach((name, i) => {
      const b = el('button', get() === i ? 'on' : '', name);
      b.onclick = () => { set(i); render(); };
      box.append(b);
    });
  }

  function stepper(id, key, max) {
    const box = $(id); box.innerHTML = '';
    const minus = el('button', '', '−'); const plus = el('button', '', '+');
    minus.onclick = () => { state[key] = Math.max(0, state[key] - 1); render(); };
    plus.onclick = () => { state[key] = Math.min(max, state[key] + 1); render(); };
    plus.disabled = state[key] >= max;
    box.append(minus, el('span', '', String(state[key])), plus);
  }

  function renderRule() {
    seg('segGame', ['四人麻雀', '三人麻雀'], () => (state.sanma ? 1 : 0), (i) => setSanma(i === 1));
    $('rowSetsu').hidden = !state.sanma;
    seg('segSetsu', ['ツモ損', '北家折半'], () => (state.setsu ? 1 : 0), (i) => { state.setsu = i === 1; });
    seg('segDouble', ['なし', 'あり'], () => (state.doubleYakuman ? 1 : 0), (i) => { state.doubleYakuman = i === 1; });
    $('doubleNote').textContent = state.doubleYakuman ? '四暗刻単騎・国士十三面・純正九蓮・大四喜は2倍' : 'どの役満も1倍（役満が複合したときだけ重ねる）';
    $('setsuNote').textContent = state.setsu ? '北家が払うはずの分を2人で半分ずつ払う' : '北家の分はもらえない（ツモはロンより少し安い）';
  }

  function renderModes() {
    const box = $('modes'); box.innerHTML = '';
    MODES.forEach((m) => {
      if (m.yon && state.sanma) return;
      const b = el('button', state.mode === m.id ? 'on' : '', m.name);
      b.onclick = () => { state.mode = m.id; render(); };
      box.append(b);
    });
    $('modeHint').textContent = MODES.find((m) => m.id === state.mode).hint;
  }

  function renderPalette() {
    const p = $('palette'); p.innerHTML = '';
    p.classList.toggle('sanma', state.sanma);
    for (let t = 0; t < 34; t++) {
      if (isSanmaBlocked(t)) continue;
      const b = tileEl(t, { button: true });
      b.disabled = !canAdd(t);
      b.onclick = () => add(t);
      p.append(b);
    }
  }

  function renderHand() {
    const h = $('hand'); h.innerHTML = '';
    const need = 14 - state.melds.length * 3;
    const meldTileCount = state.melds.reduce((s, m) => s + (m.type === 'minkan' || m.type === 'ankan' ? 4 : 3), 0);
    const kanCount = state.melds.filter((m) => m.type === 'minkan' || m.type === 'ankan').length;
    let hc = `手牌 ${state.hand.length} / ${need} 枚（和了牌を含む）`;
    if (state.melds.length) hc += `＋鳴き${meldTileCount}枚＝合計${state.hand.length + meldTileCount}枚` + (kanCount ? `（カン${kanCount}回で+${kanCount}枚）` : '');
    $('handCount').textContent = hc;
    const idx = state.hand.map((t, i) => i).filter((i) => i !== state.win || state.hand.length < need).sort((a, b) => state.hand[a] - state.hand[b]);
    idx.forEach((i) => {
      const b = tileEl(state.hand[i], { button: true });
      b.onclick = () => { state.win = i; render(); };
      h.append(b);
    });
    if (state.hand.length === need && state.win >= 0) {
      h.append(el('span', 'gap'));
      const w = el('span', 'winwrap');
      const b = tileEl(state.hand[state.win], { button: true });
      b.classList.add('win');
      w.append(b, el('span', 'winlabel', '和了牌'));
      h.append(w);
    }
    const ms = $('melds'); ms.innerHTML = '';
    state.melds.forEach((m, i) => {
      const box = el('span', 'meld');
      box.append(el('span', 'mt', MELD_NAMES[m.type]));
      const tiles = m.type === 'chi' ? [m.tile, m.tile + 1, m.tile + 2] : new Array(m.type === 'pon' ? 3 : 4).fill(m.tile);
      tiles.forEach((t) => box.append(tileEl(t, { small: true })));
      const x = el('button', 'x', '×'); x.setAttribute('aria-label', '削除');
      x.onclick = () => { state.melds.splice(i, 1); render(); };
      box.append(x);
      ms.append(box);
    });
    renderIndicators('doraBox', 'doraIndicators', 'ドラ表示牌');
    renderIndicators('uraBox', 'uraIndicators', '裏ドラ表示牌');
  }

  function renderIndicators(id, key, label) {
    const box = $(id); box.innerHTML = '';
    const list = state[key];
    box.append(el('span', 'il', label));
    if (!list.length) box.append(el('span', 'note', key === 'doraIndicators' ? '「ドラ表示」で追加' : '「裏ドラ」で追加'));
    list.forEach((t, i) => {
      const it = el('span', 'ind');
      it.append(tileEl(t, { small: true }), el('span', 'arrow', '→'), tileEl(M.doraNext(t, state.sanma), { small: true }));
      const x = el('button', 'x', '×'); x.setAttribute('aria-label', '削除');
      x.onclick = () => { list.splice(i, 1); render(); };
      it.append(x);
      box.append(it);
    });
  }

  function renderConditions() {
    seg('segWin', ['ロン', 'ツモ'], () => (state.tsumo ? 1 : 0), (i) => { state.tsumo = i === 1; });
    seg('segBa', state.sanma ? ['東', '南'] : ['東', '南', '西', '北'], () => state.bakaze, (i) => { state.bakaze = i; });
    seg('segJi', state.sanma ? ['東', '南', '西'] : ['東', '南', '西', '北'], () => state.jikaze, (i) => { state.jikaze = i; });
    $('dealerNote').textContent = state.jikaze === 0 ? '親' : '子';
    const c = $('checks'); c.innerHTML = '';
    CHECKS.forEach(([key, name]) => {
      const l = el('label', state[key] ? 'on' : '');
      const inp = el('input'); inp.type = 'checkbox'; inp.checked = state[key];
      inp.onchange = () => {
        state[key] = inp.checked;
        if (key === 'riichi' && !inp.checked) { state.doubleRiichi = false; state.ippatsu = false; }
        if (key === 'doubleRiichi' && inp.checked) state.riichi = true;
        if (key === 'ippatsu' && inp.checked && !state.doubleRiichi) state.riichi = true;
        if (key === 'tenhou' && inp.checked) { state.tsumo = true; state.jikaze = 0; state.chiihou = false; }
        if (key === 'chiihou' && inp.checked) { state.tsumo = true; if (state.jikaze === 0) state.jikaze = 1; state.tenhou = false; }
        render();
      };
      l.append(inp, document.createTextNode(name));
      c.append(l);
    });
    stepper('stAka', 'aka', state.sanma ? 8 : 4);
    $('rowNuki').hidden = !state.sanma;
    stepper('stNuki', 'nuki', state.nuki + Math.max(0, 4 - visible(30)));
    stepper('stHonba', 'honba', 20);
  }

  function shortPts(r) {
    if (!r.ok) return '<span class="note">役なし</span>';
    const p = r.points;
    const hf = r.yakumanCount ? p.rank : (p.rank || `${r.han}翻${r.fuTotal}符`);
    let pay = '';
    if (r.tsumo) pay = p.pays.map((x) => fmt(x.amount)).join('/');
    return `<b>${fmt(p.total)}</b><span class="d">${hf}${pay ? '・' + pay : ''}</span>`;
  }

  function renderWaits() {
    const box = $('waits'); box.innerHTML = '';
    const need = 14 - state.melds.length * 3;
    if (state.hand.length < need - 1) { box.hidden = true; return; }
    box.hidden = false;
    let hand = state.hand;
    if (hand.length === need) hand = hand.filter((_, i) => i !== state.win);
    const base = Object.assign({}, state, { hand });
    const waits = M.findWaits(base);
    box.append(el('h2', '', '待ち牌'));
    if (!waits.length) { box.append(el('p', 'hint', 'この13枚はテンパイしていません。')); return; }
    const total = waits.reduce((a, w) => a + w.remaining, 0);
    box.append(el('p', 'hint', `${waits.length}種 ${total}枚（見えている牌を除いた残り）。行をタップするとその牌で和了した計算を表示します。`));
    const t = el('table', 'tbl waits');
    t.append(el('tr', '', '<th>待ち</th><th class="num">残り</th><th class="num">ロン</th><th class="num">ツモ</th>'));
    const cur = state.hand.length === need ? state.hand[state.win] : null;
    waits.forEach((w) => {
      const tr = el('tr', w.tile === cur ? 'cur' : '');
      const td = el('td'); td.append(tileEl(w.tile, { small: true }));
      tr.append(td, el('td', 'num', w.remaining ? `${w.remaining}枚` : '<span class="note">0枚</span>'), el('td', 'num', shortPts(w.ron)), el('td', 'num', shortPts(w.tsumo)));
      tr.onclick = () => {
        state.hand = hand.concat([w.tile]);
        state.win = state.hand.length - 1;
        render();
        $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      t.append(tr);
    });
    box.append(t);
  }

  const distLabel = (d) => (d <= -2 ? '確定' : d === -1 ? '完成' : d === 0 ? '聴牌' : `${d}向聴`);
  let showAllDiscards = false;

  function renderAdvisor() {
    const box = $('advisor'); box.innerHTML = '';
    const need = 14 - state.melds.length * 3;
    if (state.hand.length !== need) { box.hidden = true; return; }
    box.hidden = false;
    const res = window.Advisor.advise(state);
    box.append(el('h2', '', '何を切る？（打牌サポート）'));
    const rows = res.rows;
    const top = rows[0];
    const menzen = state.melds.every((m) => m.type === 'ankan');
    const realYaku = (r) => r.yaku.filter((y) => y.name !== 'リーチ');
    const goal = realYaku(top)[0];
    let sum = res.current === -1 ? 'いまの14枚で和了の形です。' : `いまの手は${distLabel(res.current)}です。`;
    sum += `おすすめは <b>${M.tileName(top.discard)}切り</b>`;
    sum += top.shanten === 0 ? '（聴牌）' : `（${distLabel(top.shanten)}・受け入れ${top.ukeireCount}枚）`;
    if (goal && goal.dist <= top.shanten + 1) sum += `。狙い目の役は <b>${goal.name}</b>（${goal.note}）`;
    else if (menzen) sum += '。役が遠いので、リーチを目指す形です';
    else sum += '。<span class="bad">鳴いているのに役が遠いので注意</span>';
    box.append(el('p', 'advsum', sum + '。'));
    box.append(el('p', 'hint', '並び順：向聴数が少ない → 受け入れ枚数が多い → 役が近い。行をタップするとその牌を切ります。'));
    const list = el('div', 'advlist');
    (showAllDiscards ? rows : rows.slice(0, 5)).forEach((r, i) => {
      const item = el('button', 'adv' + (i === 0 ? ' best' : ''));
      const head = el('div', 'advhead');
      const d = el('span', 'advd'); d.append(tileEl(r.discard, { small: true }), el('span', '', '切り'));
      head.append(d, el('span', 'advs' + (r.shanten === 0 ? ' tenpai' : ''), distLabel(r.shanten)), el('span', 'advu', `受け入れ ${r.ukeireCount}枚（${r.ukeire.length}種）`));
      if (i === 0) head.append(el('span', 'tag', 'おすすめ'));
      item.append(head);
      const uk = el('div', 'advuk');
      r.ukeire.forEach((u) => { const te = tileEl(u.tile, { small: true }); if (!u.remaining) te.classList.add('dead'); uk.append(te); });
      item.append(uk);
      if (r.shanten === 0) {
        const hand = state.hand.slice(); hand.splice(hand.indexOf(r.discard), 1);
        const ws = M.findWaits(Object.assign({}, state, { hand }));
        const best = (k) => Math.max(0, ...ws.map((w) => (w[k].ok ? w[k].points.total : 0)));
        const br = best('ron'); const bt = best('tsumo');
        item.append(el('div', 'advpts', `和了ったとき：ロン ${br ? fmt(br) + '点' : '役なし'}　ツモ ${bt ? fmt(bt) + '点' : '役なし'}（最高）`));
      }
      const chips = el('div', 'chips');
      const ys = r.yaku.filter((y) => y.dist <= r.shanten + 2).slice(0, 5);
      if (!ys.length) chips.append(el('span', 'chip far', '近い役なし'));
      ys.forEach((y) => {
        const han = y.han >= 13 ? '役満' : `${y.han}翻`;
        chips.append(el('span', 'chip' + (y.dist <= r.shanten ? ' near' : ''), `${y.name} ${han}・${distLabel(y.dist)}`));
      });
      item.append(chips);
      item.onclick = () => {
        state.hand.splice(state.hand.indexOf(r.discard), 1);
        state.win = state.hand.length - 1;
        render();
      };
      list.append(item);
    });
    box.append(list);
    if (rows.length > 5) {
      const more = el('button', 'ghost', showAllDiscards ? '上位5件だけ表示' : `すべて表示（${rows.length}種）`);
      more.onclick = () => { showAllDiscards = !showAllDiscards; render(); };
      box.append(more);
    }
    box.append(el('p', 'hint', '役の「聴牌」「n向聴」は、その役に向かった場合の距離です。緑の役は今の最短ルートで狙えます。'));
  }

  function groupView(tiles, label, winTile) {
    const g = el('span', 'grp');
    const ts = el('span', 'tiles');
    let marked = false;
    tiles.forEach((t) => {
      const te = tileEl(t, { small: true });
      if (winTile != null && t === winTile && !marked) { te.classList.add('win'); marked = true; }
      ts.append(te);
    });
    g.append(ts, el('span', 'gl', label));
    return g;
  }

  function renderResult() {
    const box = $('result'); box.innerHTML = '';
    box.append(el('h2', '', '<span class="step">3</span>計算結果'));
    if (state.nagashi) {
      const dealer = state.jikaze === 0;
      const p = M.calcPoints(5, 30, 0, dealer, true, state.honba, { sanma: state.sanma, setsu: state.setsu });
      const big = el('div', 'big');
      big.append(el('div', 'hf', '流し満貫'), el('div', 'pts', `${fmt(p.total)}点`));
      const pay = p.pays.map((x) => `${x.who}が ${fmt(x.amount)}点${x.n > 1 ? 'ずつ' : ''}`).join('、');
      big.append(el('div', 'pay', `${state.sanma ? '三麻・' : ''}${dealer ? '親' : '子'}：${pay}`));
      box.append(big);
      box.append(el('p', 'hint', '流し満貫は手牌に関係なく、満貫をツモったときと同じ支払いです（役・ドラ・符は数えません）。条件：流局時に、自分の捨て牌がすべて1・9・字牌で、1枚も鳴かれていないこと。'));
      if (state.honba) box.append(el('p', 'note', `本場（${state.honba}本場）はツモと同じく1人100点ずつ加えています。卓によっては本場を付けません。`));
      return;
    }
    if (slots() < 14) {
      box.append(el('p', 'hint', `あと ${14 - slots()} 枚選ぶと計算します。13枚の時点で待ち牌が表示されます。`));
      return;
    }
    const input = Object.assign({}, state, { winTile: state.win >= 0 ? state.hand[state.win] : null });
    const r = M.analyze(input);
    if (!r.ok) {
      box.append(el('div', 'err', r.error));
      if (!r.noYaku) return;
    }
    if (r.ok) {
      const p = r.points;
      const big = el('div', 'big');
      const hf = r.yakumanCount ? p.rank : `${r.han}翻 ${r.fuTotal}符` + (p.rank ? `　${p.rank}` : '');
      big.append(el('div', 'hf', hf));
      big.append(el('div', 'pts', `${fmt(p.total)}点`));
      const pay = p.pays.map((x) => `${x.who}が ${fmt(x.amount)}点${x.n > 1 ? 'ずつ' : ''}`).join('、');
      big.append(el('div', 'pay', `${state.sanma ? '三麻・' : ''}${r.dealer ? '親' : '子'}の${r.tsumo ? 'ツモ' : 'ロン'}：${pay}`));
      box.append(big);
    }
    (r.warnings || []).forEach((w) => box.append(el('p', 'warn', '※ ' + w)));

    const b1 = el('div', 'block');
    b1.append(el('h3', '', '① 手の形を分ける'));
    const gs = el('div', 'groups');
    const winTile = input.winTile;
    if (r.form === 'kokushi') gs.append(groupView(state.hand.slice().sort((a, b) => a - b), '国士無双', winTile));
    else if (r.form === 'chiitoi') r.pairs.forEach((t) => gs.append(groupView([t, t], '対子', t === winTile ? winTile : null)));
    else {
      r.groups.forEach((g) => gs.append(groupView(M.groupTiles(g), M.groupLabel(g), g.isWin ? winTile : null)));
      gs.append(groupView([r.pair, r.pair], '雀頭', r.pairIsWin ? winTile : null));
    }
    b1.append(gs);
    b1.append(el('p', 'hint', `待ち：${M.WAIT_NAMES[r.wait]}` + (r.alternatives > 1 ? `　（${r.alternatives}通りの分け方のうち、いちばん高くなる形）` : '')));
    box.append(b1);

    const b2 = el('div', 'block');
    b2.append(el('h3', '', '② 役と翻'));
    const t2 = el('table', 'tbl');
    if (!r.yaku.length) t2.append(el('tr', '', '<td>役なし</td><td class="num">0翻</td>'));
    r.yaku.forEach((y) => {
      const v = r.yakumanCount ? (y.mult === 2 ? 'ダブル役満' : '役満') : `${y.han}翻`;
      t2.append(el('tr', '', `<td>${y.name}<span class="d">${y.desc}</span></td><td class="num">${v}</td>`));
    });
    if (!r.yakumanCount) {
      (r.doraDetail || []).forEach((d) => {
        const desc = d.name === '北抜き' ? '抜いた北1枚につき1翻' : d.name === '赤ドラ' ? '赤5の枚数' : d.name === '裏ドラ' ? '裏ドラ表示牌の次の牌の枚数' : 'ドラ表示牌の次の牌の枚数';
        t2.append(el('tr', '', `<td>${d.name}<span class="d">${desc}</span></td><td class="num">${d.han}翻</td>`));
      });
      t2.append(el('tr', 'sum', `<td>合計</td><td class="num">${r.han}翻</td>`));
    }
    b2.append(t2);
    if (!r.yakumanCount && state.uraIndicators.length && !(state.riichi || state.doubleRiichi)) b2.append(el('p', 'hint', '裏ドラはリーチしたときだけ数えます。'));
    box.append(b2);
    if (!r.ok) return;

    if (!r.yakumanCount) {
      const b3 = el('div', 'block');
      b3.append(el('h3', '', '③ 符を数える'));
      const t3 = el('table', 'tbl');
      r.fu.forEach((f) => t3.append(el('tr', '', `<td>${f.label}</td><td class="num">${f.fu ? f.fu + '符' : ''}</td>`)));
      const sumText = r.fuRaw !== r.fuTotal ? `${r.fuRaw}符 → ${r.fuTotal}符` : `${r.fuTotal}符`;
      t3.append(el('tr', 'sum', `<td>合計${r.fuRaw !== r.fuTotal ? '（1の位を切り上げ）' : ''}</td><td class="num">${sumText}</td>`));
      b3.append(t3);
      if (r.han >= 5) b3.append(el('p', 'hint', '5翻以上は符に関係なく点数が決まります。'));
      box.append(b3);
    }

    const p = r.points;
    const b4 = el('div', 'block');
    b4.append(el('h3', '', `${r.yakumanCount ? '③' : '④'} 点数を出す`));
    const f = el('div', 'formula');
    if (r.yakumanCount) f.append(el('div', '', `役満の基本点 = ${fmt(p.base)}`));
    else if (p.rawBase != null) {
      f.append(el('div', '', `基本点 = ${r.fuTotal}符 × 2<sup>(${r.han}+2)</sup> = ${r.fuTotal} × ${Math.pow(2, r.han + 2)} = ${fmt(p.rawBase)}`));
      if (p.rank) f.append(el('div', '', `${p.rawBase > 2000 ? '2000を超えた' : '5翻以上'}ので満貫 → 基本点 2,000`));
    } else f.append(el('div', '', `${r.han}翻なので${p.rank} → 基本点 ${fmt(p.base)}`));
    const hb = state.honba ? `（＋${state.honba}本場）` : '';
    if (!r.tsumo) {
      f.append(el('div', '', `ロン：${fmt(p.base)} × ${p.mult}（${r.dealer ? '親' : '子'}）= ${fmt(p.base * p.mult)} → 100点未満切り上げ${hb} = <b>${fmt(p.ron)}点</b>`));
    } else {
      p.pays.forEach((x) => {
        const mult = x.who === '親' || r.dealer ? 2 : 1;
        f.append(el('div', '', `${x.who}${x.n > 1 ? `（${x.n}人）` : ''}：${fmt(p.base)} × ${mult}${x.note ? `、${x.note}` : ''} → 切り上げ${hb} <b>${fmt(x.amount)}点${x.n > 1 ? 'ずつ' : ''}</b>`));
      });
      if (state.sanma && !state.setsu) f.append(el('div', 'note', '三人麻雀のツモ損：いない北家の分はもらえません'));
    }
    f.append(el('div', '', `合計 <b>${fmt(p.total)}点</b>`));
    b4.append(f);
    box.append(b4);
  }

  function render() {
    renderRule(); renderModes(); renderPalette(); renderHand(); renderConditions(); renderAdvisor(); renderWaits(); renderResult();
  }

  const P = (n) => 9 + n - 1, MN = (n) => n - 1, S = (n) => 18 + n - 1;
  const EX = [
    { hand: [P(1), P(2), P(7), P(8), P(9), 32, 32, 33, 33, 33, MN(9), MN(9), MN(9), P(3)] },
    { hand: [MN(2), MN(3), MN(4), P(5), P(6), P(7), S(3), S(4), S(5), S(6), S(7), P(2), P(2), S(8)] },
    { hand: [MN(1), MN(1), P(4), P(4), P(7), P(7), S(2), S(2), S(9), S(9), 27, 27, 33, 33] },
    { hand: [MN(2), MN(3), MN(5), MN(6), P(3), P(4), P(4), S(5), S(6), S(7), S(8), 33, 33, 29] },
    { sanma: true, hand: [P(2), P(3), P(4), P(5), P(6), P(7), S(3), S(4), S(6), S(7), S(8), 31, 31], nuki: 1, dora: [P(4)] },
  ];
  document.querySelectorAll('[data-ex]').forEach((b) => {
    b.onclick = () => {
      const ex = EX[+b.dataset.ex];
      setSanma(!!ex.sanma);
      state.hand = ex.hand.slice(); state.win = state.hand.length - 1; state.melds = []; state.mode = 'hand';
      state.nuki = ex.nuki || 0; state.doraIndicators = (ex.dora || []).slice(); state.uraIndicators = [];
      render();
    };
  });
  $('btnDel').onclick = () => {
    if (!state.hand.length) return;
    state.hand.splice(state.win >= 0 ? state.win : state.hand.length - 1, 1);
    state.win = state.hand.length - 1;
    render();
  };
  $('btnClear').onclick = () => { state.hand = []; state.win = -1; state.melds = []; state.doraIndicators = []; state.uraIndicators = []; state.nuki = 0; state.aka = 0; render(); };
  const m = location.hash.match(/^#ex(\d)$/);
  if (m && EX[+m[1]]) document.querySelector(`[data-ex="${m[1]}"]`).click();
  else render();
})();
