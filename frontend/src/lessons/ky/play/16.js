/* 16-сабак. Оюн: нерсени өз изине сүйрөп коюу. Тажрыйба: ыргытылган топтун траекториясы. */
import { D, R, Y, ball, circ, ell, line, path, row, t } from '../../art.js';
import { block, mountBoard, num } from '../../../core/board.js';
import { shuffle } from '../../../core/practice.js';
import { art, ground } from './_move.js';

/* [нерсе, изи (200 × 84 талаада), түзбү] */
const ROUNDS = [
  [
    ['лифт', line(100, 8, 100, 78), true],
    ['кыйгач ыргытылган топ', path('M30 78 Q100 -62 170 78'), false],
    ['саат жебесинин учу', circ(100, 43, 34, 'none'), false],
    ['түз рельстеги поезд', line(20, 43, 180, 43), true],
  ],
  [
    ['селкинчек', path('M40 24 Q100 92 160 24'), false],
    ['жерге секирген топ', path('M12 20 Q36 24 46 76 Q74 6 100 76 Q122 24 144 76 Q160 44 178 76'), false],
    ['бурулуп түшкөн чаңгычы', path('M14 14 C84 6 84 44 58 48 S60 76 116 60 S150 62 188 76'), false],
    ['тик өйдө атылган топ', line(96, 78, 96, 12) + line(104, 12, 104, 78), true],
  ],
  [
    ['Айдын Жерди айланышы', ell(100, 43, 80, 34) + circ(100, 43, 5, 'currentColor'), false],
    ['учактан түшкөн жүк', path('M24 10 Q150 10 176 78'), false],
    ['парашют, шамал жок', line(100, 8, 100, 78), true],
    ['дөңгөлөктүн чети', path('M8 76 Q36 -24 66 76 Q94 -24 124 76 Q152 -24 182 76') + line(4, 80, 196, 80), false],
  ],
];
const CELL = [[8, 6], [244, 6], [8, 142], [244, 142]];

export const game = {
  title: 'Изи кимдики?',
  rule: 'Ар бир нерсенин жазуусун анын <b>траекториясына</b> сүйрөп кой. Баарын жол боюнда турган киши катары кара. Сүйрөбөй эле жазууну бассаң, ал бош орунга өтөт.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const traces = shuffle(r.map((_, i) => i));
    stage.innerHTML = '<div data-pic></div><button class="btn y" data-ok style="margin-top:14px">Текшерүү</button>';
    const pic = stage.querySelector('[data-pic]');
    const b = mountBoard(pic, {
      h: 374, label: 'Төрт траектория жана төрт нерсе',
      tokens: shuffle(r.map((x, i) => ({ id: String(i), name: x[0], svg: block(222, 34, Y, x[0]) }))),
      home: (k, i) => [122 + (i % 2) * 236, 302 + Math.floor(i / 2) * 46],
      zones: traces.map((i, c) => ({ id: String(i), x: CELL[c][0], y: CELL[c][1], w: 228, h: 130, max: 1 })),
      place: (z) => { const c = CELL[traces.indexOf(+z)]; return [c[0] + 114, c[1] + 110]; },
      draw: () => art(traces.map((i, c) => `<rect x="${CELL[c][0]}" y="${CELL[c][1]}" width="228" height="130" rx="8" stroke-width="1.5" stroke-dasharray="6 5"/><g transform="translate(${CELL[c][0] + 14} ${CELL[c][1] + 2})" style="stroke:${R}" stroke-width="3.5">${r[i][1]}</g>`)),
    });
    stage.querySelector('[data-ok]').onclick = () => {
      if (b.at.size < r.length) return miss('Адегенде төрт жазууну тең изине кой.');
      const bad = [...b.at].filter(([id, z]) => id !== z).map(([id]) => id);
      if (!bad.length) {
        pic.inert = true;
        return win(`Түз траектория: ${r.filter((x) => x[2]).map((x) => x[0]).join(', ')}. Калгандары — ийри.`);
      }
      bad.forEach((id) => b.at.delete(id));
      b.refresh();
      return miss(`Туура эмес коюлгандар кайтты: ${bad.map((id) => r[id][0]).join(', ')}. Нерсенин жолун абага манжаң менен сызып көр.`);
    };
  },
};

