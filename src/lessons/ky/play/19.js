/* 19-сабак. Оюн: координаталар менен кенч издөө квести. Тажрыйба: бир кыймыл, ар башка эсептөө телосу. */
import { D, G, P, R, W, Y, arrow, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { tree } from './_move.js';

const XS = 9, YS = 6, U = 48;
const pt = (x, y) => [52 + x * U, 264 - y * U];
/* to — жообу [x, y]; from — чиймедеги белги [x, y, аты] */
const ROUNDS = [
  { to: [6, 2], q: 'Картанын биринчи бөлүгү <b>(6; 2)</b> чекитинде: x = 6, y = 2.', hint: 'Адегенде оңго 6 бөлүк, анан өйдө 2 бөлүк сана.', why: 'Биринчи сан — x (оңго), экинчиси — y (өйдө).' },
  { to: [7, 1], from: [2, 4, 'кайык'], q: 'Кайыктан x огу боюнча <b>+5</b>, y огу боюнча <b>−3</b> которул. Экинчи бөлүк ошол жерде.', hint: 'Кайыктын координаталары (2; 4). Жаңы x = 2 + 5, жаңы y = 4 − 3.', why: '(2 + 5; 4 − 3) = (7; 1).' },
  { to: [5, 4], from: [3, 1, 'дарак'], q: 'Эсептөө телосун алмаштыр: эми <b>дарак — нөл чекит</b>. Дарактан эсептегенде үчүнчү бөлүк <b>x = 2, y = 3</b>.', hint: 'Дарактан баштап сана: оңго 2, өйдө 3.', why: 'Даракка карата (2; 3), ал эми октун башына карата (5; 4). Чекит бир, координаталары эки башка.' },
  { to: [7, 2], from: [1, 5, 'дрон, t = 0'], q: 'Дрон ар бир секундда x огу боюнча <b>+2</b>, y огу боюнча <b>−1</b> бөлүк жылат. Төртүнчү бөлүк — анын <b>t = 3 с</b> кездеги орду.', hint: '3 секундда x канчага өзгөрөт? 2 · 3. Ал эми y: −1 · 3.', why: 'x = 1 + 2 · 3 = 7, y = 5 − 3 = 2. «Качан» деген суроого саат жооп берди.' },
  { to: [7, 3], from: [3, 3, 'куш'], q: 'Куш (3; 3) чекитине конду. Анын x огундагы которулушу <b>S = −4</b>, y өзгөргөн эмес. Куш <b>кайдан</b> учкан? Кенч ошол жерде!', hint: 'S = x − x₀, демек x₀ = x − S = 3 − (−4).', why: 'x₀ = 3 + 4 = 7. Кенч табылды!' },
];

export const game = {
  title: 'Кенч издөө',
  rule: 'Картанын төрт бөлүгүн, анан кенчтин өзүн тап. Торчодогу керектүү чекитти бас.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r, i) {
    const goal = pt(...r.to);
    stage.innerHTML = `<p class="q">${r.q}</p>` + scene(296, 'Кенчтин картасы: x 0дөн 8ге, y 0дөн 5ке чейин', [
      `<g stroke-opacity=".25" stroke-width="1.5">${row(XS, (x) => line(...pt(x, 0), ...pt(x, 5)))}${row(YS, (y) => line(...pt(0, y), ...pt(8, y)))}</g>`,
      arrow(52, 264, 472, 264, 'currentColor'), arrow(52, 264, 52, 5, 'currentColor'), t(466, 252, 'x'), t(34, 18, 'y'),
      row(XS, (x) => t(pt(x, 0)[0], 286, x, 'currentColor', 16)), row(YS, (y) => (y ? t(34, pt(0, y)[1] + 6, y, 'currentColor', 16) : '')),
      r.from ? circ(...pt(r.from[0], r.from[1]), 10, G) + t(pt(r.from[0], 0)[0] + 14, pt(0, r.from[1])[1] + 22, r.from[2], 'currentColor', 16, 'start') : '',
      '<g data-mark></g>',
      row(XS * YS, (k) => { const x = k % XS, y = YS - 1 - Math.floor(k / XS); const [cx, cy] = pt(x, y); return `<g class="hot" tabindex="0" role="button" aria-label="x ${x}, y ${y}" data-x="${x}" data-y="${y}"><circle cx="${cx}" cy="${cy}" r="22" fill="transparent" stroke="none"/><circle cx="${cx}" cy="${cy}" r="4" stroke="none" fill="currentColor"/></g>`; }),
    ], 'group');
    onPick(stage, '.hot', (b) => {
      const x = +b.dataset.x, y = +b.dataset.y;
      const mark = stage.querySelector('[data-mark]');
      if (x === r.to[0] && y === r.to[1]) {
        const [gx, gy] = goal;
        mark.innerHTML = (r.from ? arrow(...pt(r.from[0], r.from[1]), gx, gy) : '') + (i === ROUNDS.length - 1 ? box(gx - 18, gy - 16, 36, 30, Y) + `<path d="M${gx - 18} ${gy - 3} h36 M${gx} ${gy - 7} v8" stroke="${D}"/>` : path(`M${gx - 11} ${gy - 11} l22 22 m0 -22 l-22 22`, 'none', R));
        return win(r.why);
      }
      mark.innerHTML = circ(...pt(x, y), 12, P);
      return miss(x === r.to[1] && y === r.to[0] ? `Сен (${x}; ${y}) чекитин бастың: x менен y алмашып калды. ${r.hint}` : `Бул (${x}; ${y}) чекити. ${r.hint}`);
    });
  },
};

