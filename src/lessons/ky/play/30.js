/* 30-сабак. Оюн: массаны жана аралыкты өзгөртүп, тартылуу күчүн керектүү эсеге жеткирүү. Тажрыйба: Ньютондун замбиреги — орбита. */
import { B, D, P, R, Y, arrow, ball, circ, line, path, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

/* Баскычтар: [жазуусу, m₁, m₂, r кандай өзгөрөт] */
const KEYS = [['m₁ × 2', 2, 1, 1], ['m₂ × 2', 1, 2, 1], ['m₁ : 2', 0.5, 1, 1], ['r × 2', 1, 1, 2], ['r : 2', 1, 1, 0.5], ['r × 3', 1, 1, 3]];
/* goal — күч канча эсе өзгөрүшү керек, n — басуунун саны */
const ROUNDS = [
  { q: 'Күчтү <b>2 эсе чоңойт</b>.', goal: 2, n: 1, hint: 'Масса канча эсе өссө, күч ошончо эсе өсөт.', why: 'Бир массаны 2 эсе чоңойтсок, күч да 2 эсе өсөт.' },
  { q: 'Күчтү <b>4 эсе азайт</b>.', goal: 1 / 4, n: 1, hint: 'Аралык 2 эсе өссө, күч 2 · 2 эсе азаят.', why: 'Аралык 2 эсе чоңойду — күч 4 эсе азайды.' },
  { q: 'Күчтү <b>9 эсе азайт</b>.', goal: 1 / 9, n: 1, hint: '9 = 3 · 3.', why: 'Аралык 3 эсе чоңойду: 3 · 3 = 9.' },
  { q: 'Күчтү <b>8 эсе чоңойт</b>.', goal: 8, n: 2, hint: '8 = 4 · 2. Аралыкты 2 эсе кичирейтсек, күч 4 эсе өсөт.', why: 'r : 2 күчтү 4 эсе, масса × 2 дагы 2 эсе чоңойтту.' },
  { q: 'Күчтү <b>2 эсе азайт</b>, бирок аралык <b>өзгөрсүн</b>.', goal: 1 / 2, n: 2, move: true, hint: 'Аралык күчтү 4 эсе азайтсын, анан масса 2 эсе кайтарсын.', why: '1/4 · 2 = 1/2.' },
  { q: 'Күч <b>мурдагыдай</b> калсын, бирок аралык өзгөрсүн.', goal: 1, n: 3, move: true, hint: 'Аралык 2 эсе өссө, күч 4 эсе азаят. Аны массалар менен кайтар.', why: '1/4 · 2 · 2 = 1.' },
];
const times = (k) => (Math.abs(k - 1) < 1e-9 ? 'өзгөргөн жок' : k > 1 ? `${num(k, 2)} эсе чоңойду` : `${num(1 / k, 2)} эсе азайды`);

export const game = {
  title: 'Тартылуунун пульту',
  rule: 'Эки планетанын массасын жана аралыгын баскычтар менен өзгөрт. Күчтү керектүү эсеге жеткир, бирок <b>басуунун саны чектелген</b>.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    let used = [];
    stage.innerHTML = `<p class="q">${r.q} Так ${r.n} басуу.</p><div data-pic></div><div class="chips nums" style="margin:14px 0">${KEYS.map(([n], i) => `<button class="chip" data-i="${i}">${n}</button>`).join('')}</div><div class="row"><button class="btn y" data-ok>Текшерүү</button><button class="btn" data-clear>Башынан</button></div>`;
    const now = () => used.reduce((s, i) => s.map((x, k) => x * KEYS[i][k + 1]), [1, 1, 1]);
    const paint = () => {
      const [a, b, d] = now();
      const r1 = 26 * Math.cbrt(a), r2 = 20 * Math.cbrt(b);
      const L = 58 + 70 * Math.log2(d * 2); // көрсөтмө аралык: масштабсыз
      const x1 = 240 - L / 2 - r1, x2 = 240 + L / 2 + r2;
      stage.querySelector('[data-pic]').innerHTML = scene(170, 'Эки планета жана алардын аралыгы', [ball(x1, 76, r1, B, 'm₁', 16), ball(x2, 76, r2, P, 'm₂', 15), line(x1, 136, x2, 136), line(x1, 130, x1, 142), line(x2, 130, x2, 142), t(240, 160, `r${d === 1 ? '' : d > 1 ? ` × ${d}` : ` : ${1 / d}`}`, 'currentColor', 17), t(240, 20, `Басуу: ${used.length} / ${r.n}`, R, 17)]);
      stage.querySelectorAll('[data-i]').forEach((x) => { x.disabled = used.length >= r.n; });
    };
    onPick(stage, '[data-i]', (b) => { used.push(+b.dataset.i); paint(); });
    stage.querySelector('[data-clear]').onclick = () => { used = []; paint(); };
    stage.querySelector('[data-ok]').onclick = () => {
      if (used.length < r.n) return miss(`Дагы ${r.n - used.length} басуу калды.`);
      const [a, b, d] = now();
      const k = (a * b) / (d * d);
      if (Math.abs(k - r.goal) < 1e-9 && (!r.move || d !== 1)) return win(r.why);
      used = [];
      paint();
      return miss(`Күч ${times(k)}${r.move && d === 1 ? ', ал эми аралык өзгөргөн жок' : ''}. ${r.hint}`);
    };
    paint();
  },
};

