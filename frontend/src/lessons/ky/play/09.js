/* 9-сабак. Оюн: акылдуу карга (нерселерди сууга салып, деңгээлди көтөрүү). Тажрыйба: мензурка менен көлөмдү аныктоо. */
import { B, D, G, P, R, W, Y, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

/** Мензурка: x — сол чети, level — мл, max — шкаланын чеги. */
const yOf = (v, max) => 258 - (v / max) * 220;
function cylinder(x, level, max, step, big) {
  let s = `<rect x="${x + 2}" y="${yOf(level, max)}" width="96" height="${258 - yOf(level, max)}" stroke="none" style="fill:${B}" fill-opacity=".75"/>` + path(`M${x} 24 V260 H${x + 100} V24`);
  for (let v = 0; v <= max; v += step) s += line(x, yOf(v, max), x + (v % big ? 10 : 20), yOf(v, max)) + (v % big ? '' : t(x - 8, yOf(v, max) + 5, v, 'currentColor', 15, 'end'));
  return s;
}

/* v — суунун баштапкы көлөмү, to — керектүү деңгээл (мл). items: [жазуусу, чыныгы көлөмү см³] */
const ROUNDS = [
  { v: 100, to: 150, items: [['таш, 20 см³', 20], ['таш, 30 см³', 30], ['таш, 40 см³', 40]], hint: 'Деңгээл 50 млге көтөрүлүшү керек. 1 мл = 1 см³.', why: '20 + 30 = 50 см³ таш 50 мл сууну сүрүп чыгарды.' },
  { v: 60, to: 95, items: [['куб, кыры 3 см', 27], ['куб, кыры 2 см', 8], ['брусок 5 × 2 × 1 см', 10], ['куб, кыры 1 см', 1]], hint: 'Туура формадагы нерсенин көлөмүн эсепте: V = a · b · c. Керектүүсү — 35 см³.', why: '3 · 3 · 3 = 27 жана 2 · 2 · 2 = 8, чогуу 35 см³.' },
  { v: 100, to: 165, items: [['таш, 0,02 л', 20], ['ачкыч, 10 см³', 10], ['гайка, 45 мл', 45], ['шар, 60 см³', 60]], hint: 'Бардыгын миллилитрге котор: 0,02 л = 20 мл. Керектүүсү — 65 мл.', why: '20 + 45 = 65 мл.' },
  { v: 80, to: 116, items: [['3 шарик, ар бири 12 см³', 36], ['4 шарик, ар бири 8 см³', 32], ['куб, кыры 3 см', 27], ['тыгын, 18 см³, жарымы гана чөгөт', 9]], hint: 'Сууну нерсенин чөккөн бөлүгү гана сүрүп чыгарат. Керектүүсү — 36 см³.', why: 'Сүрүлүп чыккан суунун көлөмү так 36 мл болду. Мисалы, 3 · 12 = 36 же 27 + 18 : 2 = 36.' },
];
const crow = (x, y, happy) => `<g transform="translate(${x} ${y})">${path('M0 0 q-14 -34 18 -46 q26 -8 34 14 l34 26 q-46 26 -86 6 Z', D)}${circ(26, -32, 5, W)}${path(happy ? 'M4 -38 l-36 18 l34 -4 Z' : 'M4 -38 l-34 4 l32 8 Z', '#ff9d3c')}${line(30, 8, 30, 24)}${line(44, 8, 44, 24)}</g>`;

export const game = {
  title: 'Акылдуу карга',
  rule: 'Карга суусады, бирок тумшугу сууга жетпейт. Суу <b>кызыл белгиге так</b> жеткидей кылып, нерселерди танда. Анан мензуркага сал.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const max = 200;
    const pic = (sum, done) => scene(276, `Мензуркада ${r.v + sum} миллилитр, керектүү белги ${r.to} миллилитр`, [
      cylinder(90, r.v + sum, max, 10, 50), `<path d="M84 ${yOf(r.to, max)} H206" stroke-width="3.5" stroke-dasharray="8 5" style="stroke:${R}"/>`, t(212, yOf(r.to, max) + 6, `${r.to} мл`, R, 18, 'start'),
      sum ? row(3, (i) => circ(112 + i * 28, 244, 12, [G, Y, P][i])) : '', crow(330, done ? 150 : 180, done), line(310, done ? 174 : 204, 440, done ? 174 : 204), done ? t(370, 70, 'Рахмат!', R, 24) : '']);
    stage.innerHTML = `<p class="q">Азыр ${r.v} мл суу бар. Деңгээл ${r.to} мл болсун.</p><div data-pic>${pic(0)}</div><div class="opts" style="margin-top:12px">${r.items.map(([name], i) => `<button class="opt" data-i="${i}" aria-pressed="false">${name}</button>`).join('')}</div><button class="btn y" data-ok style="margin-top:14px">Мензуркага салуу</button>`;
    onPick(stage, '.opt', (b) => b.setAttribute('aria-pressed', b.classList.toggle('pick')));
    stage.querySelector('[data-ok]').onclick = () => {
      const sum = [...stage.querySelectorAll('.pick')].reduce((s, b) => s + r.items[b.dataset.i][1], 0);
      if (!sum) return miss('Адегенде жок дегенде бир нерсени танда.');
      const ok = r.v + sum === r.to;
      stage.querySelector('[data-pic]').innerHTML = pic(sum, ok);
      return ok ? win(r.why) : miss(`Деңгээл ${r.v + sum} мл болду — ${r.v + sum > r.to ? 'ашып кетти' : 'жетпей калды'}. ${r.hint}`);
    };
  },
};

