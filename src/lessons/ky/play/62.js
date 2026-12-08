/* 62-сабак. Оюн: Айды орбитага коюп, тутулуу түзүү. Тажрыйба: Күндүн тутулушунун түрлөрү. */
import { B, D, W, Y, circ, ell, line, t } from '../../art.js';
import { mountBoard, num } from '../../../core/board.js';
import { onPick } from '../../../core/play.js';
import { OK, onOk, panel } from './_kit.js';
import { art } from './_move.js';
import { NIGHT, lit, night, star } from './_sky.js';

const E = [300, 125], ORBIT = 92;
/* 8 орун: 0 — Күн жакта (жаңы Ай), 4 — Күнгө тескери (толук Ай) */
const AT = Array.from({ length: 8 }, (_, i) => { const a = Math.PI + (i * Math.PI) / 4; return [Math.round(E[0] + ORBIT * Math.cos(a)), Math.round(E[1] - ORBIT * Math.sin(a))]; });
const PH = ['жаңы Ай', 'орок Ай', 'биринчи чейрек', 'өсүп жаткан Ай', 'толук Ай', 'кемип жаткан Ай', 'акыркы чейрек', 'эскирген орок Ай'];
/* pos — Айдын орду, up — Ай тегиздиктен жогорубу (мындайда тутулуу болбойт) */
const ROUNDS = [
  { q: '<b>Күндүн тутулушун</b> түз.', pos: 0, up: 0, why: 'Күн — Ай — Жер бир сызыкта: Айдын көлөкөсү Жерге түштү.' },
  { q: '<b>Айдын тутулушун</b> түз.', pos: 4, up: 0, why: 'Күн — Жер — Ай бир сызыкта: Ай Жердин көлөкөсүнө кирип, кызгылт болду.' },
  { q: 'Жөнөкөй <b>толук Ай</b>: тутулуу болбосун!', pos: 4, up: 1, why: 'Айдын орбитасы 5° жантайган: көбүнчө Ай көлөкөнүн үстүнөн же астынан өтүп кетет.' },
  { q: '<b>Жаңы Ай</b>, бирок Күндүн тутулушу <b>жок</b>.', pos: 0, up: 1, why: 'Айдын көлөкөсү Жердин жанынан өтүп кетти. Ошондуктан тутулуу ай сайын болбойт.' },
];

export const game = {
  title: 'Тутулуу куруучу',
  rule: 'Айды орбитанын керектүү жерине сүйрөп кой (басса же Enter — кийинки орун). Анан <b>капталынан караганда</b> ал Жердин орбитасынын тегиздигиндеби же андан жогорубу — танда.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    let up = null, seen = false;
    const pic = panel(stage, r.q, `<p style="margin:14px 0 6px">Айдын бийиктиги:</p><div class="chips"><button class="chip" data-u="0" aria-pressed="false">дал тегиздикте</button><button class="chip" data-u="1" aria-pressed="false">5° жогору</button></div>${OK()}`);
    const b = mountBoard(pic, {
      h: 320, label: 'Күн, Жер жана Айдын орбитасы',
      tokens: [{ id: 'm', name: 'Ай', svg: `<circle r="14" fill="#f1ead0" stroke="${D}" stroke-width="2"/><path d="M0 -14 A14 14 0 0 1 0 14 Z" fill="${NIGHT}"/>` }],
      home: () => [50, 286],
      zones: AT.map(([x, y], i) => ({ id: String(i), x: x - 34, y: y - 30, w: 68, h: 60, max: 1 })),
      place: (z) => AT[+z],
      draw(at) {
        const z = at.get('m');
        const eclipse = seen && up === 0;
        const side = up === null || z === undefined ? t(310, 292, up === null ? 'бийиктигин танда' : 'Айды орбитага кой', 'currentColor', 15) : line(200, 290, 470, 290, '4 6') + circ(216, 290, 16, Y) + circ(350, 290, 12, B) + circ(z === '0' ? 290 : z === '4' ? 420 : 358, up ? 266 : 290, 6, eclipse && z === '4' ? '#d2603c' : '#f1ead0');
        return art(night(480, 250), [40, 420, 455, 130, 180].map((x, i) => star(x, [30, 34, 190, 222, 20][i], 2, '#fff')), circ(-20, 125, 80, Y), t(26, 131, 'Күн', D, 18), eclipse && z === '0' ? '<path d="M208 112 L278 122 V128 L208 138 Z" fill="#000" fill-opacity=".6" stroke="none"/>' : '', '<path d="M302 99 L420 111 V139 L302 151 Z" fill="#000" fill-opacity=".45" stroke="none"/>', `<g style="color:#8fa3d8">${ell(E[0], E[1], ORBIT, ORBIT, 'none', '4 6')}</g>`, lit(E[0], E[1], 26, B), t(300, 174, 'Жер', W, 16), t(138, 292, 'капталынан:', 'currentColor', 15), side);
      },
      onChange: () => { seen = false; },
    });
    onPick(stage, '[data-u]', (x) => { up = +x.dataset.u; seen = false; stage.querySelectorAll('[data-u]').forEach((y) => y.setAttribute('aria-pressed', y === x)); b.refresh(); });
    onOk(stage, () => {
      const z = b.at.get('m');
      if (z === undefined) return miss('Айды орбитага кой.');
      if (up === null) return miss('Айдын бийиктигин да танда.');
      seen = true;
      b.refresh();
      if (+z !== r.pos) return miss(`Бул жерде Ай — «${PH[+z]}» фазасында. ${r.pos ? 'Толук Айда Ай Күнгө тескери жакта турат.' : 'Жаңы Айда Ай Күн менен Жердин ортосунда турат.'}`);
      if (up !== r.up) return miss(up ? 'Ай тегиздиктен жогору: көлөкө жанынан өтүп кетет, тутулуу болбойт.' : 'Үчөө дал бир сызыкта: мындайда тутулуу сөзсүз болот.');
      pic.inert = true;
      return win(r.why);
    });
  },
};

