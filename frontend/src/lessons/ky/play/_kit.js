/* 31-сабактан баштап оюндарга жана тажрыйбаларга жалпы: оюндун талаасы, слайдерлер, графиктин октору, мамычалар. */
import { C, D, box, line, path, row, t } from '../../art.js';
import { num } from '../../../core/board.js';
import { paramFields, readParams } from '../../../core/sim.js';

export const OK = (text = 'Текшерүү') => `<button class="btn y" data-ok style="margin-top:14px">${text}</button>`;

/** Оюндун кадамы: суроо, чийме жана анын астындагы башкаруу. Чийменин элементин кайтарат. */
export function panel(stage, q, below = OK()) {
  stage.innerHTML = `<p class="q">${q}</p><div data-pic></div>${below}`;
  return stage.querySelector('[data-pic]');
}
export const onOk = (stage, fn) => { stage.querySelector('[data-ok]').onclick = fn; };

/** Оюндун слайдерлери: panel'дин below бөлүгүнө sliders.html, анан sliders.wire. Учурдагы маанилерди берүүчү функцияны кайтарат. */
export const sliders = {
  html: (n, params) => `<div style="margin-top:14px">${paramFields(params, (k) => `g${n}-${k}`)}</div>`,
  wire(stage, n, params, onChange) {
    const inputs = params.map((q) => [q, stage.querySelector(`#g${n}-${q.k}`)]);
    const read = () => readParams(inputs);
    inputs.forEach(([, el]) => { el.oninput = () => onChange(read()); });
    onChange(read());
    return read;
  },
};

/** Басыла турган бөлүк (core/play.js → onPick(stage, '.hot', …)). */
export const hot = (i, name, parts) => `<g class="hot" tabindex="0" role="button" aria-label="${name}" data-i="${i}">${[parts].flat(9).join('')}</g>`;

/** Графиктин октору. o: x, y — башталышы; w, h — өлчөмү; xm, ym — чектери; xs, ys — бөлүктөрдүн кадамы; xl, yl — аталыштары. */
export function axes(o) {
  const X = (v) => o.x + (v / o.xm) * o.w;
  const Y = (v) => o.y - (v / o.ym) * o.h;
  const n = (m, s) => Math.round(m / s) + 1;
  const svg = `<g stroke-opacity=".2" stroke-width="1.5">${row(n(o.xm, o.xs), (i) => line(X(i * o.xs), o.y, X(i * o.xs), o.y - o.h))}${row(n(o.ym, o.ys), (i) => line(o.x, Y(i * o.ys), o.x + o.w, Y(i * o.ys)))}</g>`
    + path(`M${o.x} ${o.y - o.h} V${o.y} H${o.x + o.w}`)
    + row(n(o.xm, o.xs), (i) => t(X(i * o.xs), o.y + 18, num(i * o.xs, 2), 'currentColor', 14))
    + row(n(o.ym, o.ys) - 1, (i) => t(o.x - 7, Y((i + 1) * o.ys) + 5, num((i + 1) * o.ys, 2), 'currentColor', 14, 'end'))
    + t(o.x + o.w, o.y + 36, o.xl, 'currentColor', 15, 'end') + t(o.x - 6, o.y - o.h - 12, o.yl, 'currentColor', 15, 'start');
  return { X, Y, svg };
}
/** y = f(x) ийри сызыгы, x a'дан b'га чейин. */
export const curve = (f, a, b, { X, Y }, color = '', n = 48) => path(`M${Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return `${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}`; }).join(' L')}`, 'none', color);

/** Тик мамычалар: list = [[аты, маани, түс]], max — толук бийиктикке туура келген маани. */
export const bars = (x, y, h, list, max, w = 40, gap = 18) => list.map(([name, v, fill], i) => {
  const k = Math.max(0, Math.min(1, v / max)) * h;
  const left = x + i * (w + gap);
  return box(left, y - h, w, h, C, 3) + (k > 0.5 ? box(left, y - k, w, k, fill, 3) : '') + t(left + w / 2, y + 19, name, 'currentColor', 15);
}).join('');

/** Чыраган: on — 0…1 жарыктыгы. */
export const bulb = (x, y, on = 0, r = 17) => (on > 0.02 ? `<g opacity="${Math.min(1, 0.25 + on * 0.75).toFixed(2)}">${row(8, (i) => { const a = (i * Math.PI) / 4; const R = r + 7 + on * 10; return line(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), x + Math.cos(a) * R, y + Math.sin(a) * R); })}</g>` : '')
  + `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--card)"/>`
  + `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${on > 0.02 ? `rgba(255,216,77,${Math.min(1, 0.3 + on * 0.7).toFixed(2)})` : 'var(--card)'}"/>`
  + `<path d="M${x - r * 0.7} ${y - r * 0.7} L${x + r * 0.7} ${y + r * 0.7} M${x + r * 0.7} ${y - r * 0.7} L${x - r * 0.7} ${y + r * 0.7}" ${on > 0.02 ? `stroke="${D}"` : ''}/>`;