const G = 9.8, PX = 10, X0 = 34, Y0 = 250; // 1 м = 10 px
const fly = (p) => {
  const a = (p.a * Math.PI) / 180;
  const vx = p.a === 90 ? 0 : p.v * Math.cos(a), vy = p.v * Math.sin(a);
  return { vx, vy, T: (2 * vy) / G, L: (2 * vx * vy) / G, H: (vy * vy) / (2 * G) };
};
const spot = (f, k) => [X0 + f.vx * k * PX, Y0 - 8 - (f.vy * k - (G * k * k) / 2) * PX];

export const lab = {
  title: 'ыргытылган топтун изи',
  goal: 'Топту ар кандай бурч менен ыргыт. Из качан түз, качан ийри болот? Чекиттер топтун ордун ар бир 0,2 секундда белгилейт.',
  model: {
    h: 286, live: true, label: 'Ыргытылган топ жана анын траекториясы',
    params: [
      { k: 'v', label: 'Ылдамдык', min: 8, max: 20, step: 2, value: 16, unit: 'м/с' },
      { k: 'a', label: 'Бурч', min: 15, max: 90, step: 15, value: 60, unit: '°' },
    ],
    mem: () => ({ from: null }),
    onParam: (m) => { m.from = null; },
    actions: [{ label: () => '▶ Ыргытуу', run: (p, m, time) => { m.from = time; } }],
    draw(p, time, m) {
      const f = fly(p);
      const k = m.from === null ? 0 : Math.min(f.T, time - m.from);
      const [x, y] = spot(f, k);
      const a = (p.a * Math.PI) / 180;
      return ground(Y0) + row(5, (i) => line(X0 + i * 100, Y0, X0 + i * 100, Y0 + 7) + t(X0 + i * 100 - (i === 4 ? 6 : 0), Y0 + 25, i === 4 ? '40 м' : i * 10, 'currentColor', 15))
        + (m.from === null ? line(X0, Y0 - 8, X0 + 50 * Math.cos(a), Y0 - 8 - 50 * Math.sin(a), '5 5') : '')
        + row(Math.floor(k / 0.2 + 1e-6) + 1, (i) => { const [cx, cy] = spot(f, i * 0.2); return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" stroke="none" style="fill:${R}"/>`; })
        + ball(x, y, 9, Y) + `<circle cx="${x}" cy="${y}" r="9" stroke="${D}"/>`;
    },
    out: (p) => { const f = fly(p); return [['Траектория', p.a === 90 ? 'түз' : 'ийри'], ['Учуу алыстыгы', `${num(f.L)} м`], ['Эң бийик чекити', `${num(f.H)} м`], ['Учуу убактысы', `${num(f.T, 2)} с`]]; },
    note: () => 'Топ түшкөндө чекиттердин арасы чоңоёт: бирдей убакытта ал көбүрөөк жол өтөт, демек ылдамдыгы өсөт. Абанын каршылыгы эске алынган жок.',
  },
  tasks: [
    { num: 'Кайсы бурчта траектория түз сызык болот?', a: 90, u: '°', h: 'Бурчту чоңойтуп, «Траектория» көрсөтүүсүн кара.', e: 'Тик өйдө ыргытылган топ ошол эле түз сызык боюнча кайра түшөт.' },
    { num: 'Ылдамдык өзгөрбөсүн. Топ кайсы бурчта эң алыс учат?', a: 45, u: '°', h: 'Ар бир бурч үчүн учуу алыстыгын жазып, салыштыр.', e: '45° бурчта алыстык эң чоң (абасыз моделде).' },
  ],
};