/* Ньютондун замбиреги: ракета 300 км бийиктиктен горизонталдуу учурулат. км, с. */
const GM = 398600, EARTH = 6371, R0 = EARTH + 300, FAR = 42000;
function fly(v) {
  const e = (v * v) / 2 - GM / R0;
  const pts = [];
  let [x, y, vx, vy] = [0, R0, v, 0];
  let turn = 0, ang = Math.PI / 2, end = 'орбита';
  const h = 10;
  let r = R0;
  for (let i = 0; i < 12000; i++) {
    if (i % 12 === 0) pts.push([x, y]);
    const k1 = -GM / r ** 3;
    const mx = vx + (k1 * x * h) / 2, my = vy + (k1 * y * h) / 2;
    x += mx * h; y += my * h;
    r = Math.hypot(x, y);
    const k2 = -GM / r ** 3;
    vx = mx + (k2 * x * h) / 2; vy = my + (k2 * y * h) / 2;
    const a = Math.atan2(y, x);
    turn += Math.abs(Math.atan2(Math.sin(a - ang), Math.cos(a - ang)));
    ang = a;
    if (r < EARTH) { end = 'Жерге түштү'; break; }
    if (r > FAR) { end = e >= 0 ? 'Жерден биротоло кетти' : 'өтө алыс орбита'; break; }
    if (turn >= 2 * Math.PI) break;
  }
  pts.push([x, y]);
  return { pts, end, top: Math.max(...pts.map((q) => Math.hypot(...q))) };
}

export const lab = {
  title: 'спутник учуруу',
  goal: 'Ньютондун ой тажрыйбасы: абдан бийик тоодон горизонталдуу атабыз. Качан снаряд Жерге түшпөй, спутникке айланат?',
  model: {
    h: 330, live: true, label: 'Жер жана учурулган спутниктин жолу',
    params: [{ k: 'v', label: 'Ылдамдык', min: 1, max: 12, step: 0.1, value: 6, unit: 'км/с', d: 1 }],
    mem: () => ({ v: null, o: null, from: 0 }),
    draw(p, time, m) {
      if (m.v !== p.v) Object.assign(m, { v: p.v, o: fly(p.v), from: time });
      const { pts, top, end } = m.o;
      const xs = pts.map((q) => Math.abs(q[0])), ys = pts.map((q) => q[1]);
      const low = Math.min(-EARTH, ...ys), high = Math.max(R0, ...ys);
      const k = Math.min(290 / (high - low), 225 / Math.max(EARTH, ...xs));
      const cy = 20 + (290 + (high + low) * k) / 2;
      const S = ([x, y]) => [240 + x * k, cy - y * k];
      const n = Math.min(pts.length - 1, Math.floor((time - m.from) * Math.max(30, pts.length / 6)));
      const i = end === 'орбита' && n === pts.length - 1 ? Math.floor((time - m.from) * Math.max(30, pts.length / 6)) % pts.length : n;
      const e = EARTH * k;
      return circ(240, cy, e, B) + (e > 40 ? path(`M${240 - e * 0.5} ${cy - e * 0.4} q${e * 0.3} ${-e * 0.25} ${e * 0.6} 0 q${e * 0.1} ${e * 0.4} ${-e * 0.25} ${e * 0.45} q${-e * 0.35} 0 ${-e * 0.35} ${-e * 0.45}`, '#93d3a2') : '')
        + `<path d="M${pts.slice(0, n + 1).map((q) => S(q).map((c) => c.toFixed(1)).join(' ')).join(' L')}" style="stroke:${R}"/>` + ball(...S(pts[i]), 6, Y) + (n < 3 ? arrow(...S([0, R0]), S([0, R0])[0] + 40, S([0, R0])[1]) : '')
        + (top > 20000 ? t(470, 24, 'масштаб кичирейди', 'currentColor', 14, 'end') : '') + `<circle cx="240" cy="${cy}" r="${e}" stroke="${D}" stroke-opacity=".4"/>`;
    },
    out: (p, time, m) => [['Ылдамдык', `${num(p.v)} км/с`], ['Жыйынтык', m.o.end], ['300 км бийиктикте g', `${num(9.8 * (EARTH / R0) ** 2, 2)} Н/кг`]],
    note: (p, m) => ({ 'Жерге түштү': 'Тартылуу жолду ийип, снарядды Жерге түшүрдү. Ылдамдыкты чоңойт.', орбита: 'Снаряд <b>дайыма түшүп</b> баратат, бирок Жердин бети да ошончо ийилип, алыстап турат. Ай да ушинтип айланат.', 'өтө алыс орбита': 'Снаряд абдан алыс кетет, бирок тартылуу аны качандыр бир убакта кайтарат.' }[m.o.end] || 'Бул ылдамдыкта Жердин тартылуусу снарядды кайтара албайт.') + ' <small>Аба эске алынган жок, Айдын таасири да.</small>',
  },
  tasks: [
    { num: 'Снаряд Жерге түшпөй, орбитага чыккан эң кичине ылдамдыкты тап (0,1ге чейин).', a: 7.7, u: 'км/с', h: 'Ылдамдыкты 7ден баштап 0,1ден көбөйт.', e: '300 км бийиктикте болжол менен 7,7 км/с. Чыныгы космос станциясы да ушундай ылдамдыкта учат.' },
    { num: 'Жерден биротоло кетиш үчүн канча ылдамдык керек? (бүтүн санга тегеректе)', a: 11, u: 'км/с', h: '10дон жогору изде.', e: 'Болжол менен 11 км/с: космос аппараттары башка планеталарга ушундай ылдамдыкта жөнөйт.' },
  ],
};
