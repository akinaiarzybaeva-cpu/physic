/* 36-сабак. Оюн: жүктөрдү кабаттарга бөлүштүрүп, так берилген жумушту аткаруу. Тажрыйба: жантайма тактай — күч азайса, жол узарат. */
import { B, C, P, R, Y, arrow, box, line, path, t } from '../../art.js';
import { block, mountBoard, num } from '../../../core/board.js';
import { art } from './_move.js';
import { onOk, panel } from './_kit.js';

/* kg — жүктөр, need — керектүү жумуш (Дж). Кабаттын бийиктиги 3 м, g = 10 Н/кг. */
const ROUNDS = [
  { q: 'Эки кутуну көтөр. Жалпы жумуш так <b>1200 Дж</b> болсун.', kg: [10, 30], need: 1200 },
  { q: 'Жумуш так <b>1800 Дж</b> болсун. Бардык кутулар көтөрүлсүн.', kg: [10, 20, 20], need: 1800 },
  { q: 'Батареянын энергиясы <b>3000 Дж</b> жумушка гана жетет. Баарын көтөр, энергия калбасын.', kg: [10, 20, 30], need: 3000 },
  { q: 'Кыйын заказ: так <b>4200 Дж</b>.', kg: [10, 20, 50], need: 4200 },
];
const work = (at, kg) => [...at].reduce((s, [id, z]) => s + kg[+id] * 10 * 3 * +z, 0);

export const game = {
  title: 'Крандын энергиясы',
  rule: 'Кутуларды кабаттарга сүйрөп кой же бас (басканда улам кийинки кабатка өтөт). Ар бир кабаттын бийиктиги <b>3 м</b>, g = 10 Н/кг. A = m · g · h.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pic = panel(stage, r.q);
    const Yf = (z) => 254 - z * 62;
    const b = mountBoard(pic, {
      h: 300, label: 'Үч кабаттуу үй жана кутулар',
      tokens: r.kg.map((m, i) => ({ id: String(i), name: `${m} кг куту`, svg: block(38 + m * 0.5, 34, [Y, B, P][i], `${m} кг`) })),
      home: (k, i) => [46 + i * 70, 276],
      zones: [1, 2, 3].map((z) => ({ id: String(z), x: 226, y: Yf(z) - 58, w: 254, h: 58 })),
      place: (z, i) => [268 + i * 74, Yf(+z) - 19],
      draw: () => art(line(8, 296, 472, 296), path('M226 296 V40 L350 10 L472 40 V296'), [1, 2, 3].map((z) => line(226, Yf(z), 472, Yf(z)) + t(218, Yf(z) + 5, `${z * 3} м`, 'currentColor', 16, 'end')), box(34, 60, 12, 196, C, 2), path('M40 60 H166 V110 M40 88 L76 60'), t(110, 200, 'кутулар', 'currentColor', 15), arrow(110, 208, 110, 244)),
    });
    onOk(stage, () => {
      if (b.at.size < r.kg.length) return miss('Бардык кутуларды кабаттарга чыгар.');
      const A = work(b.at, r.kg);
      const parts = [...b.at].map(([id, z]) => `${r.kg[+id]} кг · 10 · ${z * 3} м = ${r.kg[+id] * 30 * z}`).join('; ');
      if (A !== r.need) return miss(`Азыр ${num(A)} Дж болду (${parts}). ${A > r.need ? 'Оор кутуну төмөнүрөөк кой.' : 'Дагы көтөрүү керек.'}`);
      pic.inert = true;
      return win(`${parts}. Бардыгы ${num(A)} Дж. Жумуш массага да, бийиктикке да түз пропорциялуу.`);
    });
  },
};

const g = 10;
export const lab = {
  title: 'жантайма тактай',
  goal: 'Оор кутуну бийиктикке түз көтөрсөң да, жантайма тактай менен сүйрөсөң да болот. Тактайды узарт: күч менен жумуш кандай өзгөрөт?',
  model: {
    h: 250, live: true, label: 'Кутуну жантайма тактай менен көтөрүү',
    params: [
      { k: 'm', label: 'Масса', min: 10, max: 60, step: 10, value: 30, unit: 'кг' },
      { k: 'h', label: 'Бийиктик', min: 1, max: 3, value: 2, unit: 'м' },
      { k: 'L', label: 'Тактай L', min: 4, max: 10, value: 5, unit: 'м' },
    ],
    draw(p, time) {
      const K = 38, x0 = 50, y0 = 210;
      const dx = Math.sqrt(p.L ** 2 - p.h ** 2) * K, dy = p.h * K;
      const k = (time * 0.35) % 1.25, q = Math.min(1, k);
      const a = -Math.atan2(dy, dx);
      const F = (p.m * g * p.h) / p.L;
      const x = x0 + dx * q, y = y0 - dy * q;
      return line(10, y0, 470, y0) + path(`M${x0} ${y0} L${x0 + dx} ${y0 - dy} V${y0}`, '#d9a441') + t(x0 + dx + 8 > 440 ? 440 : x0 + dx + 10, y0 - dy / 2, `${p.h} м`, 'currentColor', 17, 'start') + t(x0 + dx / 2 - 14, y0 - dy / 2 - 56, `${p.L} м`, 'currentColor', 17, 'end')
        + `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(1)})">${box(-40, -34, 40, 34, Y)}${arrow(0, -17, 12 + F * 0.16, -17)}</g>` + t(20, 28, `F = ${num(F, 0)} Н`, R, 19, 'start') + t(20, 54, `түз көтөрсө: ${p.m * g} Н`, 'currentColor', 16, 'start');
    },
    out: (p) => { const F = (p.m * g * p.h) / p.L; return [['Тартуу күчү F', `${num(F)} Н`], ['F · L', `${num(F * p.L)} Дж`], ['m · g · h', `${num(p.m * g * p.h)} Дж`]]; },
    note: () => 'Күчтөн канча эсе утсаң, жолдон ошончо эсе утуласың: <b>жумуш өзгөрбөйт</b>. Бул моделде сүрүлүү жок.',
  },
  tasks: [
    { num: 'm = 60 кг, h = 2 м, L = 8 м. Тартуу күчү канча ньютон?', a: 150, u: 'Н', h: 'F = m · g · h / L.', e: '60 · 10 · 2 : 8 = 150 Н.' },
    { num: 'Ошол эле кутуну түз көтөргөндө жумуш канча джоуль?', a: 1200, u: 'Дж', h: 'A = m · g · h. F · L менен салыштыр.', e: '60 · 10 · 2 = 1200 Дж. Тактай менен да 150 · 8 = 1200 Дж.' },
    { num: 'm = 30 кг, h = 1 м. Күч 30 Н болуш үчүн тактай канча метр болушу керек?', a: 10, u: 'м', h: 'L = m · g · h / F.', e: '30 · 10 · 1 : 30 = 10 м.' },
  ],
};
