/* 24-сабак. Оюн: үч буюмду өлчөп, шектүүсүн табуу. Тажрыйба: тараза, мензурка жана өлчөө катасы. */
import { B, D, G, P, R, W, Y, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

/* items: [m, V₁, V₂]; ok — жообу */
const ROUNDS = [
  { q: 'Зергерге үч шакек келди. Кайсынысы <b>таза күмүш</b>? (күмүш — 10,5 г/см³)', fill: W, items: [[17.8, 50, 52], [21, 50, 52], [22.6, 50, 52]], ok: 1, why: '21 : 2 = 10,5 г/см³. Калгандары: 8,9 — жез, 11,3 — коргошун.' },
  { q: 'Кайсы тетик <b>алюминийден</b>? (алюминий — 2,7 г/см³)', fill: '#cfd8e6', items: [[75, 40, 70], [78, 40, 50], [54, 40, 60]], ok: 2, why: '54 : 20 = 2,7 г/см³. Калгандары: 75 : 30 = 2,5 — айнек, 78 : 10 = 7,8 — темир.' },
  { q: 'Архимеддин маселеси: үч таажынын массасы <b>бирдей</b>. Кайсынысы <b>таза алтын</b>? (алтын — 19,3 г/см³)', fill: Y, items: [[386, 100, 120], [386, 100, 125], [386, 100, 122]], ok: 0, why: '386 : 20 = 19,3 г/см³. Калгандарынын көлөмү чоңураак: алтынга жеңилирээк металл кошулган.' },
  { q: 'Үч темир шардын бири <b>көңдөй</b>. Кайсынысы? (темир — 7,8 г/см³)', fill: '#9aa3b5', items: [[78, 60, 70], [156, 60, 90], [156, 60, 80]], ok: 1, why: '156 : 30 = 5,2 г/см³ — темирдикинен кичине, демек ичинде боштук бар.' },
];

export const game = {
  title: 'Тыгыздык детективи',
  rule: 'Ар бир буюмду адегенде <b>тарт</b>, анан <b>сууга чөктүр</b>. Тыгыздыгын ρ = m / (V₂ − V₁) менен эсептеп, туурасын танда.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const seen = r.items.map(() => [false, false]);
    stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px">${['Тартуу', 'Чөктүрүү', 'Ушул!'].map((x, k) => r.items.map((_, i) => `<button class="chip" style="padding:8px 2px${k === 2 ? ';font-weight:800' : ''}" data-k="${k}" data-i="${i}" aria-label="${i + 1}-буюм: ${x}">${x}</button>`).join('')).join('')}</div>`;
    const draw = () => {
      stage.querySelector('[data-pic]').innerHTML = scene(230, 'Үч буюмдун өлчөөлөрү', r.items.map(([m, v1, v2], i) => {
        const x = 80 + i * 160;
        const [a, b] = seen[i];
        const level = b ? 118 : 134;
        return t(x, 26, `№${i + 1}`) + (i ? line(i * 160, 10, i * 160, 220, '4 7') : '')
          + `<path d="M${x - 36} 100 V190 H${x + 36} V${level} H${x - 36} Z" stroke="none" style="fill:${B}" fill-opacity=".7"/>` + path(`M${x - 36} 92 V190 H${x + 36} V92`) + line(x - 36, level, x + 36, level)
          + circ(x, b ? 172 : 62, 15, r.fill) + (a ? t(x + 24, 68, `${num(m)} г`, R, 17, 'start') : '') + t(x, 216, b ? `${v1} → ${v2} мл` : `${v1} мл`, b ? R : 'currentColor', 17);
      }));
    };
    onPick(stage, '.chip', (b) => {
      const i = +b.dataset.i, k = +b.dataset.k;
      if (k < 2) {
        if (k === 1 && !seen[i][0]) return miss('Адегенде тарт: суу болгон буюм оорураак чыгат.');
        seen[i][k] = true;
        b.disabled = true;
        return draw();
      }
      if (seen.some((s) => !s[0] || !s[1])) return miss('Далил жетишсиз: үч буюмдун тең массасын жана көлөмүн өлчө.');
      if (i === r.ok) return win(r.why);
      const [m, v1, v2] = r.items[i];
      b.disabled = true;
      return miss(`№${i + 1}: V = ${v2} − ${v1} = ${v2 - v1} см³, ρ = ${num(m)} : ${v2 - v1} = ${num(m / (v2 - v1), 2)} г/см³. Бул издеген тыгыздык эмес.`);
    });
    draw();
  },
};

