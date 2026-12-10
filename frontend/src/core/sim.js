/* Симулятордун кыймылдаткычы: слайдерлер, анимация, сандар жана график.
   mountSim(box, {
     id, params: [{ k, label, min, max, step, value, unit, d }] же [{ k, label, options: [[маани, аты]] }],
     h,                                // чийменин бийиктиги (туурасы 480)
     tMax: (p) => сек,                 // качан токтойт
     speed,                            // модель убактысынын ылдамдыгы (демейки 1)
     at: (t, p) => state,              // t учурундагы абал — так формула менен
     draw: (s, p, t) => 'svg',
     out: (s, p, t) => [[аты, мааниси]],
     graph: { x: (s, t) => t, xl, yl, xMax: (p), yMax: (p), lines: [{ f: (s) => y, name }] },
   }) */
import { t } from './i18n.js';
import { plot } from './ui.js';
import { num } from './board.js';

const COLORS = ['var(--red)', 'light-dark(#2563c9, #7fb0ff)', 'var(--ok)'];
const N = 60; // графиктеги чекиттер

/** Октун ыңгайлуу чеги жана кадамы: 47 → { max: 50, step: 10 }. */
export function axis(v) {
  if (!(v > 0)) return { max: 1, step: 0.2 };
  const raw = v / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s * 5 >= v * 0.999);
  return { max: step * 5, step };
}

/** Слайдерлердин жана тандоолордун HTML'и. id — аталыштан элементтин id'син түзөт. */
export const paramFields = (params, id) => params.map((q) => (q.options
  ? `<div class="sl s2"><label for="${id(q.k)}">${q.label}</label><select id="${id(q.k)}">${q.options.map(([v, n]) => `<option value="${v}"${v === q.value ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`
  : `<div class="sl"><label for="${id(q.k)}">${q.label}</label><input type="range" id="${id(q.k)}" min="${q.min}" max="${q.max}" step="${q.step ?? 1}" value="${q.value}"><output for="${id(q.k)}"></output></div>`)).join('');
/** Учурдагы маанилерди окуп, слайдерлердин жанына жазат. inputs: [[параметр, элемент]] */
export function readParams(inputs) {
  inputs.forEach(([q, el]) => { if (!q.options) el.nextElementSibling.textContent = `${num(+el.value, q.d ?? 1)} ${q.unit}`; });
  return Object.fromEntries(inputs.map(([q, el]) => [q.k, +el.value]));
}

export function mountSim(box, o) {
  const id = (k) => `sim-${o.id}-${k}`;
  box.innerHTML = `<div class="two"><div>
<svg class="dboard" viewBox="0 0 480 ${o.h}" role="img" aria-label="${t('Симуляциянын сүрөтү')}"></svg>
<div class="row" style="margin-top:14px"><button class="btn y" data-ref="run"></button><button class="btn" data-ref="zero">↻ ${t('Башынан')}</button></div>
<dl class="outs" data-ref="outs"></dl></div>
<div>${paramFields(o.params, id)}
<div class="fig"><svg role="img" aria-label="${t('График')}"></svg></div>
<p class="legend">${o.graph.lines.map((l, i) => `<span><i style="background:${COLORS[i]}"></i>${l.name}</span>`).join('')}</p></div></div>`;
  const stage = box.querySelector('.dboard');
  const gr = box.querySelector('.fig svg');
  const run = box.querySelector('[data-ref="run"]');
  const inputs = o.params.map((q) => [q, box.querySelector('#' + id(q.k))]);
  let p = {};
  let time = 0;
  let playing = false;
  let last = 0;

  const read = () => { p = readParams(inputs); };
  const end = () => o.tMax(p);

  function paint() {
    const s = o.at(time, p);
    stage.innerHTML = o.draw(s, p, time);
    box.querySelector('[data-ref="outs"]').innerHTML = o.out(s, p, time).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    run.textContent = playing ? `❚❚ ${t('Токтотуу')}` : time >= end() ? `▶ ${t('Кайра баштоо')}` : `▶ ${t('Баштоо')}`;
    const x = (tt, ss) => (o.graph.x ? o.graph.x(ss, tt) : tt);
    const pts = o.graph.lines.map(() => []);
    if (time > 0) {
      for (let i = 0; i <= N; i++) {
        const tt = (time * i) / N;
        const ss = o.at(tt, p);
        o.graph.lines.forEach((l, j) => pts[j].push([x(tt, ss), l.f(ss)]));
      }
    }
    plot(gr, {
      x: { ...axis(o.graph.xMax ? o.graph.xMax(p) : end()), label: o.graph.xl },
      y: { ...axis(o.graph.yMax(p)), label: o.graph.yl },
      curves: pts.map((c, i) => ({ pts: c, color: COLORS[i] })),
    });
  }
  function frame(now) {
    if (!playing) return;
    if (!box.isConnected || box.closest('[hidden]')) { playing = false; paint(); return; } // башка бетке өттү
    time = Math.min(end(), time + (Math.min(100, Math.max(0, now - last)) / 1000) * (typeof o.speed === 'function' ? o.speed(p) : o.speed ?? 1));
    last = now;
    if (time >= end()) playing = false;
    paint();
    if (playing) requestAnimationFrame(frame);
  }
  run.onclick = () => {
    if (!playing && time >= end()) time = 0;
    playing = !playing;
    last = performance.now();
    if (playing) requestAnimationFrame(frame);
    paint();
  };
  const zero = () => { playing = false; time = 0; read(); paint(); };
  box.querySelector('[data-ref="zero"]').onclick = zero;
  inputs.forEach(([, el]) => { el.oninput = zero; });
  new ResizeObserver(paint).observe(gr);
  zero();
}
