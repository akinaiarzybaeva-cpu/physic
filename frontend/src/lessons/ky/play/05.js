/* 5-сабак. Оюн: барабар чоңдуктардын жубун эстеп табуу. Тажрыйба: бирдик лупасы. */
import { R, W, circ, line, path, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { shuffle } from '../../../core/practice.js';
import { num } from '../../../core/board.js';

const LEVELS = [
  { name: 'Узундук', pairs: [['2 км', '2000 м'], ['3 м', '300 см'], ['5 см', '50 мм'], ['0,4 м', '40 см']], hint: '1 км = 1000 м, 1 м = 100 см, 1 см = 10 мм' },
  { name: 'Масса', pairs: [['2 кг', '2000 г'], ['0,5 кг', '500 г'], ['3 т', '3000 кг'], ['0,05 кг', '50 г']], hint: '1 т = 1000 кг, 1 кг = 1000 г' },
  { name: 'Убакыт', pairs: [['2 саат', '7200 с'], ['5 мин', '300 с'], ['0,5 саат', '30 мин'], ['1 сутка', '24 саат']], hint: '1 саат = 60 мин = 3600 с, 1 мин = 60 с' },
];

export const game = {
  title: 'Барабар жуптар',
  rule: 'Карталар жабык. Экиден ачып, <b>бирдей чоңдукту</b> көрсөткөн жупту тап. Жаңы картаны ачып көрүү — ката эмес, бирок мурун көргөн картаң туура келбесе, ката эсептелет.',
  rounds: LEVELS,
  play({ stage, win, miss, say }, level) {
    const cards = shuffle(level.pairs.flatMap((p, i) => p.map((text) => ({ i, text, seen: false, done: false }))));
    stage.innerHTML = `<p class="q">${level.name}: 4 жупту тап</p><div class="cards">${cards.map((_, k) => `<button class="opt" data-k="${k}"></button>`).join('')}</div>`;
    const btns = [...stage.querySelectorAll('.opt')];
    let open = [];
    let left = level.pairs.length;
    const paint = () => btns.forEach((b, k) => {
      const c = cards[k];
      const up = c.done || open.includes(k);
      b.textContent = up ? c.text : '?';
      b.classList.toggle('up', up);
      b.classList.toggle('good', c.done);
      b.setAttribute('aria-label', up ? c.text : `${k + 1}-карта, жабык`);
      b.setAttribute('aria-disabled', c.done);
    });
    onPick(stage, '.opt', (b) => {
      const k = +b.dataset.k;
      if (cards[k].done || (open.length === 1 && open[0] === k)) return;
      if (open.length === 2) open = []; // мурунку туура келбеген жуп жабылат
      const known = cards[k].seen;
      cards[k].seen = true;
      open.push(k);
      if (open.length < 2) return paint();
      const [a, c] = open.map((x) => cards[x]);
      if (a.i === c.i) {
        a.done = c.done = true;
        open = [];
        left--;
        paint();
        return left ? say(`<b>${a.text} = ${c.text}</b>. Дагы ${left} жуп калды.`) : win(`Баары табылды. Эсте: ${level.hint}.`);
      }
      paint();
      const text = `${a.text} менен ${c.text} барабар эмес. Эсте: ${level.hint}.`;
      return known ? miss(text) : say(text);
    });
    paint();
  },
};

/* Бирдиктер: [аты, түрү, СИ бирдигиндеги мааниси] */
const UNITS = [['мм', 0, 0.001], ['см', 0, 0.01], ['м', 0, 1], ['км', 0, 1000], ['г', 1, 0.001], ['кг', 1, 1], ['т', 1, 1000], ['с', 2, 1], ['мин', 2, 60], ['саат', 2, 3600]];
/* Логарифмдик шкала: [эң кичинеси (10-даража), эң чоңу, СИ бирдиги, белгилүү мисалдар] */
const AXES = [
  [-3, 5, 'м', [[0.005, 'кумурска'], [0.18, 'калем'], [2, 'эшик'], [60, 'терек'], [7439, 'Жеңиш чокусу']]],
  [-3, 5, 'кг', [[0.005, 'барак'], [0.18, 'алма'], [4, 'мышык'], [400, 'ат'], [10000, 'автобус']]],
  [0, 6, 'с', [[1, 'жүрөк согушу'], [45, 'жүгүрүү'], [2700, 'сабак'], [86400, 'бир сутка']]],
];
const si = (p) => p.v * UNITS[p.u][2];

export const lab = {
  title: 'бирдик лупасы',
  goal: 'Бир эле чоңдукту ар башка бирдик менен көр. Чоңдук өзгөрбөйт — анын <b>сан мааниси</b> гана бирдикке жараша өзгөрөт.',
  model: {
    h: 210, label: 'Чоңдукту белгилүү нерселер менен салыштырган шкала',
    params: [
      { k: 'v', label: 'Сан', min: 1, max: 100, value: 36, unit: '' },
      { k: 'u', label: 'Бирдик', options: UNITS.map(([n], i) => [i, n]), value: 1 },
    ],
    draw(p) {
      const [lo, hi, unit, marks] = AXES[UNITS[p.u][1]];
      const x = (v) => 30 + ((Math.log10(v) - lo) / (hi - lo)) * 420;
      let s = line(20, 110, 460, 110) + t(456, 152, unit, 'currentColor', 15);
      for (let e = lo; e <= hi; e++) s += line(x(10 ** e), 104, x(10 ** e), 116) + ((e - lo) % 2 === 0 && e < hi ? t(x(10 ** e), 134, num(10 ** e, 3), 'currentColor', 13) : '');
      s += marks.map(([v, name], i) => line(x(v), 110, x(v), i % 2 ? 168 : 60, '3 4') + t(Math.min(420, Math.max(44, x(v))), i % 2 ? 186 : 52, name, 'currentColor', 15)).join('');
      const c = x(si(p));
      return s + path(`M${c} 106 l-9 -16 h18 Z`, R) + circ(c, 110, 5, W) + t(Math.min(400, Math.max(70, c)), 24, `${num(p.v)} ${UNITS[p.u][0]}`, R, 20);
    },
    out: (p) => UNITS.filter((u) => u[1] === UNITS[p.u][1]).map(([name, , k]) => [name === AXES[UNITS[p.u][1]][2] ? `${name} (СИ)` : name, num(si(p) / k, 6)]),
    note: () => 'Шкаланын ар бир бөлүгү мурункусунан 10 эсе чоң. Чоңдукту тааныш нерсе менен салыштырсаң, жооптун чындыкка жакындыгын дароо көрөсүң.',
  },
  tasks: [
    { num: '75 мүнөт канча секунд?', a: 4500, u: 'с', h: 'Санды 75ке, бирдикти «мин» деген жазууга кой.', e: '75 · 60 = 4500 с.' },
    { num: '36 см канча метр?', a: 0.36, u: 'м', h: 'Кичине бирдиктен чоңго өтсөк, сан маани азаят.', e: '36 : 100 = 0,36 м.' },
  ],
};
