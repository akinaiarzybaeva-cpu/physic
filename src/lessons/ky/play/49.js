/* 49-сабак. Оюн: заряддарды коюп, электр талаасы менен шарды дарбазага киргизүү. Тажрыйба: эки заряддын талаасынын жебелери. */
import { B, D, G, P, R, Y, arrow, ball, box, circ, path, row, t } from '../../art.js';
import { mountBoard, num } from '../../../core/board.js';
import { art, film } from './_move.js';
import { OK, onOk, panel } from './_kit.js';

/* Заряддар коюла турган орундар (торчонун чекиттери) */
const SPOT = { a: [140, 40], b: [240, 40], c: [340, 40], d: [140, 210], e: [240, 210], f: [340, 210] };
const K = 400000; // күчтүн масштабы, px³/с²
/* Оң шар (30, y) чекитинен v ылдамдык менен оңго учат. q — берилген заряддар, goal — дарбазанын ортосу, wall — тосмо [x, y, бийиктик] */
const ROUNDS = [
  { q: 'Шар оң заряддалган. Аны <b>жогорку</b> дарбазага буруп жибер.', y: 125, q1: ['−'], goal: 60, v: 190, why: 'Терс заряд оң шарды өзүнө тартты.' },
  { q: 'Эми колуңда <b>оң</b> заряд гана. Дарбаза дагы эле <b>жогоруда</b>.', y: 125, q1: ['+'], goal: 60, v: 190, why: 'Бирдей белгилер түртүлөт: шарды астынан түртүү керек эле.' },
  { q: '<b>Төмөнкү</b> дарбазага! Эки зарядды тең колдон.', y: 125, q1: ['+', '−'], goal: 212, v: 190, why: 'Үстүнөн оң заряд түртүп, астынан терс заряд тартып, талаалар бири-бирин күчөттү.' },
];
const R0 = 24;
export function fly(r, at) {
  const qs = [...at].map(([id, z]) => [...SPOT[z], r.q1[+id] === '+' ? 1 : -1]);
  let x = 30, y = r.y, vx = r.v, vy = 0;
  const way = [[x, y]];
  const dt = 0.005;
  for (let i = 0; i < 1600; i++) {
    for (const [a, b, q] of qs) {
      const dx = x - a, dy = y - b, d = Math.hypot(dx, dy);
      if (d < R0) return { way, hit: true };
      vx += ((q * K) / d ** 3) * dx * dt;
      vy += ((q * K) / d ** 3) * dy * dt;
    }
    x += vx * dt;
    y += vy * dt;
    if (i % 3 === 0) way.push([x, y]);
    if (x >= 440) { way.push([x, y]); return { way, y, goal: Math.abs(y - r.goal) <= 30 }; }
    if (x < 5 || y < 0 || y > 250) return { way, out: true };
  }
  return { way, out: true };
}
const field = (r, way, i) => art(`<g stroke-dasharray="3 5" stroke-opacity=".6">${Object.values(SPOT).map(([x, y]) => circ(x, y, 23, 'none')).join('')}</g>`, box(440, r.goal - 32, 34, 64, G, 4), t(457, r.goal + 6, '⚑', D, 20), way ? path(`M${way.slice(0, i + 1).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')}`, 'none', R) : arrow(44, r.y, 92, r.y), ball(...(way ? way[i] : [30, r.y]), 11, Y, '+', 17));

