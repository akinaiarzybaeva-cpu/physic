/* 25-сабак. Оюн: маанилерден жана амалдан формуланы чогултуу. Тажрыйба: темир шар качан калкып чыгат? */
import { B, D, R, W, arrow, circ, line, path, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

/* cards — [жазуусу, эмне экени]; ok — туура эки карта жана амал; trap — картанын индекси → түшүндүрмө */
const ROUNDS = [
  { q: 'Көлөмү 0,5 м³ алюминий куйманын <b>массасын</b> тап.', x: 'm', cards: ['2,7 г/см³', '0,5 м³', '7800 кг/м³', '2700 кг/м³'], ok: [3, '·', 1], res: '1350 кг', hint: 'm = ρ · V.', trap: { 0: 'Көлөм м³ менен берилген, ага г/см³ туура келбейт.', 2: '7800 кг/м³ — темирдин тыгыздыгы.' } },
  { q: 'Массасы 780 г темирдин <b>көлөмүн</b> тап.', x: 'V', cards: ['7800 кг/м³', '780 г', '7,8 г/см³', '0,78 кг'], ok: [1, ':', 2], res: '100 см³', alt: [3, ':', 0, '0,0001 м³ = 100 см³'], hint: 'V = m / ρ. Граммга г/см³, килограммга кг/м³ ылайык.', trap: {} },
  { q: 'Массасы 540 г, көлөмү 200 см³ нерсенин <b>тыгыздыгын</b> тап.', x: 'ρ', cards: ['200 см³', '2 м³', '540 г', '54 кг'], ok: [2, ':', 0], res: '2,7 г/см³', hint: 'ρ = m / V: массаны көлөмгө бөл.', trap: { 1: '200 см³ — бул 2 м³ эмес, 0,0002 м³.', 3: '540 г = 0,54 кг.' } },
  { q: 'Бочкада 0,2 м³ өсүмдүк майы бар. <b>Массасы</b> канча?', x: 'm', cards: ['0,2 м³', '900 кг/м³', '1000 кг/м³', '200 см³'], ok: [1, '·', 0], res: '180 кг', hint: 'm = ρ · V. Майдын тыгыздыгы суунукунан кичине.', trap: { 2: '1000 кг/м³ — суунун тыгыздыгы.', 3: '0,2 м³ = 200 л, бул 200 см³ эмес.' } },
  { q: '5 литр бензиндин массасы 3,55 кг. <b>Тыгыздыгын</b> кг/м³ менен тап.', x: 'ρ', cards: ['5 л', '3,55 кг', '3550 г', '0,005 м³'], ok: [1, ':', 3], res: '710 кг/м³', hint: 'кг/м³ үчүн масса — кг, көлөм — м³ менен керек.', trap: { 0: 'Литрди м³ ка котор: 5 л = 0,005 м³.', 2: 'Граммды килограммга котор.' } },
];

export const game = {
  title: 'Формула фабрикасы',
  rule: 'Туура маанилерди тандап, формуланы чогулт. Карта бош уячага түшөт, уячаны бассаң — кайтат. Ортодогу <b>амалды</b> да алмаштыр. Бирдиктерге көз сал!',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const slot = [null, null];
    let op = r.ok[1] === ':' ? '·' : ':';
    stage.innerHTML = `<p class="q">${r.q}</p><div class="chips nums built" style="align-items:center;font-size:22px"><b>${r.x} =</b><button class="chip" data-s="0"></button><button class="chip" data-op></button><button class="chip" data-s="1"></button></div><div class="opts">${r.cards.map((c, i) => `<button class="opt" data-c="${i}">${c}</button>`).join('')}</div><button class="btn y" data-ok style="margin-top:14px">Эсептөө</button>`;
    const paint = () => {
      stage.querySelectorAll('[data-s]').forEach((b) => {
        const c = slot[b.dataset.s];
        b.textContent = c === null ? '?' : r.cards[c];
        b.setAttribute('aria-label', c === null ? 'Бош уяча' : `${r.cards[c]}. Кайтаруу`);
        b.setAttribute('aria-pressed', c !== null);
      });
      const o = stage.querySelector('[data-op]');
      o.textContent = op;
      o.setAttribute('aria-label', `Амал: ${op === ':' ? 'бөлүү' : 'көбөйтүү'}. Алмаштыруу`);
      stage.querySelectorAll('[data-c]').forEach((b) => { b.disabled = slot.includes(+b.dataset.c); });
    };
    onPick(stage, '[data-c]', (b) => { const k = slot.indexOf(null); if (k >= 0) slot[k] = +b.dataset.c; paint(); });
    onPick(stage, '[data-s]', (b) => { slot[b.dataset.s] = null; paint(); });
    stage.querySelector('[data-op]').onclick = () => { op = op === ':' ? '·' : ':'; paint(); };
    const same = ([a, o, b]) => o === op && ((slot[0] === a && slot[1] === b) || (o === '·' && slot[0] === b && slot[1] === a));
    stage.querySelector('[data-ok]').onclick = () => {
      if (slot.includes(null)) return miss('Эки уячаны тең толтур.');
      const eq = `${r.x} = ${r.cards[slot[0]]} ${op} ${r.cards[slot[1]]}`;
      if (same(r.ok)) return win(`${eq} = <b>${r.res}</b>.`);
      if (r.alt && same(r.alt)) return win(`${eq} = <b>${r.alt[3]}</b>.`);
      const bad = slot.find((c) => r.trap[c]);
      return miss(bad === undefined ? r.hint : `${r.trap[bad]} ${r.hint}`);
    };
    paint();
  },
};

