/* 39-сабак. Оюн: дрондун бийиктигин жана ылдамдыгын башкарып, эки энергияны керектүү мааниге жеткирүү. Тажрыйба: араба кутуну түртөт. */
import { B, G, P, R, W, Y, arrow, box, ell, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { cart } from './_move.js';
import { OK, bars, onOk, panel } from './_kit.js';

const g = 10;
/* m — дрондун массасы, need — [Eп, Eк], from — [h, v] */
const ROUNDS = [
  { q: 'Дрондун массасы <b>2 кг</b>. Ал бир орунда <b>илинип турсун</b>: E<sub>п</sub> = 60 Дж, E<sub>к</sub> = 0.', m: 2, need: [60, 0], from: [1, 2], why: 'v = 0 болсо, кинетикалык энергия жок. h = 60 : (2 · 10) = 3 м.' },
  { q: 'Массасы <b>2 кг</b>. E<sub>п</sub> = 40 Дж, E<sub>к</sub> = 16 Дж болсун.', m: 2, need: [40, 16], from: [0, 0], why: 'h = 40 : 20 = 2 м; v² = 2 · 16 : 2 = 16, v = 4 м/с.' },
  { q: 'Дрон <b>жердин бетинде жылсын</b>: E<sub>п</sub> = 0, E<sub>к</sub> = 25 Дж. Массасы <b>2 кг</b>.', m: 2, need: [0, 25], from: [4, 1], why: 'h = 0 — потенциалдык энергия нөл. v² = 25, v = 5 м/с.' },
  { q: 'Жүк илинди, масса <b>4 кг</b>. Эки энергиясы <b>барабар</b>, ар бири 200 Дж болсун.', m: 4, need: [200, 200], from: [2, 4], why: 'h = 200 : 40 = 5 м; v² = 2 · 200 : 4 = 100, v = 10 м/с.' },
  { q: 'Массасы <b>4 кг</b>, жалпы энергиясы 192 Дж. Анын <b>120 Джу потенциалдык</b> болсун.', m: 4, need: [120, 72], from: [6, 2], why: 'h = 120 : 40 = 3 м. Eк = 192 − 120 = 72 Дж, v² = 2 · 72 : 4 = 36, v = 6 м/с.' },
];
const draw = (m, h, v) => {
  const y = 196 - h * 22, x = 150;
  const E = [m * g * h, (m * v * v) / 2];
  return scene(246, `Бийиктик ${h} метр, ылдамдык ${v} м/с`, [box(0, 214, 316, 32, G, 0), row(8, (i) => line(28, 214 - i * 22, 36, 214 - i * 22) + t(22, 219 - i * 22, i, 'currentColor', 14, 'end')), line(36, 214, 36, 54), t(30, 42, 'h, м', 'currentColor', 15),
    ell(x - 34, y - 6, 22, 5, W), ell(x + 34, y - 6, 22, 5, W), path(`M${x - 34} ${y - 4} v8 h68 v-8`), box(x - 18, y - 2, 36, 18, m === 2 ? Y : P, 6), v ? arrow(x + 62, y + 4, x + 70 + v * 8, y + 4) + t(x + 76 + v * 4, y - 10, `${v} м/с`, R, 16) : '',
    bars(344, 206, 150, [['Eп', E[0], B], ['Eк', E[1], P]], m === 2 ? 140 : 280, 46, 26), t(367, 46, num(E[0]), 'currentColor', 17), t(439, 46, num(E[1]), 'currentColor', 17), t(403, 22, 'энергия, Дж', 'currentColor', 15)]);
};

export const game = {
  title: 'Дрондун энергиясы',
  rule: 'Бийиктикти жана ылдамдыкты баскычтар менен өзгөрт. Эки мамыча тең керектүү энергияны көрсөткөндө «Текшерүүнү» бас. g = 10 Н/кг.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    let [h, v] = r.from;
    const btn = (k, s, name) => `<button class="chip" data-c="${k}" aria-label="${name}">${s}</button>`;
    const pic = panel(stage, r.q, `<div class="chips nums" style="margin-top:14px">${btn('h1', 'h ↑', 'Бийиктикти көбөйтүү')}${btn('h-1', 'h ↓', 'Бийиктикти азайтуу')}${btn('v1', 'v +', 'Ылдамдыкты көбөйтүү')}${btn('v-1', 'v −', 'Ылдамдыкты азайтуу')}</div>${OK()}`);
    const paint = () => { pic.innerHTML = draw(r.m, h, v); };
    onPick(stage, '[data-c]', (b) => {
      const d = +b.dataset.c.slice(1);
      if (b.dataset.c[0] === 'h') h = Math.max(0, Math.min(7, h + d)); else v = Math.max(0, Math.min(11, v + d));
      paint();
    });
    onOk(stage, () => {
      const [p, k] = [r.m * g * h, (r.m * v * v) / 2];
      if (p !== r.need[0]) return miss(`Потенциалдык энергия ${num(p)} Дж, ${r.need[0]} Дж керек. Ал бийиктикке көз каранды: h = E / (m · g).`);
      if (k !== r.need[1]) return miss(`Кинетикалык энергия ${num(k)} Дж, ${r.need[1]} Дж керек. Ылдамдык квадратка көтөрүлөт: v² = 2E / m.`);
      return win(r.why);
    });
    paint();
  },
};