export const game = {
  title: 'Электр хоккейи',
  rule: 'Заряддарды үзүк тегеректерге сүйрөп кой же бас (ар бир басканда кийинки орунга өтөт). «Учуруу» басканда оң заряддуу шар алардын <b>талаасында</b> бурулат.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pic = panel(stage, r.q, OK('▶ Учуруу'));
    let show = null;
    const b = mountBoard(pic, {
      h: 320, label: 'Электр талаасынын аянтчасы',
      tokens: r.q1.map((q, i) => ({ id: String(i), name: q === '+' ? 'оң заряд' : 'терс заряд', svg: `<circle r="22" fill="${q === '+' ? P : B}" stroke="${D}" stroke-width="2"/><text y="9" text-anchor="middle" font-size="28" font-weight="700" fill="${D}">${q}</text>` })),
      home: (k, i) => [200 + i * 80, 288],
      zones: Object.entries(SPOT).map(([id, [x, y]]) => ({ id, x: x - 48, y: y - 40, w: 96, h: 80, max: 1 })),
      place: (z) => SPOT[z],
      draw: () => field(r, show?.way, show?.i) + art(`<g stroke-opacity=".4">${path('M0 250 H480')}</g>`),
      onChange: () => { if (show) { show = null; b.refresh(); } },
    });
    onOk(stage, () => {
      if (b.at.size < r.q1.length) { miss('Бардык заряддарды аянтчага кой.'); return; }
      const f = fly(r, b.at);
      show = { way: f.way, i: 0 };
      film(stage, 1.5, (s) => { show.i = Math.round((s / 1.5) * (f.way.length - 1)); b.refresh(); }, () => {
        if (f.goal) { pic.inert = true; win(r.why); } else miss(f.hit ? 'Шар терс зарядга жабышып калды: өтө күчтүү тартылды. Зарядды башка жерге кой.' : f.out ? 'Шар аянтчадан чыгып кетти. Талаа аны өтө катуу бурду.' : `Шар дарбазадан ${f.y < r.goal ? 'жогору' : 'төмөн'} өттү. Оң заряд аны түртөт, терс заряд тартат — кайсы жактан таасир эткени жакшы?`);
      });
    });
  },
};

const SG = [[1, '+'], [-1, '−'], [0, 'жок']];
export const lab = {
  title: 'талааны көрүнүктүү кылабыз',
  goal: 'Ар бир жебе ошол жердеги <b>оң</b> сыноо заряды кайда түртүлөрүн көрсөтөт. Заряддардын белгисин жана аралыгын өзгөрт.',
  model: {
    h: 270, label: 'Эки заряддын электр талаасы',
    params: [
      { k: 'a', label: 'Сол заряд', options: SG.map(([v, n]) => [v, n]), value: 1 },
      { k: 'b', label: 'Оң жактагы', options: SG.map(([v, n]) => [v, n]), value: -1 },
      { k: 'd', label: 'Аралык', min: 4, max: 24, step: 4, value: 16, unit: 'см' },
    ],
    draw(p) {
      const Q = [[240 - p.d * 6, 135, p.a], [240 + p.d * 6, 135, p.b]].filter((q) => q[2]);
      const E = (x, y) => Q.reduce((s, [a, b, q]) => { const dx = x - a, dy = y - b, d = Math.hypot(dx, dy); return [s[0] + (q * dx) / d ** 3, s[1] + (q * dy) / d ** 3]; }, [0, 0]);
      const cells = row(13 * 7, (i) => {
        const x = 18 + (i % 13) * 37, y = 22 + Math.floor(i / 13) * 37.6;
        if (Q.some(([a, b]) => Math.hypot(x - a, y - b) < 26)) return '';
        const [ex, ey] = E(x, y), e = Math.hypot(ex, ey);
        if (e < 1e-7) return circ(x, y, 1.5, 'none');
        const L = 12, k = Math.min(1, Math.max(0.14, e * 5200));
        return `<g opacity="${k.toFixed(2)}" transform="translate(${x} ${y.toFixed(1)}) rotate(${((Math.atan2(ey, ex) * 180) / Math.PI).toFixed(0)})">${path(`M${-L} 0 H${L} m-6 -5 l6 5 l-6 5`)}</g>`;
      });
      return cells + Q.map(([x, y, q]) => ball(x, y, 20, q > 0 ? P : B, q > 0 ? '+' : '−', 26)).join('');
    },
    out: (p) => { const f = p.a * p.b; return [['Өз ара аракет', f ? (f > 0 ? 'түртүлөт' : 'тартылат') : 'жок'], ['Күч (16 смде — 1)', f ? `${num((16 / p.d) ** 2, 2)}` : '0']]; },
    note: (p) => (!p.a && !p.b ? 'Заряд жок — талаа да жок.' : 'Жебе канчалык коюу болсо, талаа ошончолук күчтүү. Жебелер <b>плюстан чыгып, минуска кирет</b>. Аралык 2 эсе кыскарса, күч 4 эсе өсөт.'),
  },
  tasks: [
    { num: 'Аралык 16 смден 8 смге кыскарды. Күч канча эсе өсөт?', a: 4, u: 'эсе', h: 'Эки маанини моделден салыштыр.', e: '2 · 2 = 4 эсе.' },
    { sort: 'Бул заряддар кандай аракеттенишет?', g: { 'Тартылат': ['+ жана −', '− жана +'], 'Түртүлөт': ['+ жана +', '− жана −'] }, h: 'Моделде төрт жупту тең сынап көр.' },
  ],
};
