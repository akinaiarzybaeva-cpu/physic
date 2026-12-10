/* 17-сабак. Оюн: робот-курьерди торчодо айдап, берилген жол менен которулушту түзүү. Тажрыйба: эки бөлүктүү жол. */
import { G, P, R, Y, arrow, ball, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

const COLS = 10, ROWS = 7, U = 44;
const DIRS = { up: ['↑', 0, -1, 'Түндүккө'], left: ['←', -1, 0, 'Батышка'], right: ['→', 1, 0, 'Чыгышка'], down: ['↓', 0, 1, 'Түштүккө'] };
/* s — жол, S — которулуштун узундугу, to — белгилүү бир багыт [dx, dy] (милдеттүү эмес) */
const ROUNDS = [
  { q: 'Роботтун жолу да, которулушунун узундугу да <b>6 м</b> болсун.', s: 6, S: 6, hint: 'Качан жол менен которулуш барабар? Бурулбай жүргөндө.', why: 'Түз сызыкта бир багытта жүргөндө s = |S|.' },
  { q: 'Жолу <b>8 м</b>, которулушу <b>0</b> болсун.', s: 8, S: 0, hint: 'Которулуш нөл болуш үчүн робот кайда токтошу керек?', why: 'Робот баштаган жерине кайтты: которулуш 0, жол 8 м.' },
  { q: 'Жолу <b>7 м</b>, которулушунун узундугу <b>5 м</b> болсун.', s: 7, S: 5, hint: 'Бир жолу бурул. 3 · 3 + 4 · 4 = 25 = 5 · 5 экенин эсте.', why: '3 + 4 = 7 м, ал эми 3 · 3 + 4 · 4 = 25 = 5 · 5.' },
  { q: 'Робот <b>чыгышка 4 м</b> которулсун, бирок жолу <b>10 м</b> болсун.', s: 10, S: 4, to: [4, 0], hint: 'Чыгышка 4 м — түз жол. Калган 6 метр айланып өтүүгө кетсин: канча түндүккө чыксаң, ошончо түштүккө түш.', why: 'Мисалы: 3 м түндүккө, 4 м чыгышка, 3 м түштүккө. 3 + 4 + 3 = 10 м.' },
  { q: 'Эми эң татаалы: жолу <b>9 м</b>, которулушунун узундугу <b>5 м</b>.', s: 9, S: 5, hint: 'Которулушу 5 м болгон жолду эсте, анан ага 2 же 4 метрлик «барып-келүүнү» кош.', why: 'Бир эле которулушка ар кандай жол менен жетсе болот. Жол дайыма ≥ которулуш.' },
];
const pt = ([x, y]) => [20 + x * U, 22 + y * U];

export const game = {
  title: 'Робот-курьер',
  rule: 'Роботту багыт баскычтары менен жүргүз: бир кадам — 1 м. Берилген жолду жана которулушту түзгөндө «Текшерүүнү» бас.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    let way = [[3, 3]];
    stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div><div class="chips nums" style="margin-top:14px">${Object.entries(DIRS).map(([k, d]) => `<button class="chip" data-d="${k}" aria-label="${d[3]}">${d[0]}</button>`).join('')}<button class="chip" data-back>↶ Кайтаруу</button><button class="chip" data-clear>Башынан</button></div><button class="btn y" data-ok style="margin-top:14px">Текшерүү</button>`;
    const paint = (shown) => {
      const [a, b] = [pt(way[0]), pt(way.at(-1))];
      stage.querySelector('[data-pic]').innerHTML = scene(ROWS * U, `Робот ${way.length - 1} кадам жасады`, [
        `<g stroke-opacity=".22" stroke-width="1.5">${row(COLS + 1, (i) => line(20 + i * U, 0, 20 + i * U, ROWS * U))}${row(ROWS, (i) => line(0, 22 + i * U, 480, 22 + i * U))}</g>`,
        path('M' + way.map((p) => pt(p).join(' ')).join(' L')), circ(...a, 8, G), shown && a.join() !== b.join() ? arrow(...a, ...b) : '',
        box(b[0] - 14, b[1] - 13, 28, 26, Y, 7), `<path d="M${b[0] - 6} ${b[1] - 3} v2 M${b[0] + 6} ${b[1] - 3} v2 M${b[0] - 5} ${b[1] + 6} h10" stroke="#1d2b4f"/>`,
        t(474, 18, 'түндүк ↑', 'currentColor', 15, 'end')]);
    };
    onPick(stage, '[data-d]', (b) => {
      const [, dx, dy] = DIRS[b.dataset.d];
      const [x, y] = [way.at(-1)[0] + dx, way.at(-1)[1] + dy];
      if (x < 0 || y < 0 || x > COLS || y >= ROWS || way.length > 16) return;
      way.push([x, y]);
      paint(false);
    });
    stage.querySelector('[data-back]').onclick = () => { if (way.length > 1) way.pop(); paint(false); };
    stage.querySelector('[data-clear]').onclick = () => { way = [way[0]]; paint(false); };
    stage.querySelector('[data-ok]').onclick = () => {
      const s = way.length - 1;
      const [dx, dy] = [way.at(-1)[0] - way[0][0], way[0][1] - way.at(-1)[1]];
      const S = Math.hypot(dx, dy);
      paint(true);
      if (s !== r.s || Math.abs(S - r.S) > 1e-9) return miss(`Сенин жолуң ${s} м, которулушуң ${num(S)} м. ${r.hint}`);
      if (r.to && (dx !== r.to[0] || dy !== r.to[1])) return miss('Узундуктары туура, бирок которулуш чыгышка багытталган эмес.');
      return win(r.why);
    };
    paint(false);
  },
};

const K = 20; // 1 м = 20 px
const trip = (p) => {
  const a = (p.w * Math.PI) / 180;
  const dx = p.a + p.b * Math.round(Math.cos(a)), dy = p.b * Math.round(Math.sin(a));
  return { dx, dy, s: p.a + p.b, S: Math.hypot(dx, dy) };
};

export const lab = {
  title: 'жолду ий, которулушту кара',
  goal: 'Адегенде a метр, анан b метр бас. Бурулууну өзгөртсөң, жол өзгөрөбү? Которулушчу?',
  model: {
    h: 264, live: true, label: 'Эки бөлүктөн турган жол жана которулуш',
    params: [
      { k: 'a', label: '1-бөлүк a', min: 0, max: 10, value: 8, unit: 'м' },
      { k: 'b', label: '2-бөлүк b', min: 0, max: 10, value: 6, unit: 'м' },
      { k: 'w', label: 'Бурулуу', options: [[0, 'түз кетти'], [90, 'солго бурулду (90°)'], [180, 'артка кайтты (180°)']], value: 90 },
    ],
    draw(p, time) {
      const o = trip(p);
      const back = p.w === 180;
      const x0 = back ? 240 : 40, y0 = 232;
      const xa = x0 + p.a * K;
      const xb = x0 + o.dx * K, yb = back ? y0 - 12 : y0 - o.dy * K;
      const k = Math.min(o.s, (time * 3) % (o.s + 3)); // басып бараткан киши
      const part = p.b ? Math.max(0, k - p.a) / p.b : 0;
      const q = k <= p.a ? [x0 + k * K, y0] : [xa + (xb - xa) * part, back ? yb : y0 + (yb - y0) * part];
      const up = p.w === 90 ? 0 : 34; // түз жолдо которулуштун жебеси өзүнчө сапта
      return `<g stroke-opacity=".18" stroke-width="1">${row(23, (i) => line(20 + i * K, 10, 20 + i * K, 252))}${row(12, (i) => line(10, 12 + i * K, 470, 12 + i * K))}</g>`
        + `<g stroke-width="4">${path(`M${x0} ${y0} H${xa} ${back ? `V${yb}` : ''} L${xb} ${yb}`)}</g>`
        + (o.S ? arrow(x0, y0 - up, xb, (p.w === 90 ? yb : y0) - up) : '')
        + circ(x0, y0, 7, G) + circ(xb, yb, 7, P) + ball(...q, 9, Y);
    },
    out: (p) => { const o = trip(p); return [['Жол s = a + b', `${o.s} м`], ['Которулуш |S|', `${num(o.S, 2)} м`], ['Айырмасы', `${num(o.s - o.S, 2)} м`]]; },
    note: (p) => (p.w === 0 ? 'Бир багытта түз жүрдүң: которулуш жолго <b>барабар</b>.' : p.w === 90 ? 'Тик бурчтуу үч бурчтук: S · S = a · a + b · b.' : 'Артка кайттың: которулуш — a менен b нын <b>айырмасы</b>.'),
  },
  tasks: [
    { num: 'a = 6 м, b = 8 м, солго 90° бурулуу. Которулуштун узундугу канча?', a: 10, u: 'м', h: 'Слайдерлерди кой да, «Которулуш» көрсөтүүсүн оку. Анан 6 · 6 + 8 · 8 менен текшер.', e: '36 + 64 = 100 = 10 · 10.' },
    { num: 'a = 10 м болсун, анан артка кайт. Которулуш нөл болуш үчүн b канча болушу керек?', a: 10, u: 'м', h: 'Баштаган жериңе жетүү үчүн канча артка басуу керек?', e: '10 − 10 = 0. Жолу болсо 20 м.' },
  ],
};