const F = 25; // кутунун сүрүлүү күчү, Н
export const lab = {
  title: 'урунган араба',
  goal: 'Араба кутуга тийип, аны сүрүлүүгө каршы түртөт. Куту канча алыс жылса, арабанын кинетикалык энергиясы ошончо чоң болгон. Ылдамдыкты 2 эсе көбөйтүп көр!',
  model: {
    h: 210, live: true, label: 'Араба кутуну түртүп жылдырат',
    params: [
      { k: 'm', label: 'Масса', min: 1, max: 4, value: 2, unit: 'кг' },
      { k: 'v', label: 'Ылдамдык', min: 1, max: 8, value: 5, unit: 'м/с' },
    ],
    mem: () => ({ from: null }),
    onParam: (m) => { m.from = null; },
    actions: [{ label: (m) => (m.from === null ? '▶ Коё берүү' : '↺ Кайра'), run: (p, m, time) => { m.from = m.from === null ? time : null; } }],
    draw(p, time, m) {
      const s = (p.m * p.v ** 2) / 2 / F;
      const X0 = 120, K = 52;
      const k = m.from === null ? 0 : time - m.from;
      const t1 = 1.6 / p.v; // кутуга жеткенге чейин
      const T = (2 * s) / p.v; // кутуну түрткөн убакыт (бир калыпта жайлоо)
      const q = Math.max(0, Math.min(T, k - t1));
      const d = p.v * q - ((p.v / T) * q * q) / 2;
      const x = X0 - 70 + Math.min(1, k / t1) * 70 + d * K;
      const b = X0 + 36;
      return line(8, 150, 472, 150) + row(6, (i) => line(b + i * K, 150, b + i * K, 158) + t(b + i * K, 178, i, 'currentColor', 15)) + t(452, 200, 'м', 'currentColor', 15) + cart(x, 150, 64, Y, `${p.m} кг`) + box(b + d * K, 100, 40, 48, '#d9a441', 3)
        + (m.from === null ? arrow(x - 10, 78, x + 4 + p.v * 8, 78) + t(x - 14, 60, `${p.v} м/с`, R, 17, 'start') : '') + (d ? path(`M${b} 146 h${(d * K).toFixed(1)}`, 'none', R) : '');
    },
    out: (p) => { const E = (p.m * p.v ** 2) / 2; return [['Eк = m · v² / 2', `${num(E)} Дж`], ['Куту жылат', `${num(E / F, 2)} м`], ['Сүрүлүү күчү', `${F} Н`]]; },
    note: () => 'Арабанын энергиясы сүрүлүүгө каршы жумушка кетет: m · v² / 2 = F · s. Ылдамдык 2 эсе өссө, куту <b>4 эсе</b> алыс жылат. (Модель: кутунун өз массасы эске алынбайт.)',
  },
  tasks: [
    { num: 'm = 2 кг, v = 2 м/с болгондо куту 0,16 м жылат. v = 6 м/с болсо, канча метр жылат?', a: 1.44, u: 'м', h: 'Ылдамдык 3 эсе өстү. Моделде текшер.', e: '3 · 3 = 9 эсе: 0,16 · 9 = 1,44 м.' },
    { num: 'm = 4 кг, v = 5 м/с. Кинетикалык энергия?', a: 50, u: 'Дж', h: 'E = m · v² / 2.', e: '4 · 25 : 2 = 50 Дж.' },
  ],
};
