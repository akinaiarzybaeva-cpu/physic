/* Астрономия сабактарына жалпы: түнкү асман, түндүк жылдыздар, Айдын фазасы жана түнкү фон. */
import { W, Y, circ, line, path } from '../../art.js';

export const NIGHT = '#26345c';
export const night = (w, h, x = 0, y = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${NIGHT}" stroke="none"/>`;
export const star = (x, y, r = 4, fill = Y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="fill:${fill}" stroke="none"/>`;

/* Чыныгы координаттар: [түз чыгуу, саат; жантаюу, градус] */
export const DIPPER = [[13.79, 49.3], [13.4, 54.9], [12.9, 56], [12.26, 57], [11.9, 53.7], [11.03, 56.4], [11.06, 61.75]]; // Алькаид … Мерак, Дубхе
export const CASSIOPEIA = [[0.15, 59.15], [0.68, 56.5], [0.95, 60.7], [1.43, 60.2], [1.91, 63.7]];
export const DIPPER_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
export const CASS_LINES = [[0, 1], [1, 2], [2, 3], [3, 4]];
/** Түндүктү караган байкоочунун асманы: [cx, cy] — Темир казык, k — бир градустун пиксели, lst — жылдыз убактысы (саат). Асман саат жебесине каршы айланат. */
export const skyAt = ([ra, dec], lst, [cx, cy], k) => { const a = ((ra - lst) * Math.PI) / 12; const r = (90 - dec) * k; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
export const figure = (pts, lines, color = '#8fa3d8') => `<g style="stroke:${color}" stroke-width="2">${lines.map(([a, b]) => line(...pts[a].map((v) => +v.toFixed(1)), ...pts[b].map((v) => +v.toFixed(1)))).join('')}</g>`;

/** Айдын көрүнүшү Түндүк жарым шарда: age 0…1 (0 — жаңы Ай, 0,25 — биринчи чейрек, 0,5 — толук Ай). */
export function moonFace(x, y, r, age, lit = Y) {
  const a = ((age % 1) + 1) % 1;
  const c = Math.cos(2 * Math.PI * a); // терминатордун жарым огу
  const up = a <= 0.5;
  const s = circ(x, y, r, '#3d4d7d');
  if (a < 0.015 || a > 0.985) return s;
  if (Math.abs(a - 0.5) < 0.015) return circ(x, y, r, lit);
  const rx = Math.abs(c) * r;
  return `${s}<path d="M${x} ${y - r} A${r} ${r} 0 0 ${up ? 1 : 0} ${x} ${y + r} A${rx.toFixed(1)} ${r} 0 0 ${(up ? c > 0 : c < 0) ? 0 : 1} ${x} ${y - r} Z" style="fill:${lit}" stroke="none"/><circle cx="${x}" cy="${y}" r="${r}" fill="none"/>`;
}
export const litPart = (age) => (1 - Math.cos(2 * Math.PI * age)) / 2;
export const MONTH = 29.5;
export const phaseName = (day) => { const a = ((day / MONTH) % 1 + 1) % 1; const near = (x) => Math.abs(a - x) < 0.035 || Math.abs(a - x - 1) < 0.035 || Math.abs(a - x + 1) < 0.035; return near(0) ? 'жаңы Ай' : near(0.25) ? 'биринчи чейрек' : near(0.5) ? 'толук Ай' : near(0.75) ? 'акыркы чейрек' : a < 0.25 ? 'жаңырган орок Ай' : a < 0.5 ? 'өсүп жаткан Ай' : a < 0.75 ? 'кемип жаткан Ай' : 'эскирген орок Ай'; };

/** Үстүнөн көрүнгөн Жер же Ай: Күн сол жакта, оң жарымы караңгы. */
export const lit = (x, y, r, fill = W) => circ(x, y, r, fill) + path(`M${x} ${y - r} A${r} ${r} 0 0 1 ${x} ${y + r} Z`, NIGHT);
