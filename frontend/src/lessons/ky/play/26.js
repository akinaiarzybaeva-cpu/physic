/* 26-сабак. Оюн: ылдамданууну салыштырып, жарыштын подиумун болжолдоо. Тажрыйба: газ жана тормоз. */
import { B, P, R, W, Y, arrow, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { cart, film, wrap } from './_move.js';

/* cars: [тартуу күчү Н, масса кг, каршылык Н, жазуусу] */
const ROUNDS = [
  { q: 'Массалары бирдей, күчтөрү ар башка.', cars: [[10, 10, 0, '10 Н · 10 кг'], [30, 10, 0, '30 Н · 10 кг'], [20, 10, 0, '20 Н · 10 кг']], hint: 'Масса бирдей болсо, күчү чоңу тезирээк ылдамдайт.' },
  { q: 'Күчтөрү бирдей, массалары ар башка.', cars: [[60, 30, 0, '60 Н · 30 кг'], [60, 20, 0, '60 Н · 20 кг'], [60, 10, 0, '60 Н · 10 кг']], hint: 'Күч бирдей болсо, массасы чоңу жайыраак ылдамдайт.' },
  { q: 'Күчтөрү да, массалары да ар башка.', cars: [[40, 40, 0, '40 Н · 40 кг'], [45, 15, 0, '45 Н · 15 кг'], [20, 10, 0, '20 Н · 10 кг']], hint: 'Ар бирине a = F / m эсепте.' },
  { q: 'Эми каршылык күчү да бар.', cars: [[50, 10, 20, 'тартуу 50 Н, каршылык 20 Н, масса 10 кг'], [80, 15, 20, 'тартуу 80 Н, каршылык 20 Н, масса 15 кг'], [60, 5, 50, 'тартуу 60 Н, каршылык 50 Н, масса 5 кг']], hint: 'Адегенде тартуу күчүнөн каршылыкты кемит, анан массага бөл.' },
  { q: 'Чыныгы машиналар: бирдиктерди котор!', cars: [[10000, 5000, 0, '10 кН · 5 т'], [6000, 1500, 0, '6 кН · 1,5 т'], [3000, 1000, 0, '3000 Н · 1000 кг']], hint: '1 кН = 1000 Н, 1 т = 1000 кг.' },
];
const FILL = [Y, B, P];
const acc = ([F, m, f]) => (F - f) / m;

export const game = {
  title: 'Подиумду болжолдо',
  rule: 'Үч араба бир убакта козголот. Аларды <b>ылдамдануусу боюнча</b> 1-, 2-, 3-орунга басып чык, анан жарышты кара.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    let order = [];
    stage.innerHTML = `<p class="q">${r.q} Ким тезирээк ылдамдайт?</p><div data-pic></div><div class="opts" style="margin-top:14px">${r.cars.map((c, i) => `<button class="opt" data-i="${i}"></button>`).join('')}</div><button class="btn y" data-ok style="margin-top:14px">🏁 Жарышты баштоо</button>`;
    const best = Math.max(...r.cars.map(acc));
    const T = 2.4;
    const draw = (k) => {
      stage.querySelector('[data-pic]').innerHTML = scene(246, 'Үч арабанын жарышы', [line(440, 6, 440, 240, '8 6'), r.cars.map((c, i) => line(10, 78 + i * 80, 470, 78 + i * 80) + cart(54 + 346 * (acc(c) / best) * (k / T) ** 2, 78 + i * 80, 70, FILL[i], String(i + 1)))]);
    };
    const paint = () => stage.querySelectorAll('.opt').forEach((b) => {
      const i = +b.dataset.i, place = order.indexOf(i);
      b.innerHTML = `<b>${place < 0 ? '—' : `${place + 1}-орун`}</b> · ${i + 1}-араба<br>${r.cars[i][3]}`;
      b.setAttribute('aria-pressed', place >= 0);
    });
    onPick(stage, '.opt', (b) => { const i = +b.dataset.i; order = order.includes(i) ? order.filter((x) => x !== i) : [...order, i]; paint(); });
    stage.querySelector('[data-ok]').onclick = () => {
      if (order.length < 3) return miss('Адегенде үч арабага тең орун бер.');
      return film(stage, T, draw, () => {
        const a = r.cars.map(acc);
        if (a[order[0]] > a[order[1]] && a[order[1]] > a[order[2]]) return win(r.cars.map((c, i) => `${i + 1}-араба: ${c[2] ? `(${c[0]} − ${c[2]})` : c[0]} : ${c[1]} = ${num(a[i])} м/с²`).join('; ') + '.');
        order = [];
        paint();
        return miss(`Жарыш башкача бүттү. ${r.hint}`);
      });
    };
    draw(0);
    paint();
  },
};