const ITEMS = [['таш', 32, 'M-26 12 L-20 -14 L4 -24 L26 -8 L20 16 L-8 22 Z', G], ['гайка', 18, 'M-20 0 L-10 -17 H10 L20 0 L10 17 H-10 Z', Y], ['фигура', 46, 'M-22 26 V2 L-8 -6 V-26 H10 V-6 L24 4 V26 Z', P]];
const level = (p) => p.v + ITEMS[p.k][1] * (p.d / 100);

export const lab = {
  title: 'таштын көлөмүн табабыз',
  goal: 'Лабораториялык иш: суу куй, V₁ди жаз, нерсени акырын чөктүр, V₂ни жаз. Жарым-жартылай чөксө эмне болоорун да текшер.',
  model: {
    h: 280, label: 'Мензуркага жип менен түшүрүлгөн нерсе',
    params: [
      { k: 'k', label: 'Нерсе', options: ITEMS.map(([n], i) => [i, n]), value: 0 },
      { k: 'v', label: 'Суу V₁', min: 60, max: 120, step: 5, value: 80, unit: 'мл' },
      { k: 'd', label: 'Чөгүшү', min: 0, max: 100, step: 5, value: 0, unit: '%' },
    ],
    draw(p) {
      const [, , shape, fill] = ITEMS[p.k];
      const y0 = yOf(level(p), 200);
      const y = y0 - 28 + (p.d / 100) * 56 + (p.d === 100 ? 12 : 0);
      return cylinder(150, level(p), 200, 10, 50) + line(200, 0, 200, y - 22, '5 4') + `<path d="${shape}" transform="translate(200 ${y})" style="fill:${fill}"/>`
        + `<path d="M144 ${yOf(p.v, 200)} H256" stroke-dasharray="4 5" stroke-opacity=".6"/>` + t(264, yOf(p.v, 200) + 18, `V₁ = ${num(p.v)} мл`, 'currentColor', 17, 'start') + (p.d ? t(264, y0 - 4, `${num(level(p))} мл`, R, 19, 'start') : '');
    },
    out: (p) => [['Башында V₁', `${num(p.v)} мл`], [p.d === 100 ? 'Азыр V₂' : 'Азыркы деңгээл', `${num(level(p))} мл`]],
    note: (p) => (p.d === 100 ? 'Нерсе толук чөктү. Анын көлөмү: V = V₂ − V₁. Эсептеп көр.' : p.d ? 'Нерсе толук чөгө элек: айырма анын чөккөн бөлүгүнүн гана көлөмүн берет.' : 'Нерсе сууга тие элек. «Чөгүшү» слайдерин жылдыр.'),
  },
  tasks: [
    { num: 'Таштын көлөмү канча?', a: 32, u: 'см³', h: 'Ташты 100 % чөктүр, анан V₂ден V₁ди кемит.', e: 'Мисалы, 112 − 80 = 32 мл = 32 см³.' },
    { num: 'Фигуранын көлөмү канча?', a: 46, u: 'см³', h: 'Фигураны танда жана толук чөктүр.', e: 'Мисалы, 126 − 80 = 46 мл = 46 см³.' },
  ],
};
