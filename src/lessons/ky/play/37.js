/* 37-сабак. Оюн: педалды керектүү ыргак менен басып, генератордун кубаттуулугун кармоо. Тажрыйба: тепкичке чыгуунун кубаттуулугу. */
import { B, D, G, R, W, Y, arrow, box, circ, line, path, row, scene, t } from '../../art.js';
import { num } from '../../../core/board.js';
import { person } from './_move.js';
import { OK, bulb, onOk, panel } from './_kit.js';

const WIN = 2; // кубаттуулук акыркы 2 секунд боюнча эсептелет
const HOLD = 3; // канча секунд кармоо керек
/* A — бир басуудагы жумуш (Дж), lo/hi — керектүү кубаттуулук (Вт) */
const ROUNDS = [
  { q: 'LED лампа <b>10–30 Вт</b> аралыгында күйөт. Бир басуу — <b>20 Дж</b>. Ыргакты 3 секунд карма.', A: 20, lo: 10, hi: 30, what: 'лампа', why: 'Болжол менен секундда 1 басуу: 20 Дж : 1 с = 20 Вт.' },
  { q: 'Желдеткичке <b>40–60 Вт</b> керек. Бир басуу — <b>20 Дж</b>. Секундда канча басасың?', A: 20, lo: 40, hi: 60, what: 'желдеткич', why: '50 Вт үчүн секундда 2,5 басуу: 20 · 2,5 = 50 Вт.' },
  { q: 'Оор педаль: бир басуу — <b>50 Дж</b>. Ноутбукка <b>50–80 Вт</b> керек.', A: 50, lo: 50, hi: 80, what: 'ноутбук', why: 'Жумуш чоңойду, демек жайыраак бассаң болот: секундда 1 басуу — 50 Вт.' },
  { q: 'Эми жеңил педаль: бир басуу — <b>10 Дж</b>. Лампага <b>20–40 Вт</b> керек.', A: 10, lo: 20, hi: 40, what: 'лампа', why: 'Бир басуудагы жумуш аз болгондо тезирээк басуу керек: секундда 3 басуу — 30 Вт.' },
];
const MAX = 120;
const FAN = 'M430 60 q-8 -20 0 -24 q8 4 0 24 M430 60 q20 -8 24 0 q-4 8 -24 0 M430 60 q8 20 0 24 q-8 -4 0 -24 M430 60 q-20 8 -24 0 q4 -8 24 0';
const view = (r, N, held, turn) => {
  const a = (w) => Math.PI * (1 - Math.min(1, w / MAX));
  const at = (w, d) => [140 + Math.cos(a(w)) * d, 150 - Math.sin(a(w)) * d];
  const arc = (x, y) => `M${at(x, 92).map((v) => v.toFixed(1)).join(' ')} A92 92 0 0 1 ${at(y, 92).map((v) => v.toFixed(1)).join(' ')}`;
  const good = N >= r.lo && N <= r.hi;
  const user = r.what === 'лампа' ? bulb(430, 60, good ? 1 : N > 0 && N < r.lo ? 0.2 : 0, 20)
    : r.what === 'желдеткич' ? circ(430, 60, 30, B) + `<g transform="rotate(${good ? turn * 70 : 0} 430 60)">${path(FAN, W)}</g>`
      : box(396, 36, 68, 44, good ? '#bfe3ff' : D) + path('M386 84 h88 l-6 8 h-76 Z', '#9aa3b5');
  return scene(214, `Кубаттуулук ${num(N)} ватт`, [path(arc(0, MAX)), `<g stroke-width="12" stroke-linecap="butt">${path(arc(r.lo, r.hi), 'none', 'var(--ok)')}</g>`, row(7, (i) => { const [x, y] = at(i * 20, 114); return t(x, y + 5, i * 20, 'currentColor', 14); }),
    line(140, 150, ...at(N, 78)), circ(140, 150, 7, R), t(140, 184, `${num(N)} Вт`, good ? 'var(--ok)' : R, 24),
    circ(330, 130, 34, W), `<g transform="rotate(${turn * 60} 330 130)">${line(330, 92, 330, 168)}${box(314, 86, 32, 9, Y, 2)}${box(314, 165, 32, 9, Y, 2)}</g>`, user,
    box(300, 192, 160, 12, 'var(--card)', 6), held > 0 ? box(300, 192, Math.max(8, 160 * Math.min(1, held / HOLD)), 12, G, 6) : '', t(290, 203, 'кармоо', 'currentColor', 15, 'end')]);
};