const METALS = [['темир', 7.8, '#9aa3b5'], ['алюминий', 2.7, '#cfd8e6'], ['алтын', 19.3, '#f0b429']];
const VOL = 1000; // шардын сырткы көлөмү, см³
const RAD = 62; // px
const mean = (p) => (METALS[p.m][1] * (VOL - p.c)) / VOL;
/** Сууга баткан көлөмдүн үлүшү f → баткан тереңдиктин үлүшү h (диаметрге карата): 3h² − 2h³ = f. */
function depth(f) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const h = (lo + hi) / 2; if (3 * h * h - 2 * h ** 3 < f) lo = h; else hi = h; }
  return lo;
}

export const lab = {
  title: 'темир шар калкып чыга алабы?',
  goal: 'Шардын сырткы көлөмү 1000 см³. Ичиндеги боштукту чоңойт. Орточо тыгыздык качан суунукунан кичине болот?',
  model: {
    h: 290, label: 'Суудагы көңдөй шар',
    params: [
      { k: 'm', label: 'Металл', options: METALS.map(([n], i) => [i, n]), value: 0 },
      { k: 'c', label: 'Боштук', min: 0, max: 950, step: 50, value: 500, unit: 'см³' },
    ],
    draw(p) {
      const ro = mean(p);
      const floats = ro <= 1;
      const cy = floats ? 96 - RAD + 2 * RAD * depth(ro) : 268 - RAD;
      return `<rect x="62" y="96" width="356" height="174" stroke="none" style="fill:${B}" fill-opacity=".6"/>` + path('M60 40 V272 H420 V40') + line(62, 96, 418, 96)
        + circ(240, cy, RAD, METALS[p.m][2]) + (p.c ? circ(240, cy, RAD * Math.cbrt(p.c / VOL), W) + t(240, cy + 6, 'аба', D, 16) : t(240, cy + 6, 'толук', D, 16))
        + (floats ? '' : arrow(330, cy - 20, 330, cy + 24)) + t(240, 26, floats ? 'калкыйт' : 'чөгөт', R, 20);
    },
    out: (p) => [['Металлдын көлөмү', `${VOL - p.c} см³`], ['Массасы', `${num(METALS[p.m][1] * (VOL - p.c), 0)} г`], ['Орточо тыгыздык', `${num(mean(p), 2)} г/см³`]],
    note: (p) => `m = ρ · V = ${num(METALS[p.m][1])} · ${VOL - p.c} = ${num(METALS[p.m][1] * (VOL - p.c), 0)} г. Орточо тыгыздык = m : 1000 = ${num(mean(p), 2)} г/см³, ал ${mean(p) <= 1 ? 'суунукунан кичине — шар калкыйт' : 'суунукунан чоң — шар чөгөт'}.`,
  },
  tasks: [
    { num: 'Темир шардын боштугу 500 см³. Анын массасы канча грамм?', a: 3900, u: 'г', h: 'Металл 1000 − 500 = 500 см³ ээлейт.', e: '7,8 · 500 = 3900 г.' },
    { num: 'Темир шар калкып чыга баштаган эң кичине боштук канча? (слайдер боюнча)', a: 900, u: 'см³', h: 'Боштукту 50дөн көбөйтүп, «калкыйт» деген жазууну күт.', e: '900 см³ боштукта орточо тыгыздык 0,78 г/см³, ал эми 850де — 1,17.' },
    { num: 'Ал эми алюминий шар калкып чыга баштаган эң кичине боштук?', a: 650, u: 'см³', h: 'Металлды алмаштырып, кайра изде.', e: '2,7 · 350 = 945 г, 945 : 1000 ≈ 0,95 г/см³.' },
  ],
};
