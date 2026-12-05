(function () {
  const BLUE = '#1f4fa3', RED = '#b3261e', GREEN = '#1f7a4d';
  const KANJI = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const HONORS = ['東', '南', '西', '北', '白', '發', '中'];

  const dot = (x, y, r, c) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.3}" fill="${c}"/>`;

  const PIN = [
    null,
    [[15, 11, 5.6, BLUE], [15, 29, 5.6, GREEN]],
    [[8, 9, 4.6, BLUE], [15, 20, 4.6, RED], [22, 31, 4.6, GREEN]],
    [[9, 12, 4.8, BLUE], [21, 12, 4.8, GREEN], [9, 28, 4.8, GREEN], [21, 28, 4.8, BLUE]],
    [[8.5, 10, 4.3, BLUE], [21.5, 10, 4.3, GREEN], [15, 20, 4.3, RED], [8.5, 30, 4.3, GREEN], [21.5, 30, 4.3, BLUE]],
    [[9, 8, 4, GREEN], [21, 8, 4, GREEN], [9, 21, 4, RED], [21, 21, 4, RED], [9, 32, 4, RED], [21, 32, 4, RED]],
    [[7, 6, 3.4, GREEN], [15, 10, 3.4, GREEN], [23, 14, 3.4, GREEN], [9.5, 24, 3.6, RED], [20.5, 24, 3.6, RED], [9.5, 33, 3.6, RED], [20.5, 33, 3.6, RED]],
    [7, 15.3, 24.3, 33.5].flatMap((y) => [[9.5, y, 3.7, BLUE], [20.5, y, 3.7, BLUE]]),
    [9, 20, 31].flatMap((y, i) => [7, 15, 23].map((x) => [x, y, 3.6, i === 1 ? RED : i === 0 ? BLUE : GREEN])),
  ];

  const stick = (x, y, h, c) =>
    `<rect x="${x - 1.8}" y="${y}" width="3.6" height="${h}" rx="1.6" fill="${c}"/><rect x="${x - 2.2}" y="${y + h / 2 - 0.6}" width="4.4" height="1.2" fill="${c}"/><line x1="${x}" y1="${y + 1.2}" x2="${x}" y2="${y + h - 1.2}" stroke="#fff" stroke-width="0.7" opacity=".7"/>`;

  const SOU = [
    null,
    [[15, 5, 13, GREEN], [15, 22, 13, GREEN]],
    [[15, 5, 13, GREEN], [9, 22, 13, GREEN], [21, 22, 13, GREEN]],
    [[9, 5, 13, GREEN], [21, 5, 13, GREEN], [9, 22, 13, GREEN], [21, 22, 13, GREEN]],
    [[7.5, 4, 12, GREEN], [22.5, 4, 12, GREEN], [15, 14, 12, RED], [7.5, 24, 12, GREEN], [22.5, 24, 12, GREEN]],
    [[7, 5, 13, GREEN], [15, 5, 13, GREEN], [23, 5, 13, GREEN], [7, 22, 13, GREEN], [15, 22, 13, GREEN], [23, 22, 13, GREEN]],
    [[15, 2.5, 10, RED], [7, 14, 10, GREEN], [15, 14, 10, GREEN], [23, 14, 10, GREEN], [7, 27, 10, GREEN], [15, 27, 10, GREEN], [23, 27, 10, GREEN]],
    [5.5, 11.8, 18.2, 24.5].flatMap((x) => [[x, 5, 13, GREEN], [x, 22, 13, GREEN]]),
    [2.5, 15, 27.5].flatMap((y) => [7, 15, 23].map((x) => [x, y, 10, x === 15 ? RED : GREEN])),
  ];

  const BIRD =
    `<path d="M9 30 C6 22 9 13 16 11 C21 10 24 14 22 19 C20 25 15 29 9 30 Z" fill="${GREEN}"/>` +
    `<circle cx="20" cy="10" r="3.4" fill="${GREEN}"/><circle cx="21" cy="9.4" r="0.9" fill="#fff"/>` +
    `<path d="M23 10 L27 11 L23 12 Z" fill="${RED}"/><path d="M18 7 L19 3 L21 6.5 L23 3.5 L22.5 7.5 Z" fill="${RED}"/>` +
    `<path d="M9 30 L5 36 M11 30 L10 37 M13 29 L15 36" stroke="${RED}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M12 20 C15 18 18 19 19 21" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>`;

  const txt = (x, y, size, c, s) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="middle" dominant-baseline="central" font-weight="700" font-family="'Hiragino Mincho ProN','Noto Serif CJK JP','Noto Sans CJK JP',serif">${s}</text>`;

  function tileSvg(t) {
    let body = '';
    if (t < 9) body = txt(15, 12, 13, '#222', KANJI[t]) + txt(15, 29, 14, RED, '萬');
    else if (t < 18) { const n = t - 9; body = n === 0 ? dot(15, 20, 11, BLUE) + `<circle cx="15" cy="20" r="4.8" fill="none" stroke="${RED}" stroke-width="1.4"/>` : PIN[n].map((d) => dot(...d)).join(''); }
    else if (t < 27) { const n = t - 18; body = n === 0 ? BIRD : SOU[n].map((s) => stick(...s)).join(''); }
    else if (t === 31) body = `<rect x="6" y="7" width="18" height="26" rx="2" fill="none" stroke="${BLUE}" stroke-width="2"/>`;
    else body = txt(15, 20, 21, t === 32 ? GREEN : t === 33 ? RED : '#222', HONORS[t - 27]);
    return `<svg viewBox="0 0 30 40" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  window.TileArt = { tileSvg };
})();