export const game = {
  title: 'Педалдуу генератор',
  rule: 'Педалды кайра-кайра бас: ар бир басуу жумуш аткарат, ал эми <b>кубаттуулук — бир секунддагы жумуш</b>. Жебени жашыл зонада карма. Өтө тез бассаң, сактагыч күйүп кетет! Боштук баскычы да иштейт.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pic = panel(stage, r.q, OK(`⟳ Педалды бас (+${r.A} Дж)`));
    const btn = stage.querySelector('[data-ok]');
    let hits = [], held = 0, turn = 0, last = performance.now();
    const power = (now) => { hits = hits.filter((x) => now - x < WIN * 1000); return (hits.length * r.A) / WIN; };
    onOk(stage, () => { hits.push(performance.now()); turn++; });
    const frame = () => {
      if (!btn.isConnected) return;
      const now = performance.now();
      const N = power(now);
      if (N > r.hi + r.A / WIN) { // чектен бир басууга ашса, дароо күйбөйт
        hits = [];
        held = 0;
        miss(`Сактагыч күйдү: ${num(N)} Вт! Жайыраак бас: секундда ${num(r.hi / r.A)} басуудан ашпасын.`);
      } else held = N >= r.lo && N <= r.hi ? held + (now - last) / 1000 : Math.max(0, held - (now - last) / 1000);
      last = now;
      pic.innerHTML = view(r, power(now), held, turn);
      if (held >= HOLD) win(r.why); else requestAnimationFrame(frame);
    };
    frame();
  },
};

const g = 10;
export const lab = {
  title: 'тепкичтеги кубаттуулугуң',
  goal: 'Тепкич менен басып же чуркап чык. Жумуш өзгөрөбү? Кубаттуулукчу? Муну кийин мектептин тепкичинде секундомер менен чындап өлчөп көр.',
  model: {
    h: 250, live: true, label: 'Тепкич менен чыгып бараткан окуучу',
    params: [
      { k: 'm', label: 'Масса', min: 30, max: 80, step: 5, value: 45, unit: 'кг' },
      { k: 'h', label: 'Бийиктик', min: 2, max: 6, value: 4, unit: 'м' },
      { k: 't', label: 'Убакыт t', min: 4, max: 30, value: 10, unit: 'с' },
    ],
    draw(p, time) {
      const k = Math.min(1, (time % (p.t * 0.5 + 1)) / (p.t * 0.5));
      const n = p.h * 2, H = 12, Wd = 320 / n;
      const i = Math.min(n - 1, Math.floor(k * n));
      const top = 220 - n * H;
      return path(`M20 220 ${row(n, () => `v${-H} h${Wd.toFixed(2)} `)}V220 Z`, '#dfe9f5') + person(24 + (i + 0.5) * Wd, 220 - (i + 1) * H, Y, (p.m * g * p.h) / p.t > 250 ? 8 : 3)
        + arrow(384, 218, 384, top) + arrow(384, top, 384, 218) + t(396, (top + 220) / 2 + 6, `${p.h} м`, 'currentColor', 18, 'start') + t(20, 30, `t = ${num(k * p.t)} с`, 'currentColor', 19, 'start') + t(20, 54, 'тасма 2 эсе тез', 'currentColor', 14, 'start');
    },
    out: (p) => { const A = p.m * g * p.h; return [['Жумуш A = m·g·h', `${num(A)} Дж`], ['Кубаттуулук N', `${num(A / p.t)} Вт`]]; },
    note: () => 'Убакытты өзгөртсөң, жумуш <b>өзгөрбөйт</b>, кубаттуулук гана өзгөрөт: N = A / t. Мында денени көтөрүүгө кеткен пайдалуу жумуш гана эсептелди.',
  },
  tasks: [
    { num: 'm = 50 кг, h = 6 м, t = 10 с. Кубаттуулук?', a: 300, u: 'Вт', h: 'A = 50 · 10 · 6, анан убакытка бөл.', e: '3000 : 10 = 300 Вт.' },
    { num: 'Ошол эле окуучу 10 эмес, 20 секундда чыкса, жумуш канча джоуль болот?', a: 3000, u: 'Дж', h: 'Жумуштун формуласында убакыт барбы?', e: 'A = m · g · h = 3000 Дж. Убакытка көз каранды эмес.' },
    { num: 'm = 40 кг, h = 5 м. Кубаттуулук 200 Вт болуш үчүн канча секунд керек?', a: 10, u: 'с', h: 't = A / N.', e: '2000 : 200 = 10 с.' },
  ],
};
