/* 48-сабак. Оюн: белгилүү таякчаларды жакындатып, шарлардын зарядын аныктоо. Тажрыйба: сүртүү жана электроскоп. */
import { B, C, D, P, R, W, Y, arrow, ball, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { film } from './_move.js';
import { OK, onOk, panel } from './_kit.js';

const SIGN = { '+': [P, 'оң'], '−': [B, 'терс'], 0: [W, 'нейтралдуу'] };
/* Тартылуу = 1, түртүлүү = −1. Нейтралдуу шар ар кандай таякчага тартылат. */
const act = (rod, q) => (q === '0' ? 1 : rod === q ? -1 : 1);
/* balls — чыныгы заряддар; rods — колдо бар таякчалар */
const ROUNDS = [
  { q: 'Шарлардын бири <b>оң</b>, бири <b>терс</b> заряддалган. Кайсынысы кандай?', balls: ['−', '+'], rods: ['+'], set: ['+', '−'], why: 'Бирдей белгилер түртүлөт, ар башкалары тартылат.' },
  { q: 'Эми шарлардын арасында <b>нейтралдуу</b> да болушу мүмкүн. Эки таякчаны тең колдон.', balls: ['0', '−'], rods: ['+', '−'], set: ['+', '−', '0'], why: 'Нейтралдуу шар эки таякчага тең тартылат: анын ичиндеги заряддар бир аз жылат.' },
  { q: 'Үч шар, эки таякча. Тартылуу жетишсиз далил экенин эсте!', balls: ['+', '0', '−'], rods: ['+', '−'], set: ['+', '−', '0'], why: 'Түртүлүү гана «бул заряддалган жана белгиси ушундай» деп так айтат.' },
  { q: 'Үч шар, бирок колдо <b>терс</b> таякча гана. Нейтралдуу шар бирөө гана экени белгилүү жана ал — <b>ортосундагысы</b>.', balls: ['−', '0', '+'], rods: ['−'], set: ['+', '−', '0'], why: 'Терс таякча сол шарды түрттү — ал терс. Оң шарды тартты, ал нейтралдуу эмес, демек оң.' },
];

export const game = {
  title: 'Заряд детективи',
  rule: 'Таякчаны танда, анан аны жакындата турган шарды бас. Кыймылын байкап, ар бир шардын <b>зарядын</b> астындагы баскычтан кой.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const n = r.balls.length;
    const X = (i) => 480 * ((i + 0.5) / n);
    const mine = r.balls.map(() => null);
    let rod = r.rods[0];
    const pic = panel(stage, r.q, `<p style="margin:14px 0 6px">Таякча:</p><div class="chips">${r.rods.map((x) => `<button class="chip" data-rod="${x}" aria-pressed="${x === rod}">${SIGN[x][1]} таякча (${x})</button>`).join('')}</div>${r.balls.map((_, i) => `<p style="margin:14px 0 6px"><b>${i + 1}-шар</b></p><div class="chips">${r.set.map((x) => `<button class="chip" data-b="${i}" data-q="${x}" aria-pressed="false">${SIGN[x][1]}</button>`).join('')}</div>`).join('')}${OK()}`);
    const paint = (who = -1, k = 0, shown = false) => {
      pic.innerHTML = scene(210, 'Жипке илинген шарлар', [line(10, 14, 470, 14), r.balls.map((q, i) => {
        const d = i === who ? -act(rod, q) * 30 * k : 0; // таякча сол жактан келет
        const x = X(i) + d, y = 128 - Math.abs(d) * 0.12;
        return `<g class="hot" tabindex="0" role="button" data-i="${i}" aria-label="${i + 1}-шарга таякчаны жакындатуу"><rect x="${X(i) - 60}" y="40" width="120" height="150" fill="transparent" stroke="none"/>${line(X(i), 14, x, y - 20)}${ball(x, y, 20, shown ? SIGN[q][0] : Y, shown ? (q === '0' ? '0' : q) : i + 1, 20)}</g>${i === who ? `<g transform="translate(${X(i) - 120 + 34 * Math.min(1, k * 2)} ${y - 8})">${box(0, 0, 44, 15, SIGN[rod][0], 7)}${t(22, 13, rod, D, 17)}</g>` : ''}`;
      }), who >= 0 && k === 1 ? t(X(who), 186, act(rod, r.balls[who]) > 0 ? 'тартылды' : 'түртүлдү', R, 18) : ''], 'group');
      onPick(pic, '.hot', (b) => { const i = +b.dataset.i; film(stage, 0.7, (s) => paint(i, s / 0.7), () => paint(i, 1)); });
    };
    onPick(stage, '[data-rod]', (b) => { rod = b.dataset.rod; stage.querySelectorAll('[data-rod]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    onPick(stage, '[data-q]', (b) => { mine[+b.dataset.b] = b.dataset.q; stage.querySelectorAll(`[data-b="${b.dataset.b}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    onOk(stage, () => {
      if (mine.includes(null)) return miss('Ар бир шарга жооп кой. Билбесең, таякчаны жакындатып көр.');
      const bad = mine.findIndex((q, i) => q !== r.balls[i]);
      if (bad >= 0) return miss(`${bad + 1}-шарды кайра сына. Түртүлсө — белгилери бирдей, тартылса — ар башка же шар нейтралдуу.`);
      paint(-1, 0, true);
      return win(r.why);
    });
    paint();
  },
};

const PAIR = [['Айнек таякча + жибек', 1], ['Эбонит таякча + жүн', -1]];
export const lab = {
  title: 'сүртүү жана электроскоп',
  goal: 'Таякчаны сүрт да, электроскопко тийгиз. Жалбыракчалар эмнеге ажырайт? Электрондор кайдан кайда өттү?',
  model: {
    h: 270, label: 'Сүртүлгөн таякча жана электроскоп',
    params: [{ k: 'p', label: 'Жуп', options: PAIR.map(([n], i) => [i, n]), value: 0 }],
    mem: () => ({ n: 0, q: 0 }),
    onParam: (m) => { m.n = 0; m.q = 0; },
    actions: [
      { label: () => '⇄ Сүртүү', run: (p, m) => { m.n = Math.min(6, m.n + 1); } },
      { label: () => 'Электроскопко тийгизүү', run: (p, m) => { const all = m.q + m.n; m.q = Math.ceil(all / 2); m.n = all - m.q; } },
      { label: () => '⏚ Жерге туташтыруу', run: (p, m) => { m.q = 0; } },
    ],
    draw(p, time, m) {
      const s = PAIR[p.p][1] > 0 ? '+' : '−', o = s === '+' ? '−' : '+';
      const a = (Math.min(8, m.q) * 5 * Math.PI) / 180;
      const marks = (x, y, n, c, dx = 24) => row(n, (i) => t(x + i * dx, y, c, c === '+' ? R : '#2563c9', 23));
      return box(30, 50, 190, 28, p.p ? D : '#cfe8fb', 13) + `<g style="color:${p.p ? '#fff' : D}">${row(m.n, (i) => t(52 + i * 28, 72, s, p.p ? '#9cc8ff' : '#c1121f', 24))}</g>` + path('M40 110 q90 -20 170 4 q10 40 -20 60 q-80 16 -150 -6 q-14 -30 0 -58', p.p ? '#e8dcc0' : P) + marks(66, 152, m.n + m.q ? Math.min(6, m.n + m.q) : 0, o) + t(125, 200, p.p ? 'жүн' : 'жибек', 'currentColor', 16) + t(125, 36, p.p ? 'эбонит таякча' : 'айнек таякча', 'currentColor', 16)
        + path('M310 110 h120 v120 h-120 Z', C) + circ(370, 56, 14, '#9aa3b5') + line(370, 70, 370, 160) + line(370, 160, 370 - Math.sin(a) * 54, 160 + Math.cos(a) * 54) + line(370, 160, 370 + Math.sin(a) * 54, 160 + Math.cos(a) * 54) + (m.q ? t(346, 190 - a * 20, s, R, 20) + t(394, 190 - a * 20, s, R, 20) + t(398, 62, s, R, 22) : '') + t(370, 254, 'электроскоп', 'currentColor', 16) + (m.n ? arrow(...(p.p ? [226, 130, 236, 84] : [236, 84, 226, 130])) + t(246, 112, 'e⁻', 'currentColor', 18, 'start') : '');
    },
    out: (p, time, m) => [['Таякчанын заряды', m.n ? `${PAIR[p.p][1] > 0 ? '+' : '−'}${m.n} бирдик` : '0'], ['Электроскоптун заряды', m.q ? `${PAIR[p.p][1] > 0 ? '+' : '−'}${m.q} бирдик` : '0'], ['Жалбыракчалардын бурчу', `${num(Math.min(8, m.q) * 10)}°`]],
    note: (p) => (PAIR[p.p][1] > 0 ? 'Айнек электрондорун жибекке берет: айнек <b>оң</b>, жибек <b>терс</b> заряддалат.' : 'Эбонит жүндөн электрон алат: эбонит <b>терс</b>, жүн <b>оң</b> заряддалат.') + ' Жалбыракчаларга бирдей заряд өтүп, алар түртүлөт. Бирдиктер шарттуу.',
  },
  tasks: [
    { sort: 'Сүрткөндөн кийин заряды кандай?', g: { 'Оң': ['айнек таякча', 'жүн'], 'Терс': ['жибек', 'эбонит таякча'] }, h: 'Эки жупту тең моделде сүртүп, белгилерин кара.' },
    { num: 'Сүртүүдө айнектен 5 миллиард электрон жибекке өттү. Айнекте канча миллиард оң заряд «ашык» калды?', a: 5, u: 'млрд', h: 'Заряд жоголбойт: канча кетсе, ошончо жетишпейт.', e: 'Ошончо эле: 5 миллиард. Жалпы заряд мурдагыдай нөл.' },
  ],
};
