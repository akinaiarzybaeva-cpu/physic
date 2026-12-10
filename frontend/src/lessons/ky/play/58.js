/* 58-сабак. Оюн: телескопту чогултуп, керектүү чоңойтууну алып, айкындыкка келтирүү. Тажрыйба: объективдин диаметри, фокус аралыктары жана көрүнүш. */
import { B, C, R, W, box, circ, ell, line, path, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { NIGHT, star } from './_sky.js';
import { OK, onOk, panel, sliders } from './_kit.js';

const OBJ = [[500, 60], [1000, 80], [1000, 200]]; // F, мм; диаметри, мм
const EYE = [10, 20, 40]; // f, мм
/* m — керектүү чоңойтуу, big — эң чоң диаметр керекпи */
const ROUNDS = [
  { q: 'Айды толугу менен көрөлү: чоңойтуу <b>25</b> эсе.', m: 25, see: 'moon', why: '500 : 20 = 25 же 1000 : 40 = 25.' },
  { q: 'Сатурндун шакеги үчүн чоңойтуу <b>100</b> эсе керек.', m: 100, see: 'saturn', why: 'Узун фокустуу объектив жана кыска фокустуу окуляр: 1000 : 10 = 100.' },
  { q: 'Алсыз галактика: чоңойтуу <b>25</b> эсе, бирок жарыкты <b>эң көп</b> чогултуу керек.', m: 25, big: true, see: 'galaxy', why: 'Алсыз нерсе үчүн чоңойтуу эмес, объективдин диаметри маанилүү: 200 мм.' },
];
const SEE = {
  moon: (s) => circ(0, 0, 2.2 * s, '#f1ead0') + circ(-0.7 * s, -0.5 * s, 0.5 * s, '#d3c9a4') + circ(0.7 * s, 0.6 * s, 0.35 * s, '#d3c9a4') + circ(0.3 * s, -1 * s, 0.26 * s, '#d3c9a4'),
  saturn: (s) => `<g transform="rotate(-18)">${circ(0, 0, 0.24 * s, '#e9c98a')}${ell(0, 0, 0.55 * s, 0.14 * s)}</g>`,
  galaxy: (s) => `<g transform="rotate(25)" stroke="none">${ell(0, 0, 2.6 * s, 0.9 * s, '#5c6fa8')}${ell(0, 0, 1.5 * s, 0.5 * s, '#93a4d8')}${ell(0, 0, 0.45 * s, 0.25 * s, '#fff')}</g>`,
};
/** Окулярдагы көрүнүш: s — масштабы, blur — бүдөмүктүк (px), light — жарыктыгы 0…1 */
const view = (id, x, y, r, what, s, blur, light = 1) => `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>${circ(x, y, r, '#0d1530')}<g clip-path="url(#${id})"><g transform="translate(${x} ${y})" style="color:#cdb98a;filter:blur(${blur.toFixed(1)}px);opacity:${light}">${star(-r * 0.7, -r * 0.4, 2)}${star(r * 0.6, r * 0.6, 2)}${star(r * 0.5, -r * 0.75, 1.6)}${SEE[what](s)}</g></g><circle cx="${x}" cy="${y}" r="${r}" fill="none"/>`;

const TUBE = [{ k: 'L', label: 'Узундугу', min: 500, max: 1050, step: 10, value: 760, unit: 'мм' }];
export const game = {
  title: 'Телескоп чогултуучу',
  rule: 'Чоңойтуу = F : f, мында F — объективдин, f — окулярдын фокус аралыгы. Эки линзаны танда, анан түтүктүн узундугун өзгөртүп, сүрөттү <b>айкын</b> кыл.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pick = { o: null, e: null };
    let len = 760;
    const chips = (k, name, list) => `<p style="margin:14px 0 6px">${name}:</p><div class="chips">${list.map((x, i) => `<button class="chip" data-${k}="${i}" aria-pressed="false">${x}</button>`).join('')}</div>`;
    const pic = panel(stage, r.q, chips('o', 'Объектив', OBJ.map(([F, d]) => `F = ${F} мм, ⌀ ${d} мм`)) + chips('e', 'Окуляр', EYE.map((f) => `f = ${f} мм`)) + sliders.html(58, TUBE) + OK());
    const paint = () => {
      const { o, e } = pick;
      const w = 60 + (len - 500) * 0.27;
      const ready = o !== null && e !== null;
      const off = ready ? Math.abs(len - OBJ[o][0] - EYE[e]) : 0;
      const h = o === null ? 34 : 22 + OBJ[o][1] * 0.16;
      pic.innerHTML = scene(230, 'Телескоп жана окулярдагы көрүнүш', [line(22 + w / 2, 100 + h, 22 + w / 2 - 30, 206), line(22 + w / 2, 100 + h, 22 + w / 2 + 30, 206), box(22, 100 - h, w, 2 * h, B, 4), box(22 + w, 84, 34, 32, C, 3), o === null ? t(16, 40, 'объектив?', R, 16, 'start') : ell(22, 100, 8, h + 4, W), e === null ? t(22 + w + 6, 138, 'окуляр?', R, 16, 'start') : ell(22 + w + 34, 100, 5, 12 + EYE[e] * 0.2, W), ready ? view('g58v', 376, 112, 94, r.see, (OBJ[o][0] / EYE[e]) * 0.9, Math.min(14, off * 0.12), r.see === 'galaxy' ? [0.2, 0.35, 1][o] : 1) : circ(376, 112, 94, NIGHT) + t(376, 118, 'линзаларды танда', W, 16)]);
    };
    ['o', 'e'].forEach((k) => onPick(stage, `[data-${k}]`, (b) => { pick[k] = +b.dataset[k]; stage.querySelectorAll(`[data-${k}]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); paint(); }));
    sliders.wire(stage, 58, TUBE, (v) => { len = v.L; paint(); });
    onOk(stage, () => {
      const { o, e } = pick;
      if (o === null || e === null) return miss('Объективди да, окулярды да танда.');
      const m = OBJ[o][0] / EYE[e];
      if (m !== r.m) return miss(`Чоңойтуу ${OBJ[o][0]} : ${EYE[e]} = ${num(m, 1)} эсе болду, ${r.m} керек.`);
      if (r.big && o !== 2) return miss('Чоңойтуу туура, бирок сүрөт өтө күңүрт. Жарыкты көбүрөөк чогулткан объективди танда.');
      if (Math.abs(len - OBJ[o][0] - EYE[e]) > 15) return miss('Сүрөт бүдөмүк. Түтүктүн узундугу болжол менен F + f болгондо айкын болот.');
      return win(`${r.why} Узундугу: F + f = ${OBJ[o][0]} + ${EYE[e]} = ${OBJ[o][0] + EYE[e]} мм.`);
    });
  },
};

const PUPIL = 7; // караңгыда көздүн карегинин диаметри, мм
export const lab = {
  title: 'чоңойтуубу же жарыкпы?',
  goal: 'Объективдин диаметрин жана фокус аралыктарды өзгөрт. Кайсынысы сүрөттү чоңойтот, кайсынысы жарыгыраак кылат? Өтө чоң чоңойтуу пайдалуубу?',
  model: {
    h: 230, label: 'Телескоптогу Сатурн',
    params: [
      { k: 'D', label: 'Диаметр', min: 35, max: 210, step: 35, value: 70, unit: 'мм' },
      { k: 'F', label: 'Объектив F', min: 400, max: 1200, step: 100, value: 1000, unit: 'мм' },
      { k: 'f', label: 'Окуляр f', options: [[4, '4 мм'], [10, '10 мм'], [20, '20 мм'], [40, '40 мм']], value: 20 },
    ],
    draw(p) {
      const m = p.F / p.f, top = 2 * p.D;
      const light = Math.min(1, 0.25 + (p.D / 70) ** 1.2 * Math.min(1, 60 / m) * 0.75);
      return view('l58v', 360, 115, 104, 'saturn', m * 0.9, m > top ? Math.min(8, 1 + (m / top - 1) * 5) : 0, light.toFixed(2)) + box(20, 115 - p.D * 0.25, p.F * 0.16, p.D * 0.5, B, 4) + ell(20, 115, 6, p.D * 0.25 + 5, W) + box(20 + p.F * 0.16, 104, 18, 22, C, 2) + path(`M20 192 H${20 + p.F * 0.16} M20 186 v12 M${20 + p.F * 0.16} 186 v12`) + t(20 + p.F * 0.08, 216, `F = ${p.F} мм`, 'currentColor', 15);
    },
    out: (p) => [['Чоңойтуу F : f', `${num(p.F / p.f, 1)} эсе`], ['Жарык көзгө караганда', `${num((p.D / PUPIL) ** 2)} эсе көп`], ['Пайдалуу чеги', `≈ ${2 * p.D} эсе`]],
    note: (p) => (p.F / p.f > 2 * p.D ? '<b>Бекер чоңойтуу:</b> сүрөт чоң, бирок күңүрт жана бүдөмүк. Жаңы майда бөлүктөр көрүнбөйт.' : 'Чогулган жарык линзанын аянтына жараша: диаметр 2 эсе чоңойсо, жарык 4 эсе көп. Чоңойтуу — болгону F : f.') + ' <b>Телескоп менен Күндү эч качан караба!</b>',
  },
  tasks: [
    { num: 'F = 1000 мм, f = 20 мм. Чоңойтуу канча?', a: 50, u: 'эсе', h: 'F : f.', e: '1000 : 20 = 50.' },
    { num: 'Диаметри 140 мм телескоп көзгө караганда канча эсе көп жарык чогултат?', a: 400, u: 'эсе', h: 'Моделде диаметрди 140 кой. Караңгыда карек ≈ 7 мм.', e: '(140 : 7)² = 20² = 400.' },
  ],
};