/* Белгисиз нерселер: [масса г, көлөм см³, түсү] */
const THINGS = [[54, 20, '#cfd8e6'], [267, 30, '#e08a4f'], [195, 25, '#9aa3b5'], [100, 40, G]];
const below = (p) => THINGS[p.o][1] * (p.d / 100);
const yv = (v) => 236 - v * 1.2; // мл → px

export const lab = {
  title: 'массаны өлчө, көлөмдү өлчө, эсепте',
  goal: 'Төрт белгисиз нерсе бар. Тыгыздыгын өзүң эсептейсиң. Анан нерсени толук чөктүрбөсө, кандай ката кетерин да текшер.',
  model: {
    h: 262, label: 'Электрондук тараза жана мензурка',
    params: [
      { k: 'o', label: 'Нерсе', options: THINGS.map((_, i) => [i, `№${i + 1}`]), value: 0 },
      { k: 'v', label: 'Суу V₁', min: 60, max: 120, step: 10, value: 80, unit: 'мл' },
      { k: 'd', label: 'Чөктүрүү', min: 0, max: 100, step: 25, value: 0, unit: '%' },
    ],
    draw(p) {
      const [m, V, fill] = THINGS[p.o];
      const a = Math.cbrt(V) * 14;
      const top = p.v + below(p);
      const y = yv(top) + (a * p.d) / 100 - a; // чөккөн бөлүгү суунун астында
      return box(30, 176, 170, 12, '#9aa3b5') + box(42, 188, 146, 46, W) + t(115, 219, `${m} г`, D, 24) + box(115 - a / 2, 176 - a, a, a, fill) + t(115, 108, 'кургак кезинде', 'currentColor', 15)
        + `<rect x="302" y="${yv(top)}" width="96" height="${236 - yv(top)}" stroke="none" style="fill:${B}" fill-opacity=".75"/>` + path('M300 22 V238 H400 V22')
        + row(17, (i) => line(400, yv(i * 10), i % 2 ? 392 : 386, yv(i * 10)) + (i % 2 ? '' : t(406, yv(i * 10) + 5, i * 10, 'currentColor', 14, 'start')))
        + line(350, 4, 350, y) + box(350 - a / 2, y, a, a, fill) + line(302, yv(top), 398, yv(top)) + t(290, yv(p.v) + 5, 'V₁', 'currentColor', 15, 'end') + (p.d ? path(`M296 ${yv(p.v)} h104`, 'none', R) : '') + t(440, 22, 'мл', 'currentColor', 15);
    },
    out: (p) => [['Масса m', `${THINGS[p.o][0]} г`], ['V₁', `${p.v} мл`], ['V₂', `${num(p.v + below(p), 2)} мл`]],
    note: (p) => (p.d === 100 ? 'Нерсе толук чөктү. Эми V = V₂ − V₁ жана ρ = m / V эсепте.' : p.d ? '<b>Байка:</b> нерсе толук чөккөн жок, V₂ кичине чыгат. Мындай өлчөөдөн кандай тыгыздык чыгаарын эсептеп көр.' : 'Нерсе азырынча абада. «Чөктүрүү» слайдерин жылдыр.'),
  },
  tasks: [
    { num: '№1 нерсенин тыгыздыгы канча?', a: 2.7, u: 'г/см³', h: 'Толук чөктүр (100%). V = V₂ − V₁, анан 54тү V га бөл.', e: '54 : 20 = 2,7 г/см³ — алюминий.' },
    { num: '№2 нерсенин тыгыздыгы канча?', a: 8.9, u: 'г/см³', h: 'Нерсени алмаштырып, кайра өлчө.', e: '267 : 30 = 8,9 г/см³ — жез.' },
    { num: '№3 нерсени 50% гана чөктүр. Ушул туура эмес өлчөөдөн кандай тыгыздык чыгат?', a: 15.6, u: 'г/см³', h: 'V₂ − V₁ эми 12,5 см³ болот.', e: '195 : 12,5 = 15,6 г/см³, ал эми чыныгысы 195 : 25 = 7,8. Ката эки эсе!' },
  ],
};