const HOME = [[0, 'үй'], [40, 'дарак'], [80, 'аялдама']];
const wx = (m) => 90 + m * 2.4; // үйдөн эсептелген метр → px

export const lab = {
  title: 'бир кыймыл, үч эсептөө телосу',
  goal: 'Машинанын кыймылын үйдөн, дарактан же аялдамадан эсепте. Координата өзгөрөбү? Которулушчу?',
  model: {
    h: 220, label: 'Түз жолдогу машина жана координата огу',
    params: [
      { k: 'o', label: 'Эсептөө телосу', options: HOME, value: 0 },
      { k: 's', label: 'Машина үйдөн', min: 20, max: 100, step: 10, value: 50, unit: 'м' },
      { k: 'v', label: 'Ылдамдык', min: -5, max: 5, value: 3, unit: 'м/с' },
      { k: 't', label: 'Саат', min: 0, max: 10, value: 5, unit: 'с' },
    ],
    draw(p) {
      const end = p.s + p.v * p.t;
      const auto = (m, fill, o) => `<g opacity="${o}">${box(wx(m) - 22, 122, 44, 20, fill)}${circ(wx(m) - 12, 144, 6, W)}${circ(wx(m) + 12, 144, 6, W)}</g>`;
      const a = (p.t * Math.PI) / 5;
      return path(`M${wx(0) - 18} 152 v-34 l18 -18 l18 18 v34 Z`, P) + tree(wx(40), 152) + line(wx(80), 152, wx(80), 92) + box(wx(80) - 18, 78, 36, 22, Y) + t(wx(80), 95, 'А', D, 16)
        + auto(p.s, G, 0.35) + auto(end, Y, 1) + (end !== p.s ? arrow(wx(p.s), 64, wx(end), 64) + t(wx((p.s + end) / 2), 54, `S = ${num(end - p.s)} м`, R, 17) : '')
        + arrow(6, 152, 474, 152, 'currentColor') + row(10, (i) => { const m = -20 + i * 20; return line(wx(m), 146, wx(m), 158) + t(wx(m), 178, num(m - p.o), m === p.o ? R : 'currentColor', 15); })
        + circ(wx(p.o), 152, 7, R) + t(wx(p.o), 204, 'нөл чекит', R, 16) + t(462, 204, 'x, м', 'currentColor', 16)
        + circ(444, 30, 22, W) + `<path d="M444 30 l${(16 * Math.sin(a)).toFixed(1)} ${(-16 * Math.cos(a)).toFixed(1)}" stroke="${D}"/>` + t(414, 36, `${p.t} с`, 'currentColor', 16, 'end');
    },
    out: (p) => [['Баштапкы x₀', `${num(p.s - p.o)} м`], ['Акыркы x', `${num(p.s - p.o + p.v * p.t)} м`], ['S = x − x₀', `${num(p.v * p.t)} м`]],
    note: (p) => `x = x₀ + v · t = ${num(p.s - p.o)} + (${num(p.v)}) · ${p.t} = ${num(p.s - p.o + p.v * p.t)} м. Эсептөө телосун алмаштырсаң, x₀ менен x өзгөрөт, ал эми S өзгөрбөйт.`,
  },
  tasks: [
    { num: 'Машина үйдөн 100 м алыс турат, ылдамдыгы −5 м/с. 10 секунддан кийин анын даракка карата координатасы канча?', a: 10, u: 'м', h: 'Эсептөө телосу — дарак. Слайдерлерди коюп, «Акыркы x» көрсөтүүсүн оку.', e: 'x₀ = 60 м; 60 − 5 · 10 = 10 м.' },
    { num: 'Ошол эле кыймылда которулуш канча? (белгиси менен жаз)', a: -50, u: 'м', h: 'S = x − x₀. Эсептөө телосун алмаштырып да көр.', e: '10 − 60 = −50 м. Үйдөн эсептесең да ошол эле сан.' },
  ],
};
