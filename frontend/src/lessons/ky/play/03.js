/* 3-сабак. Оюн: кубулуштар кинотеатры. Тажрыйба: муз → суу → буу. */
import { B, P, R, W, Y, ball, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { shuffle } from '../../../core/practice.js';
import { num } from '../../../core/board.js';

const GOLD = '#e0a800', IRON = '#9aa3b5';
const anim = (attr, values, dur) => `<animate attributeName="${attr}" values="${values}" dur="${dur}s" repeatCount="indefinite"/>`;
const TYPES = {
  mech: ['Механикалык', 'Механикалык кубулушта нерселер орун которот'],
  heat: ['Жылуулук', 'Жылуулук кубулушу ысуу, муздоо, эрүү же кайноо менен байланыштуу'],
  elec: ['Электрдик', 'Электрдик кубулуш электр заряддары менен байланыштуу'],
  em: ['Электр-магниттик', 'Электр-магниттик кубулушта электр тогу магнит талаасын пайда кылат'],
  light: ['Жарык', 'Жарык кубулушунда жарык тарайт, чагылат же сынат'],
  quant: ['Кванттык', 'Кванттык кубулуш атомдордун ичиндеги өзгөрүүлөр менен байланыштуу'],
};
/* [түрү, аты, кыймылдуу сүрөтү, түшүндүрмөсү] */
const FILMS = [
  ['mech', 'Маятник термелет', line(160, 20, 320, 20) + `<g>${line(240, 20, 240, 130)}${ball(240, 146, 20, R)}<animateTransform attributeName="transform" type="rotate" values="28 240 20;-28 240 20;28 240 20" keyTimes="0;0.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="2s" repeatCount="indefinite"/></g>`, 'Жүк ордун өзгөртүп, кайра кайтат — бул кыймыл.'],
  ['heat', 'Муз күнгө эрийт', circ(70, 46, 22, Y) + `<ellipse cx="245" cy="164" rx="30" ry="8" style="fill:${B}">${anim('rx', '30;100;30', 6)}</ellipse><rect x="205" y="70" width="80" height="90" style="fill:${B}">${anim('y', '70;150;70', 6)}${anim('height', '90;10;90', 6)}</rect>` + line(60, 172, 420, 172), 'Муз ысып, сууга айланат. Жаңы зат пайда болбойт.'],
  ['elec', 'Чагылган жаркылдайт', path('M150 70 q-10 -40 40 -36 q26 -30 60 0 q50 -6 44 36 Z', W) + `<path d="M226 74 L200 112 H232 L208 168" stroke-width="5" style="stroke:${GOLD}">${anim('opacity', '0.2;0.2;1;0.3;1;0.2;0.2', 2.6)}</path>` + line(60, 172, 420, 172), 'Булуттан жерге чоң электр разряды өтөт.'],
  ['em', 'Түрмөктөн ток өткөндө мыктар тартылат', box(150, 70, 180, 26, IRON) + row(8, (i) => path(`M${168 + i * 20} 64 q10 20 0 38`, 'none', R)) + `<g>${line(230, 118, 230, 150)}${line(222, 118, 238, 118)}${line(256, 118, 256, 150)}${line(248, 118, 264, 118)}<animateTransform attributeName="transform" type="translate" values="0 26;0 26;0 -18;0 -18;0 26" dur="3s" repeatCount="indefinite"/></g><circle cx="390" cy="76" r="13" fill="#777">${anim('fill', '#777;#777;#ffd84d;#ffd84d;#777', 3)}</circle>` + t(390, 112, 'ток', 'currentColor', 16), 'Ток өткөндө темир өзөк магнитке айланат. Токту өчүрсө, мыктар түшөт.'],
  ['light', 'Нур күзгүдөн кайтат', line(120, 170, 360, 170) + row(12, (i) => line(130 + i * 20, 170, 122 + i * 20, 180)) + `<path d="M100 30 L240 168 L380 30" style="stroke:${GOLD}" stroke-width="5" stroke-dasharray="14 10">${anim('stroke-dashoffset', '48;0', 1)}</path>` + line(240, 60, 240, 168, '4 6'), 'Жарык нуру күзгүгө кандай бурч менен түшсө, ошондой бурч менен чагылат.'],
  ['quant', 'Атом жарык чыгарат', circ(240, 98, 70, 'none') + circ(240, 98, 38, 'none') + ball(240, 98, 13, P, '+', 16) + `<circle r="8" cx="310" cy="98" style="fill:${B}">${anim('cx', '310;310;278;278;310', 3)}</circle><g><path d="M0 0 q7 -14 14 0 t14 0 t14 0" style="stroke:${GOLD}" stroke-width="4"/><animateTransform attributeName="transform" type="translate" values="320 98;320 98;330 98;420 98;420 98" dur="3s" repeatCount="indefinite"/>${anim('opacity', '0;0;1;1;0', 3)}</g>`, 'Электрон энергиясы азыраак абалга өткөндө, атом жарыктын бир үлүшүн (квантын) чыгарат. Лазер ушуга негизделген.'],
  ['heat', 'Чайнек кайнайт', path('M290 105 l32 -20 M190 105 q-34 24 0 46') + box(190, 90, 100, 76, W) + row(3, (i) => `<path d="M${215 + i * 25} 78 q8 -10 0 -20 q-8 -10 0 -20">${anim('opacity', i % 2 ? '1;.1;1' : '.1;1;.1', 2)}</path>`) + row(4, (i) => `<path d="M${205 + i * 24} 194 q-9 -10 0 -22 q9 12 0 22" style="fill:#ff9d3c">${anim('opacity', i % 2 ? '1;.5;1' : '.5;1;.5', 0.8)}</path>`), 'Суу ысып, бууга айланат.'],
  ['elec', 'Чач таракка тартылат', box(150, 60, 150, 20, P) + row(10, (i) => box(156 + i * 14, 80, 6, 34, P, 1)) + row(5, (i) => `<path d="M${170 + i * 26} 182 q4 -14 12 -26">${anim('d', `M${170 + i * 26} 182 q4 -14 12 -26;M${170 + i * 26} 182 q-4 -34 2 -62;M${170 + i * 26} 182 q4 -14 12 -26`, 2.4)}</path>`), 'Сүрүлгөндө тарак менен чач заряддалып, бири-бирине тартылат.'],
];

export const game = {
  title: 'Кубулуштар кинотеатры',
  rule: 'Экранда кыска тасма ойнойт. Эмне болуп жатканын байкап, кубулуштун түрүн айт.',
  rounds: () => shuffle(FILMS),
  play({ stage, win, miss }, [type, name, art, why]) {
    stage.innerHTML = `${scene(204, name, art)}<p class="q">${name}. Бул кайсы кубулуш?</p><div class="opts">${Object.entries(TYPES).map(([k, [x]]) => `<button class="opt" data-k="${k}">${x}</button>`).join('')}</div>`;
    onPick(stage, '.opt', (b) => {
      const ok = b.dataset.k === type;
      b.classList.add(ok ? 'good' : 'bad');
      if (ok) return win(why);
      b.disabled = true;
      return miss(`${TYPES[b.dataset.k][1]}. Тасмада башкы өзгөрүү эмнеде?`);
    });
  },
};

/* Музду ысытуу. Плитка берген энергия Q = P · t кезеги менен кетет: муз ысыйт → эрийт → суу ысыйт → кайнайт. */
const C_ICE = 2100, C_WATER = 4200, MELT = 334e3, BOIL = 2.26e6, T0 = -20; // Дж/(кг·°C), Дж/кг, °C
function heat(m, Q) {
  const a = m * C_ICE * -T0, b = m * MELT, c = m * C_WATER * 100, d = m * BOIL;
  if (Q < a) return { T: T0 + Q / (m * C_ICE), ice: 1, steam: 0, s: 'муз ысып жатат' };
  if (Q < a + b) return { T: 0, ice: 1 - (Q - a) / b, steam: 0, s: 'муз эрип жатат' };
  if (Q < a + b + c) return { T: (Q - a - b) / (m * C_WATER), ice: 0, steam: 0, s: 'суу ысып жатат' };
  if (Q < a + b + c + d) return { T: 100, ice: 0, steam: (Q - a - b - c) / d, s: 'суу кайнап жатат' };
  return { T: 100, ice: 0, steam: 1, s: 'суу толугу менен бууга айланды' };
}
const now = (p) => heat(p.m / 1000, p.P * p.t * 60);
const SCALE = [-20, 0, 20, 40, 60, 80, 100, 120];
const yT = (T) => 236 - ((T + 20) / 140) * 190;

export const lab = {
  title: 'муз, суу, буу — бир эле зат',
  goal: 'Музду ысыт. Убакытты жылдырып, температураны жана абалды байка: зат башка затка айланабы?',
  model: {
    h: 290, live: true, label: 'Идиштеги муз, плитка жана термометр',
    params: [
      { k: 'm', label: 'Муз', min: 100, max: 500, step: 50, value: 200, unit: 'г' },
      { k: 'P', label: 'Плитка', min: 200, max: 1000, step: 100, value: 500, unit: 'Вт' },
      { k: 't', label: 'Убакыт', min: 0, max: 30, step: 0.5, value: 3, unit: 'мин' },
    ],
    draw(p, time) {
      const s = now(p);
      const H = p.m * 0.3;
      const all = (1 - s.steam) * H;
      const ice = all * s.ice;
      const boil = s.T === 100 && s.steam < 1;
      return box(120, 240, 180, 24, IRON) + row(5, (i) => `<line x1="${146 + i * 32}" x2="${162 + i * 32}" y1="252" y2="252" stroke="${p.t ? '#e8590c' : 'currentColor'}" stroke-width="5"/>`)
        + `<rect x="142" y="${238 - all}" width="136" height="${all}" stroke="none" style="fill:${B}" fill-opacity=".8"/>`
        + (ice > 1 ? box(152, 236 - ice, 116, ice, '#e6f3ff') : '')
        + path('M140 70 V238 H280 V70')
        + (boil ? row(7, (i) => `<circle cx="${156 + i * 18}" cy="${234 - ((time * 46 + i * 23) % Math.max(8, all))}" r="4" stroke-width="1.5"/><path d="M${150 + i * 20} ${62 - ((time * 20 + i * 9) % 30)} q5 -6 0 -12 q-5 -6 0 -12" stroke-opacity=".5"/>`) : '')
        + box(372, 30, 16, 214, W, 8) + `<rect x="376" y="${yT(s.T)}" width="8" height="${244 - yT(s.T)}" stroke="none" fill="#c8102e"/>` + circ(380, 254, 14, '#c8102e')
        + SCALE.map((v) => line(388, yT(v), 396, yT(v)) + t(402, yT(v) + 5, num(v), 'currentColor', 15, 'start')).join('') + t(380, 20, '°C', 'currentColor', 15);
    },
    out: (p) => { const s = now(p); return [['Температура', `${num(s.T, 0)} °C`], ['Муз', `${num(p.m * s.ice, 0)} г`], ['Суу', `${num(p.m * (1 - s.ice) * (1 - s.steam), 0)} г`], ['Буу', `${num(p.m * s.steam, 0)} г`]]; },
    note: (p) => `<b>Абалы:</b> ${now(p).s}. Үч абалда тең бул — H₂O, жаңы зат пайда болгон жок. Демек, кубулуш физикалык.<br><small>Моделде басым нормалдуу, жылуулук сыртка жоголбойт.</small>`,
  },
  tasks: [
    { num: 'Муз эрип жатканда термометр канчаны көрсөтөт?', a: 0, u: '°C', h: 'Убакытты «муз эрип жатат» деген абалга жылдыр.', e: 'Муз толук эригенче температура 0 °C бойдон турат.' },
    { num: 'Суу кайнап жатканда температура канча?', a: 100, u: '°C', h: 'Убакытты көбөйтүп, көбүкчөлөр чыкканда термометрди оку.', e: 'Кайноо учурунда температура өспөйт: 100 °C (нормалдуу басымда).' },
  ],
};
