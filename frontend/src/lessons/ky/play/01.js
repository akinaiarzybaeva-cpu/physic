/* 1-сабак. Оюн: сүрөттөн табуу. Тажрыйба: магниттин айланасындагы талаа. */
import { B, D, G, P, R, W, Y, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { shuffle } from '../../../core/practice.js';
import { num } from '../../../core/board.js';

const WOOD = '#b98a5a', IRON = '#9aa3b5';

/* Сүрөттөгү нерселер: [сүрөтү, аты, катада айтыла турган түшүндүрмө, басуу аймагы x y w h] */
const THINGS = {
  sun: [circ(60, 52, 26, Y) + row(8, (i) => { const a = (i * Math.PI) / 4; return line(60 + 33 * Math.cos(a), 52 + 33 * Math.sin(a), 60 + 44 * Math.cos(a), 52 + 44 * Math.sin(a)); }), 'Күн', 'Бул — Күн, жылуулуктун жана жарыктын булагы', [12, 4, 96, 96]],
  balloon: [`<g><path d="M180 92 q-4 12 2 24"/><ellipse cx="180" cy="62" rx="24" ry="30" style="fill:${P}"/><animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="3s" repeatCount="indefinite"/></g>`, 'Шар', 'Бул — газ толтурулган шар', [150, 24, 60, 96]],
  tree: [box(268, 108, 14, 62, WOOD, 2) + circ(275, 82, 36, G), 'Дарак', 'Дарак — заттардан турган нерсе', [236, 42, 78, 126]],
  shadow: ['<ellipse cx="338" cy="180" rx="56" ry="9" stroke="none" style="fill:currentColor;opacity:.35"/>', 'Дарактын көлөкөсү', 'Бул — көлөкө', [284, 168, 112, 28]],
  car: [`<g>${path('M392 150 v-18 h16 l10 -16 h30 l10 16 h10 v18 Z', R)}${circ(410, 152, 8, W)}${circ(450, 152, 8, W)}${line(374, 130, 384, 130)}${line(370, 142, 382, 142)}<animateTransform attributeName="transform" type="translate" values="-14 0;4 0;-14 0" dur="4s" repeatCount="indefinite"/></g>`, 'Машина', 'Машина — кыймылдап бараткан нерсе', [358, 106, 118, 58]],
  lake: [path('M14 232 q60 -34 130 0 q-60 34 -130 0 Z', B) + path('M46 230 q8 -6 16 0 t16 0 M84 238 q8 -6 16 0 t16 0', 'none', D), 'Көлчүк', 'Көлчүктө суу бар — бул суюк зат', [12, 208, 136, 48]],
  magnet: [path('M238 206 h-40 v46 h40 v-16 h-24 v-14 h24 Z', R) + box(226, 206, 12, 16, W, 0) + box(226, 236, 12, 16, W, 0) + path('M246 214 q12 15 0 30 M256 208 q18 21 0 42') + `<g>${circ(286, 229, 9, IRON)}<animateTransform attributeName="transform" type="translate" values="0 0;-8 0;0 0" dur="2s" repeatCount="indefinite"/></g>`, 'Магнит жана темир шарик', 'Магнит темир шарикти тийбей тартат', [190, 200, 112, 58]],
  hammer: [line(420, 226, 420, 250) + line(412, 226, 428, 226) + `<g>${box(398, 204, 42, 18, IRON)}${line(398, 213, 350, 222)}<animateTransform attributeName="transform" type="rotate" values="-16 350 222;0 350 222;-16 350 222" dur="1.6s" repeatCount="indefinite"/></g>` + box(400, 250, 40, 9, WOOD, 2), 'Балка жана мык', 'Балка мыкка уруп, ага күч менен таасир этет', [344, 184, 112, 78]],
};

const ROUNDS = [
  ['sun', '<b>Энергия.</b> Жерге жарык жана жылуулук энергиясын алыстан жиберген нерсени тап.', 'Күндүн энергиясы өсүмдүктөрдү өстүрөт, абаны жана сууну жылытат.'],
  ['magnet', '<b>Талаа.</b> Кайсы жерде нерсе башка нерсени тийбей туруп тартып жатат?', 'Магнит шарикке магнит талаасы аркылуу таасир этет. Талаа — материянын экинчи түрү.'],
  ['car', '<b>Кыймыл.</b> Жолдо орун которуп бараткан нерсени тап.', 'Машина даракка жана жолго салыштырмалуу ордун өзгөртүп жатат.'],
  ['hammer', '<b>Өз ара аракеттешүү.</b> Кайсы эки нерсе <b>тийишип</b>, бири-бирине күч менен таасир этет?', 'Балка мыкты түртөт, мык да балкага таасир этет: ошондуктан балка токтойт.'],
  ['lake', '<b>Зат.</b> Суюк абалдагы затты тап.', 'Көлчүктөгү суу — суюк зат.'],
  ['balloon', '<b>Зат.</b> Ичинде <b>газ</b> абалындагы зат кармалып турган нерсени тап.', 'Газ көрүнбөсө да, ал — зат: анын массасы жана көлөмү бар.'],
  ['shadow', 'Заттан турбаган, массасы жок бир нерсе сүрөттө бар. Аны тап.', 'Көлөкө — жарык аз түшкөн жер. Аны идишке салууга же таразага тартууга болбойт.'],
];

export const game = {
  title: 'Физика кайда жашынган?',
  rule: 'Сүрөт тирүү: ар бир бурчунда бир физикалык түшүнүк жашынган. Тапшырманы окуп, керектүү жерин бас.',
  rounds: () => shuffle(ROUNDS),
  play({ stage, win, miss }, [target, q, why]) {
    stage.innerHTML = `<p class="q">${q}</p>` + scene(266, 'Короо: Күн, шар, дарак, машина, көлчүк, магнит жана балка', [line(0, 170, 480, 170), Object.entries(THINGS).map(([k, [art, name, , [x, y, w, h]]]) => `<g class="hot" data-k="${k}" tabindex="0" role="button" aria-label="${name}">${art}<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="none" fill="transparent"/></g>`)], 'group');
    onPick(stage, '.hot', (g) => {
      const { k } = g.dataset;
      if (k !== target) return miss(`${THINGS[k][2]}. Тапшырманы дагы бир окуп көр.`);
      const [x, y, w, h] = THINGS[k][3];
      stage.querySelector('svg').insertAdjacentHTML('beforeend', `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" stroke-width="4" style="stroke:var(--ok)"/>`);
      return win(why);
    });
  },
};

/* Магнит — диполь: талаанын багыты жана r³ менен азайышы ушул моделден эсептелет. */
const CM = 12; // 1 см = 12 px
const X0 = 240;
const Y0 = 150;
const fieldLine = (L, up) => `<path d="M${Array.from({ length: 37 }, (_, i) => {
  const a = (i / 36) * Math.PI;
  const r = L * Math.sin(a) ** 2;
  return `${(X0 + r * Math.cos(a) * CM).toFixed(1)} ${(Y0 - up * r * Math.sin(a) * CM).toFixed(1)}`;
}).join(' L')}" stroke-opacity=".28" stroke-width="2"/>`;

export const lab = {
  title: 'көрүнбөгөн талааны көрөбүз',
  goal: 'Компасты магниттин айланасында жылдыр. Жебе магнитке тийбейт, бирок талаанын багытын көрсөтөт. Аралык өскөндө талаа кандай өзгөрөөрүн байка.',
  model: {
    h: 300, label: 'Магнит, анын талаасынын сызыктары жана компас',
    params: [
      { k: 'r', label: 'Аралык', min: 5, max: 10.5, step: 0.5, value: 7, unit: 'см' },
      { k: 'a', label: 'Орду', min: 0, max: 360, step: 5, value: 60, unit: '°' },
    ],
    draw(p) {
      const a = (p.a * Math.PI) / 180;
      const x = X0 + p.r * Math.cos(a) * CM;
      const y = Y0 - p.r * Math.sin(a) * CM;
      // Диполдун талаасы: B ∝ 3(m·r)r − m, мында m оңго багытталган. SVGде y ылдый карайт.
      const dir = Math.atan2(-3 * Math.cos(a) * Math.sin(a), 3 * Math.cos(a) ** 2 - 1);
      const c = Math.cos(dir), s = Math.sin(dir);
      const half = (k, fill) => `<path d="M${x - s * 5} ${y + c * 5} L${x + k * c * 16} ${y + k * s * 16} L${x + s * 5} ${y - c * 5} Z" fill="${fill}" stroke="none"/>`;
      return [6, 9, 13].map((L) => fieldLine(L, 1) + fieldLine(L, -1)).join('')
        + box(X0 - 36, Y0 - 13, 36, 26, B, 2) + box(X0, Y0 - 13, 36, 26, P, 2) + t(X0 - 18, Y0 + 6, 'S', D, 17) + t(X0 + 18, Y0 + 6, 'N', D, 17)
        + circ(x, y, 19, W) + half(1, '#c8102e') + half(-1, D);
    },
    out: (p) => [['Магниттен компаска чейин', `${num(p.r)} см`], ['5 смдегиге салыштырганда', p.r === 5 ? 'ошол эле' : `${num((p.r / 5) ** 3)} эсе алсыз`]],
    note: () => 'Компастын кызыл учу талаанын багытын көрсөтөт. Моделде магнит өтө кичине деп алынган: анда талаа аралыктын кубуна (r³) жараша азаят.',
  },
  tasks: [
    { num: 'Аралыкты 5 смден 10 смге чейин өстүр. Талаа канча эсе алсырады?', a: 8, u: 'эсе', h: '«Аралык» слайдерин 10 смге коюп, көрсөтүүнү оку.', e: 'Аралык 2 эсе өстү: 2 · 2 · 2 = 8 эсе.' },
  ],
};
