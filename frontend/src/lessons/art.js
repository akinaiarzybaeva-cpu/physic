/* Сабактардагы иллюстрациялар үчүн чийүү куралдары. Талаа: 480 × 200.
   Сызыктар currentColor менен чийилет — караңгы режимде да көрүнөт.
   Түстүү фигуранын үстүндөгү жазуу үчүн D (кара-көк) түсүн колдон. */
export const Y = '#ffd84d', B = '#8fc1ee', G = '#93d3a2', P = '#f5a3ad', W = '#ffffff', D = '#1d2b4f', R = 'var(--red)', C = 'var(--card)';

export const svg = (label, ...parts) => `<svg viewBox="0 0 480 200" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${parts.flat().join('')}</svg>`;

/** Жазуу: t(x, y, 'текст', түс, өлчөм, тегиздөө) */
export const t = (x, y, s, color = 'currentColor', size = 19, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Rubik, sans-serif" font-weight="500" font-size="${size}" stroke="none" style="fill:${color}">${s}</text>`;
const st = (fill, stroke) => `style="fill:${fill}${stroke ? `;stroke:${stroke}` : ''}"`;
export const box = (x, y, w, h, fill = C, rx = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${st(fill)}/>`;
export const circ = (x, y, r, fill = C) => `<circle cx="${x}" cy="${y}" r="${r}" ${st(fill)}/>`;
export const ell = (x, y, rx, ry, fill = 'none', dash = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${st(fill)} stroke-dasharray="${dash}"/>`;
export const path = (d, fill = 'none', stroke = '') => `<path d="${d}" ${st(fill, stroke)}/>`;
export const line = (x1, y1, x2, y2, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-dasharray="${dash}"/>`;
/** Жебе (күч, кыймыл багыты). */
export const arrow = (x1, y1, x2, y2, color = R) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d) => `${(x2 - 11 * Math.cos(a + d)).toFixed(1)} ${(y2 - 11 * Math.sin(a + d)).toFixed(1)}`;
  return `<path d="M${x1} ${y1} L${x2} ${y2} M${p(0.5)} L${x2} ${y2} L${p(-0.5)}" style="stroke:${color}" stroke-width="3.5"/>`;
};
/** Бир катарга тизилген фигуралар: row(саны, (i) => фигура) */
export const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
/** Түстүү тегерек жана анын ичиндеги белги. */
export const ball = (x, y, r, fill, s = '', size = 19) => circ(x, y, r, fill) + (s ? t(x, y + size * 0.36, s, D, size) : '');
/** Түстүү кутуча жана анын ичиндеги жазуу. */
export const tag = (x, y, w, h, fill, s, size = 18) => box(x, y, w, h, fill) + t(x + w / 2, y + h / 2 + size * 0.36, s, D, size);
/** Даярдык тизмеси (4 сапка чейин). */
export const checklist = (items) => box(70, 12, 340, 176, W) + items.map((s, i) => box(92, 30 + i * 38, 24, 24, G)
  + `<path d="M97 ${42 + i * 38} l6 7 l10 -14" stroke="${D}"/>` + t(132, 48 + i * 38, s, D, 19, 'start')).join('');
/** Оюндун чиймеси: туурасы 480, бийиктиги h. role — ичинде басыла турган бөлүктөр болсо 'group'. */
export const scene = (h, label, parts, role = 'img') => `<svg class="dboard" viewBox="0 0 480 ${h}" role="${role}" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${[parts].flat(9).join('')}</svg>`;
/** Шкала: сызгыч. x — нөлдүн орду, cm — узундугу, step — 1 смдин туурасы. */
export const ruler = (x, y, cm, step) => box(x - 10, y, cm * step + 20, 42, Y)
  + row(cm * 10 + 1, (i) => `<line x1="${x + (i * step) / 10}" y1="${y}" x2="${x + (i * step) / 10}" y2="${y + (i % 10 ? (i % 5 ? 7 : 11) : 16)}" stroke="${D}" stroke-width="1.3"/>`)
  + row(cm + 1, (i) => t(x + i * step, y + 34, i, D, 15));
