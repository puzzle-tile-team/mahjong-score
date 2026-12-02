(function () {
  const M = window.Mahjong;
  const state = {
    hand: [], win: -1, melds: [], mode: 'hand',
    tsumo: false, bakaze: 0, jikaze: 1,
    riichi: false, doubleRiichi: false, ippatsu: false, haitei: false, rinshan: false, chankan: false,
    dora: 0, honba: 0,
  };
  const MODES = [
    { id: 'hand', name: '手牌', hint: '牌をタップして手牌に入れます（鳴いていない牌）' },
    { id: 'chi', name: 'チー', hint: '順子のいちばん小さい牌をタップ（例：3萬→345萬）' },
    { id: 'pon', name: 'ポン', hint: 'ポンした牌をタップ' },
    { id: 'minkan', name: '明槓', hint: '明槓（大明槓・加槓）した牌をタップ' },
    { id: 'ankan', name: '暗槓', hint: '暗槓した牌をタップ' },
  ];
  const MELD_NAMES = { chi: 'チー', pon: 'ポン', minkan: '明槓', ankan: '暗槓' };
  const CHECKS = [
    ['riichi', 'リーチ'], ['doubleRiichi', 'ダブルリーチ'], ['ippatsu', '一発'],
    ['haitei', '海底・河底'], ['rinshan', '嶺上開花'], ['chankan', '槍槓'],
  ];
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  function tileEl(t, opts = {}) {
    const b = el(opts.button ? 'button' : 'span', 'tile' + (opts.small ? ' sm' : ''));
    if (t < 27) {
      const s = Math.floor(t / 9);
      b.classList.add(['m', 'p', 's-sou'][s]);
      b.append(el('span', 'n', String(t % 9 + 1)), el('span', 's', ['萬', '筒', '索'][s]));
    } else {
      const ch = M.tileName(t);
      b.classList.add(t <= 30 ? 'z-wind' : t === 31 ? 'z-haku' : t === 32 ? 'z-hatsu' : 'z-chun');
      b.append(el('span', 'n', ch));
    }
    b.setAttribute('aria-label', M.tileName(t));
    return b;
  }

  function usedCount(t) {
    let n = state.hand.filter((x) => x === t).length;
    state.melds.forEach((m) => {
      if (m.type === 'chi') { if (t >= m.tile && t <= m.tile + 2) n++; }
      else if (m.tile === t) n += m.type === 'pon' ? 3 : 4;
    });
    return n;
  }
  const slots = () => state.hand.length + state.melds.length * 3;

  function canAdd(t) {
    const mode = state.mode;
    if (mode === 'hand') return slots() < 14 && usedCount(t) < 4;
    if (slots() + 3 > 14 || state.melds.length >= 4) return false;
    if (mode === 'chi') return t < 27 && t % 9 <= 6 && [t, t + 1, t + 2].every((x) => usedCount(x) < 4);
    if (mode === 'pon') return usedCount(t) <= 1;
    return usedCount(t) === 0;
  }

  function add(t) {
    if (!canAdd(t)) return;
    if (state.mode === 'hand') { state.hand.push(t); state.win = state.hand.length - 1; }
    else state.melds.push({ type: state.mode, tile: t });
    render();
  }

  function renderModes() {
    const box = $('modes'); box.innerHTML = '';
    MODES.forEach((m) => {
      const b = el('button', state.mode === m.id ? 'on' : '', m.name);
      b.onclick = () => { state.mode = m.id; render(); };
      box.append(b);
    });
    $('modeHint').textContent = MODES.find((m) => m.id === state.mode).hint;
  }

  function renderPalette() {
    const p = $('palette'); p.innerHTML = '';
    for (let t = 0; t < 34; t++) {
      const b = tileEl(t, { button: true });
      b.disabled = !canAdd(t);
      b.onclick = () => add(t);
      p.append(b);
    }
  }

  function renderHand() {
    const h = $('hand'); h.innerHTML = '';
    const need = 14 - state.melds.length * 3;
    $('handCount').textContent = `手牌 ${state.hand.length} / ${need} 枚` + (state.melds.length ? `（鳴き ${state.melds.length} 組）` : '');
    const idx = state.hand.map((t, i) => i).filter((i) => i !== state.win).sort((a, b) => state.hand[a] - state.hand[b]);
    idx.forEach((i) => {
      const b = tileEl(state.hand[i], { button: true });
      b.onclick = () => { state.win = i; render(); };
      h.append(b);
    });
    if (state.win >= 0) {
      h.append(el('span', 'gap'));
      const w = el('span', 'winwrap');
      const b = tileEl(state.hand[state.win], { button: true });
      b.classList.add('win');
      w.append(el('span', 'winlabel', '和了牌'), b);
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
    box.append(minus, el('span', '', String(state[key])), plus);
  }

  function renderConditions() {
    seg('segWin', ['ロン', 'ツモ'], () => (state.tsumo ? 1 : 0), (i) => { state.tsumo = i === 1; });
    seg('segBa', ['東', '南', '西', '北'], () => state.bakaze, (i) => { state.bakaze = i; });
    seg('segJi', ['東', '南', '西', '北'], () => state.jikaze, (i) => { state.jikaze = i; });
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
        render();
      };
      l.append(inp, document.createTextNode(name));
      c.append(l);
    });
    stepper('stDora', 'dora', 20);
    stepper('stHonba', 'honba', 20);
  }

  const fmt = (n) => n.toLocaleString('ja-JP');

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
    if (slots() < 14) {
      box.append(el('p', 'hint', `あと ${14 - slots()} 枚選ぶと計算します。`));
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
      let pay = '';
      if (!r.tsumo) pay = `ロン：放銃した人が ${fmt(p.ron)}点 払う`;
      else if (r.dealer) pay = `ツモ：子が ${fmt(p.all)}点ずつ（${fmt(p.all)}オール）`;
      else pay = `ツモ：親が ${fmt(p.dealerPays)}点、子が ${fmt(p.childPays)}点ずつ`;
      big.append(el('div', 'pay', `${r.dealer ? '親' : '子'}の${pay}`));
      box.append(big);
    }
    (r.warnings || []).forEach((w) => box.append(el('p', 'warn', '※ ' + w)));

    // 手の形
    const b1 = el('div', 'block');
    b1.append(el('h3', '', '① 手の形を分ける'));
    const gs = el('div', 'groups');
    const winTile = input.winTile;
    if (r.form === 'kokushi') {
      gs.append(groupView(state.hand.slice().sort((a, b) => a - b), '国士無双', winTile));
    } else if (r.form === 'chiitoi') {
      r.pairs.forEach((t) => gs.append(groupView([t, t], '対子', t === winTile ? winTile : null)));
    } else {
      r.groups.forEach((g) => gs.append(groupView(M.groupTiles(g), M.groupLabel(g), g.isWin ? winTile : null)));
      gs.append(groupView([r.pair, r.pair], '雀頭', r.pairIsWin ? winTile : null));
    }
    b1.append(gs);
    b1.append(el('p', 'hint', `待ち：${M.WAIT_NAMES[r.wait]}` + (r.alternatives > 1 ? `　（${r.alternatives}通りの分け方のうち、いちばん高くなる形）` : '')));
    box.append(b1);

    // 役
    const b2 = el('div', 'block');
    b2.append(el('h3', '', '② 役と翻'));
    const t2 = el('table', 'tbl');
    if (!r.yaku.length) t2.append(el('tr', '', '<td>役なし</td><td class="num">0翻</td>'));
    r.yaku.forEach((y) => {
      const v = r.yakumanCount ? '役満' : `${y.han}翻`;
      t2.append(el('tr', '', `<td>${y.name}<span class="d">${y.desc}</span></td><td class="num">${v}</td>`));
    });
    if (!r.yakumanCount && r.dora) t2.append(el('tr', '', `<td>ドラ</td><td class="num">${r.dora}翻</td>`));
    if (!r.yakumanCount) t2.append(el('tr', 'sum', `<td>合計</td><td class="num">${r.han}翻</td>`));
    b2.append(t2);
    box.append(b2);
    if (!r.ok) return;

    // 符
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

    // 点数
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
    } else if (r.dealer) {
      f.append(el('div', '', `親のツモ：子3人が ${fmt(p.base)} × 2 = ${fmt(p.base * 2)} → 切り上げ${hb} <b>${fmt(p.all)}点ずつ</b>`));
    } else {
      f.append(el('div', '', `子のツモ：親は ${fmt(p.base)} × 2 → <b>${fmt(p.dealerPays)}点</b>、子は ${fmt(p.base)} × 1 → <b>${fmt(p.childPays)}点</b>（切り上げ${hb}）`));
    }
    f.append(el('div', '', `合計 <b>${fmt(p.total)}点</b>`));
    b4.append(f);
    box.append(b4);
  }

  function render() {
    renderModes(); renderPalette(); renderHand(); renderConditions(); renderResult();
  }

  const P = (n) => 9 + n - 1, MN = (n) => n - 1, S = (n) => 18 + n - 1;
  const EX = [
    { hand: [P(1), P(2), P(7), P(8), P(9), 32, 32, 33, 33, 33, MN(9), MN(9), MN(9), P(3)] },
    { hand: [MN(2), MN(3), MN(4), P(5), P(6), P(7), S(3), S(4), S(5), S(6), S(7), P(2), P(2), S(8)] },
    { hand: [MN(1), MN(1), P(4), P(4), P(7), P(7), S(2), S(2), S(9), S(9), 27, 27, 33, 33] },
  ];
  document.querySelectorAll('[data-ex]').forEach((b) => {
    b.onclick = () => {
      const ex = EX[+b.dataset.ex];
      state.hand = ex.hand.slice(); state.win = state.hand.length - 1; state.melds = []; state.mode = 'hand';
      render();
    };
  });
  $('btnDel').onclick = () => {
    if (state.win < 0) return;
    state.hand.splice(state.win, 1);
    state.win = state.hand.length - 1;
    render();
  };
  $('btnClear').onclick = () => { state.hand = []; state.win = -1; state.melds = []; render(); };
  const m = location.hash.match(/^#ex(\d)$/);
  if (m && EX[+m[1]]) document.querySelector(`[data-ex="${m[1]}"]`).click();
  else render();
})();
