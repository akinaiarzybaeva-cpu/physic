/* 6-сабак. Оюн: куралдын жебесин берилген мааниге коюу. Тажрыйба: шкаланын бөлүгү жана тактык. */
import { B, D, R, W, box, circ, line, path, scene, t } from '../../art.js';
import { num } from '../../../core/board.js';

/* [курал, түрү, эң чоң мааниси, жанаша сандардын айырмасы, бөлүктөрдүн саны, бирдиги, коюла турган маани] */
const ROUNDS = [
  ['Термометр', 'tube', 50, 10, 5, '°C', 26],
  ['Спидометр', 'dial', 120, 20, 4, 'км/саат', 75],
  ['Мензурка', 'tube', 200, 50, 5, 'мл', 130],
  ['Динамометр', 'tube', 5, 1, 10, 'Н', 3.7],
  ['Ашкана таразасы', 'dial', 1000, 200, 5, 'г', 520],
];

function tube([name, , max, big, n, unit], k) {
  const c = big / n;
  const total = Math.round(max / c);
  const y = (i) => 250 - (i / total) * 220;
  let s = box(180, 22, 60, 236, W, 10) + `<rect x="184" y="${y(k)}" width="52" height="${254 - y(k)}" rx="6" stroke="none" style="fill:${B}"/>` + `<line x1="180" x2="240" y1="${y(k)}" y2="${y(k)}" stroke-width="4" style="stroke:${R}"/>`;
  for (let i = 0; i <= total; i++) s += line(242, y(i), i % n ? 252 : 264, y(i)) + (i % n ? '' : t(272, y(i) + 6, num(i * c, 2), 'currentColor', 18, 'start'));
  return scene(276, name, s + t(360, 60, unit, 'currentColor', 19));
}
function dial([name, , max, big, n, unit], k) {
  const c = big / n;
  const total = Math.round(max / c);
  const at = (i, r) => { const a = Math.PI * (1 - i / total); return [240 + r * Math.cos(a), 210 - r * Math.sin(a)]; };
  let s = path('M50 226 V210 A190 190 0 0 1 430 210 V226 Z', W);
  for (let i = 0; i <= total; i++) {
    const [a, b] = at(i, 182), [x, y] = at(i, i % n ? 168 : 158), [tx, ty] = at(i, 136);
    s += `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="${D}"/>` + (i % n ? '' : t(tx, ty + 5, num(i * c, 2), D, 17));
  }
  const [x, y] = at(k, 150);
  return scene(240, name, s + `<line x1="240" y1="210" x2="${x}" y2="${y}" stroke="#c8102e" stroke-width="5"/>` + circ(240, 210, 9, '#c8102e') + t(240, 176, unit, D, 17));
}

export const game = {
  title: 'Жебени так кой',
  rule: 'Слайдер куралдын көрсөтүүсүн өзгөртөт, бирок санын айтпайт. Бөлүктүн баасын өзүң таап, жебени берилген мааниге кой.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const [name, type, max, big, n, unit, target] = r;
    const c = big / n;
    const draw = type === 'dial' ? dial : tube;
    stage.innerHTML = `<p class="q">${name}: ${num(target)} ${unit} көрсөтсүн.</p><div data-pic></div><div class="inrow" style="margin-top:12px;flex-wrap:nowrap"><button class="btn" data-d="-1" aria-label="Бир бөлүк кем">−</button><input type="range" min="0" max="${Math.round(max / c)}" value="0" aria-label="Жебенин орду, бөлүктөр менен"><button class="btn" data-d="1" aria-label="Бир бөлүк көп">+</button></div><button class="btn y" data-ok style="margin-top:14px">Текшерүү</button>`;
    const input = stage.querySelector('input');
    const pic = stage.querySelector('[data-pic]');
    const paint = () => { pic.innerHTML = draw(r, +input.value); };
    input.oninput = paint;
    stage.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { input.value = +input.value + +b.dataset.d; paint(); }; });
    stage.querySelector('[data-ok]').onclick = () => {
      const v = input.value * c;
      if (Math.abs(v - target) < c / 10) return win(`Бөлүктүн баасы: ${num(big)} : ${n} = ${num(c, 2)} ${unit}.`);
      return miss(`Азыр ${num(v, 2)} ${unit} турат. Жанаша эки сандын айырмасы ${num(big)}, алардын арасында ${n} бөлүк бар. Бир бөлүк канча?`);
    };
    paint();
  },
};