const MAX = 40; // ылдамдык чектегич, м/с
const SPAN = 20; // графиктин туурасы, с

export const lab = {
  title: 'газ жана тормоз',
  goal: 'Сен айдоочусуң. Күч оң болсо — газ, терс болсо — тормоз. Күчтү нөл кылсаң эмне болот? Ылдамдыктын графигин байка.',
  model: {
    h: 290, live: true, label: 'Жолдогу машина жана анын ылдамдыгынын графиги',
    params: [
      { k: 'F', label: 'Күч', min: -8, max: 8, value: 0, unit: 'кН' },
      { k: 'm', label: 'Масса', options: [[1, '1 т — бош'], [2, '2 т — жүктүү'], [4, '4 т — оор жүк']], value: 2 },
    ],
    mem: () => ({ last: 0, t: 0, v: 0, s: 0, log: [[0, 0]] }),
    actions: [{ label: () => '↺ Башынан', run: (p, m, time) => Object.assign(m, { last: time, t: 0, v: 0, s: 0, log: [[0, 0]] }) }],
    draw(p, time, m) {
      const dt = time - m.last;
      m.last = time;
      if (dt > 0) {
        m.t += dt;
        const v = Math.max(0, Math.min(MAX, m.v + (p.F / p.m) * dt));
        m.s += ((m.v + v) / 2) * dt;
        m.v = v;
        m.log.push([m.t, v]);
        while (m.log.length > 2 && m.log[1][0] < m.t - SPAN) m.log.shift();
      }
      const t0 = Math.max(0, m.t - SPAN);
      const X = (s) => 50 + ((s - t0) / SPAN) * 410, V = (v) => 266 - (v / MAX) * 130;
      return line(0, 96, 480, 96) + row(5, (i) => `<rect x="${wrap(i * 110 - m.s * 12, 550) - 60}" y="104" width="50" height="5" stroke="none" fill="currentColor"/>`)
        + path('M180 84 v-24 l26 -4 l18 -24 h50 l22 24 l26 6 v22 Z', [0, Y, B, 0, P][p.m]) + circ(212, 85, 12, W) + circ(292, 85, 12, W) + (p.F ? arrow(p.F > 0 ? 326 : 174, 62, p.F > 0 ? 336 + p.F * 10 : 164 + p.F * 10, 62) : '')
        + line(50, 266, 464, 266) + line(50, 266, 50, 128) + t(40, 124, 'v, м/с', 'currentColor', 15) + t(460, 284, 't', 'currentColor', 15)
        + [10, 20, 30, 40].map((v) => line(50, V(v), 460, V(v), '2 8') + t(44, V(v) + 5, v, 'currentColor', 14, 'end')).join('')
        + `<path d="M${m.log.map(([s, v]) => `${X(Math.max(t0, s)).toFixed(1)} ${V(v).toFixed(1)}`).join(' L')}" style="stroke:${R}" stroke-width="3.5"/>`;
    },
    out: (p, time, m) => [['Ылдамдануу a = F / m', `${num(p.F / p.m, 2)} м/с²`], ['Ылдамдык', `${num(m.v)} м/с`], ['Убакыт', `${num(m.t)} с`]],
    note: (p) => (p.F === 0 ? 'Күч 0: ылдамдануу да 0. Машина <b>токтобойт</b> — ылдамдыгын сактайт.' : p.F > 0 ? 'Ылдамдык ар бир секундда ылдамдануунун санына өсөт.' : 'Күч кыймылга каршы: ылдамдык азаят.') + ` <small>Сүрүлүү эске алынган жок, ылдамдык ${MAX} м/стен ашпайт, токтогон машина артка кетпейт.</small>`,
  },
  tasks: [
    { num: 'Массасы 2 т машинага 6 кН күч аракет этет. Ылдамдануусу канча?', a: 3, u: 'м/с²', h: '6 кН = 6000 Н, 2 т = 2000 кг.', e: '6000 : 2000 = 3 м/с².' },
    { num: 'Ошол эле 6 кН күч менен массасы 4 т машина 30 м/ске канча секундда жетет?', a: 20, u: 'с', h: 'Массаны 4 т кылып, башынан башта да, графикти кара. Же a = 6000 : 4000.', e: 'a = 1,5 м/с²; 30 : 1,5 = 20 с.' },
  ],
};