const SUN = 0.533; // Күндүн көрүнгөн диаметри, °
const PX = 62; // Күндүн сүрөттөгү радиусу
const look = (p) => {
  const m = (2 * Math.atan(1737 / (p.d * 1000)) * 180) / Math.PI; // Айдын көрүнгөн диаметри, °
  const r = (PX * m) / SUN, x = p.x * (PX + r + 6), y = p.y * PX, d = Math.hypot(x, y);
  let part = 0;
  if (d <= Math.abs(PX - r)) part = Math.min(1, (r / PX) ** 2);
  else if (d < PX + r) {
    const a = Math.acos((d * d + PX * PX - r * r) / (2 * d * PX)), b = Math.acos((d * d + r * r - PX * PX) / (2 * d * r));
    part = (PX * PX * (a - Math.sin(2 * a) / 2) + r * r * (b - Math.sin(2 * b) / 2)) / (Math.PI * PX * PX);
  }
  return { m, r, x, y, part, kind: !part ? 'жок' : d <= r - PX ? 'толук' : d <= PX - r ? 'шакекче' : 'жарым-жартылай' };
};
export const lab = {
  title: 'Күндүн тутулушунун түрлөрү',
  goal: 'Айды Күндүн алдынан өткөр. Ай Жерге жакын жана алыс болгондо көрүнүш эмнеси менен айырмаланат?',
  model: {
    h: 230, label: 'Жерден көрүнгөн Күн жана Ай',
    params: [
      { k: 'x', label: 'Айдын орду', min: -1, max: 1, step: 0.05, value: -0.5, unit: '', d: 2 },
      { k: 'y', label: 'Четтөөсү', min: 0, max: 2.5, step: 0.25, value: 0, unit: '', d: 2 },
      { k: 'd', label: 'Айга, миң км', min: 357, max: 406, step: 7, value: 364, unit: '' },
    ],
    draw(p) {
      const s = look(p), full = s.kind === 'толук';
      return `<rect width="480" height="230" style="fill:${full ? '#141c3c' : `rgb(${[143, 193, 238].map((v) => Math.round(v * (1 - s.part * 0.55))).join()})`}" stroke="none"/>` + (full ? '<circle cx="240" cy="115" r="84" fill="#fff" fill-opacity=".35" stroke="none"/><circle cx="240" cy="115" r="72" fill="#fff" fill-opacity=".6" stroke="none"/>' + star(60, 40, 3, '#fff') + star(400, 60, 3, '#fff') + star(90, 180, 2, '#fff') : '') + `<circle cx="240" cy="115" r="${PX}" fill="${Y}" stroke="none"/><circle cx="${(240 + s.x).toFixed(1)}" cy="${(115 - s.y).toFixed(1)}" r="${s.r.toFixed(1)}" fill="${full ? '#0b1126' : '#33406b'}" stroke="none"/>`;
    },
    out: (p) => { const s = look(p); return [['Тутулуу', s.kind], ['Күндүн жабылган бөлүгү', `${num(s.part * 100)} %`], ['Айдын көрүнгөн диаметри', `${num(s.m, 2)}° (Күн: 0,53°)`]]; },
    note: (p) => ({ толук: 'Ай Күндү толук жапты: асман караңгылап, Күндүн таажысы көрүнөт.', шакекче: 'Ай алыс, көрүнүшү Күндөн кичине: четинде жарык шакек калат.', жок: 'Ай Күндүн жанынан өтүп кетти: тутулуу жок.' }[look(p).kind] ?? 'Ай Күндүн бир бөлүгүн жапты.') + ' <b>Күнгө атайын чыпкасыз караба!</b>',
  },
  tasks: [
    { sort: 'Айдын орду 0, четтөөсү 0. Кандай тутулуу болот?', g: { 'Толук': ['Ай 357 миң км алыста', 'Ай 364 миң км алыста'], 'Шакекче': ['Ай 399 миң км алыста', 'Ай 406 миң км алыста'] }, h: 'Айга чейинки аралыкты өзгөртүп, түрүн оку.' },
    { num: 'Күн Айдан 400 эсе чоң, бирок экөө бирдей чоңдукта көрүнөт. Демек, Күн канча эсе алыс?', a: 400, u: 'эсе', h: 'Көрүнгөн чоңдук = диаметр : аралык.', e: 'Диаметри 400 эсе чоң, аралыгы да болжол менен 400 эсе чоң.' },
  ],
};