/* Тажрыйбадагы куралдар: [аты, эң чоң мааниси, сандардын айырмасы, бирдиги] */
const TOOLS = [['термометр', 50, 10, '°C'], ['мензурка', 100, 20, 'мл'], ['динамометр', 10, 2, 'Н']];
const real = (p) => (p.v / 100) * TOOLS[p.k][1];
const price = (p) => TOOLS[p.k][2] / p.n;
const read = (p) => Math.round(real(p) / price(p)) * price(p);

export const lab = {
  title: 'эмнеге майда бөлүк такыраак?',
  goal: 'Бир эле маанини ар башка шкала менен өлчө. Жанаша сандардын арасындагы бөлүктөрдү көбөйтүп, көрсөтүү чыныгы мааниге кандай жакындаарын байка.',
  model: {
    h: 290, label: 'Шкаласы өзгөргөн өлчөөчү курал',
    params: [
      { k: 'k', label: 'Курал', options: TOOLS.map(([n], i) => [i, n]), value: 0 },
      { k: 'n', label: 'Бөлүктөр', options: [[2, '2'], [4, '4'], [5, '5'], [10, '10']], value: 2 },
      { k: 'v', label: 'Деңгээл', min: 0, max: 100, step: 1, value: 53, unit: '%' },
    ],
    draw(p) {
      const [, max, big, unit] = TOOLS[p.k];
      const c = price(p);
      const y = (v) => 264 - (v / max) * 230;
      let s = box(150, 24, 64, 248, W, 10) + `<rect x="154" y="${y(real(p))}" width="56" height="${268 - y(real(p))}" rx="6" stroke="none" style="fill:${B}"/>`;
      for (let i = 0; i <= Math.round(max / c); i++) s += line(216, y(i * c), i % p.n ? 226 : 240, y(i * c)) + (i % p.n ? '' : t(248, y(i * c) + 6, i * c, 'currentColor', 17, 'start'));
      return s + `<path d="M142 ${y(read(p))} l-20 -9 v18 Z" style="fill:${R}" stroke="none"/>` + t(112, y(read(p)) + 6, `${num(read(p), 2)}`, R, 19, 'end') + t(340, 40, unit);
    },
    out: (p) => { const u = TOOLS[p.k][3]; return [['Бөлүктүн баасы c', `${num(price(p), 2)} ${u}`], ['Көрсөтүү', `${num(read(p), 2)} ${u}`], ['Чыныгы маани', `${num(real(p), 2)} ${u}`], ['Айырмасы', `${num(Math.abs(read(p) - real(p)), 2)} ${u}`]]; },
    note: (p) => `c = ${TOOLS[p.k][2]} : ${p.n} = ${num(price(p), 2)} ${TOOLS[p.k][3]}. Эң жакын сызыкты окусак, айырма бөлүктүн жарымынан (${num(price(p) / 2, 2)}) ашпайт. Чыныгы өлчөөдө чыныгы маани белгисиз болот.`,
  },
  tasks: [
    { num: 'Термометрде жанаша сандардын арасында 4 бөлүк болсо, бөлүктүн баасы канча?', a: 2.5, u: '°C', h: 'Сандардын айырмасы 10 °C. Аны бөлүктөрдүн санына бөл.', e: '10 : 4 = 2,5 °C.' },
    { num: 'Мензуркада бөлүктүн баасы 2 мл болуш үчүн жанаша сандардын арасында канча бөлүк керек?', a: 10, u: 'бөлүк', h: 'Мензурканы танда да, бөлүктөрдүн санын өзгөртүп көр.', e: '20 : 2 = 10 бөлүк.' },
  ],
};
