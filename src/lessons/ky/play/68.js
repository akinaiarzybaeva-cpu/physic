/* 68-сабак (жыйынтык). Оюн: чоңдук — бирдик — формула үчтүктөрүн чогултуу. Тажрыйба: атомдон галактикага чейин масштаб. */
import { B, D, G, P, R, W, Y, box, circ, path, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { shuffle } from '../../../core/practice.js';

export const SETS = [
  [['Күч', 'ньютон', 'm · a'], ['Ылдамдык', 'м/с', 's / t'], ['Тыгыздык', 'кг/м³', 'm / V']],
  [['Жумуш', 'джоуль', 'F · s'], ['Ток күчү', 'ампер', 'q / t'], ['Ылдамдануу', 'м/с²', '(v − v₀) / t']],
  [['Кубаттуулук', 'ватт', 'A / t'], ['ПАК', 'процент', 'A₁ / A₂ · 100%'], ['Оордук күчү', 'ньютон', 'm · g']],
];
const WHY = ['Бул үчөө — жылдын башындагы негизги чоңдуктар.', 'Жумуш энергияны, ток күчү зарядды, ылдамдануу ылдамдыкты өзгөртүү менен байланыштуу.', 'Жыл бою өткөн жолуңду көрдүңбү? Бардык формулалар бири-бирине байланышкан.'];

export const game = {
  title: 'Үчтүктү чогулт',
  rule: 'Тогуз карточка — үч толук үчтүк: <b>чоңдук, бирдик жана формула</b>. Бири-бирине тиешелүү үч карточканы бас. Үчтүк чогулса, анын түсү өзгөрөт.',
  rounds: SETS.map((set, i) => ({ set, i })),
  play({ stage, win, miss, say }, r) {
    const cards = shuffle(r.set.flatMap((s, k) => s.map((x) => ({ x, k }))));
    const done = new Set();
    let pick = [];
    stage.innerHTML = '<p class="q"></p><div data-pic style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px"></div>';
    const pic = stage.querySelector('[data-pic]');
    const paint = (focus) => {
      stage.querySelector('.q').innerHTML = `Чогулган үчтүк: <b>${done.size} / 3</b>`;
      pic.innerHTML = cards.map((c, i) => `<button class="opt" data-i="${i}" aria-pressed="${pick.includes(i)}" ${done.has(c.k) ? 'disabled' : ''} style="min-height:76px;padding:8px 4px;margin:0;text-align:center;justify-content:center;font-size:clamp(13px,3.5vw,19px);${done.has(c.k) ? `background:${[B, G, P][c.k]};color:${D};opacity:1` : pick.includes(i) ? `background:${Y};color:${D}` : ''}">${c.x}</button>`).join('');
      onPick(pic, '[data-i]', (b) => {
        const i = +b.dataset.i;
        pick = pick.includes(i) ? pick.filter((x) => x !== i) : [...pick, i];
        if (pick.length < 3) { paint(i); return; }
        const [a, ...rest] = pick.map((x) => cards[x]);
        const names = pick.map((x) => cards[x].x);
        /* «ньютон» эки чоңдукта тең болушу мүмкүн, ошондуктан үчтүк жазуусу боюнча салыштырылат */
        const k = r.set.findIndex((s) => s.every((x) => names.includes(x)));
        pick = [];
        if (k >= 0 && rest.every((c) => c.k === a.k)) {
          done.add(k);
          paint();
          if (done.size === 3) win(WHY[r.i]); else { say(`${r.set[k][0]}: ${r.set[k][2]}, бирдиги — ${r.set[k][1]}.`); pic.querySelector('button:not(:disabled)').focus({ preventScroll: true }); }
          return;
        }
        paint(i);
        const q = names.find((x) => r.set.some((s) => s[0] === x));
        miss(q ? `Бул үчөө бир үчтүк эмес. «${q}» эмне менен өлчөнөт жана кантип эсептелет?` : 'Үчтүктө сөзсүз чоңдуктун аты болушу керек.');
      });
      if (focus !== undefined) pic.querySelector(`[data-i="${focus}"]`)?.focus({ preventScroll: true });
    };
    paint();
  },
};

/* [аты, өлчөмү (м), түсү, чоңдугу сөз менен] */
const THINGS = [['атом', 1e-10, B, '0,0000000001 м'], ['вирус', 1e-7, P, '0,0001 мм'], ['кан клеткасы', 8e-6, '#e5737f', '0,008 мм'], ['чач (жоондугу)', 7e-5, '#a07850', '0,07 мм'], ['кум бүртүгү', 1e-3, Y, '1 мм'], ['тыйын', 2e-2, '#d9b14a', '2 см'], ['адам', 1.7, G, '1,7 м'], ['үй', 15, '#e3a37c', '15 м'], ['Бурана мунарасы', 25, '#c98e5c', '25 м чамасында'], ['Жеңиш чокусу', 7439, W, '7439 м'], ['Ысык-Көл', 1.8e5, B, '180 км чамасында'], ['Жер', 1.27e7, '#93c9a2', '12 700 км'], ['Ай орбитасы', 7.7e8, '#8d97ad', '770 000 км'], ['Күн', 1.39e9, Y, '1,4 млн км'], ['Жер орбитасы', 3e11, '#8fc1ee', '300 млн км'], ['Нептун орбитасы', 9e12, '#7fa2ee', '9 млрд км'], ['жакынкы жылдызга чейин', 4e16, P, '4,2 жарык жылы'], ['Галактика', 1e21, '#c9b8ee', '100 000 жарык жылы']];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow = (n) => `10${n < 0 ? '⁻' : ''}${[...String(Math.abs(n))].map((d) => SUP[d]).join('')}`;
const near = (n) => THINGS.reduce((a, b) => (Math.abs(Math.log10(b[1]) - n) < Math.abs(Math.log10(a[1]) - n) ? b : a));
export const lab = {
  title: 'атомдон галактикага чейин',
  goal: 'Слайдердин ар бир кадамы көрүнүштү <b>10 эсе</b> кеңейтет. Адамдан атомго жана Адамдан Галактикага чейин канча кадам?',
  model: {
    h: 300, label: 'Ар башка масштабдагы нерселер',
    params: [{ k: 'n', label: 'Масштаб', min: -10, max: 21, value: 0, unit: '' }],
    draw(p) {
      const w = 10 ** p.n; // 200 пиксель = 10ⁿ метр
      const list = THINGS.map(([n, s, c]) => [n, (s / w) * 100, c]).filter(([, r]) => r > 4 && r < 1000).sort((a, b) => b[1] - a[1]);
      return list.map(([n, r, c], i) => { const y = 252 - Math.min(r, 400); return circ(240, r > 400 ? 252 - r : y, r, c) + (r < 56 ? t(240 + r + 10, 252 - r + (i % 2 ? -4 : 10), n, r * 2 < (list[i - 1]?.[1] ?? 0) ? D : 'currentColor', 17, 'start') : r < 900 ? t(240, Math.max(24, 252 - r * 1.3), n, D, 18) : ''); }).join('') + box(-4, 254, 488, 60, 'var(--card)', 0) + path('M140 268 H340 M140 262 v12 M340 262 v12', 'none', R) + t(240, 292, `${pow(p.n)} м`, R, 18);
    },
    out: (p) => { const x = near(p.n); return [['Сызыктын узундугу', `${pow(p.n)} м`], ['Эң жакын нерсе', x[0]], ['Анын өлчөмү', x[3]]]; },
    note: (p) => (p.n < -6 ? 'Бул дүйнөнү жарык микроскобу да көрсөтө албайт: электрондук микроскоп керек.' : p.n < -2 ? 'Микроскоптун дүйнөсү.' : p.n < 5 ? 'Биздин күндөлүк дүйнө: сызгыч, метр, карта.' : p.n < 14 ? 'Күн системасынын дүйнөсү: телескоп жана космос аппараттары.' : 'Жылдыздардын дүйнөсү: аралыкты жарык жылы менен өлчөйбүз.') + ' Жыл бою сен ушул бүт тепкичти өттүң.',
  },
  tasks: [
    { num: 'Тыйындан (10⁻² м) 10⁷ м масштабдагы Жерге чейин канча кадам?', a: 9, u: 'кадам', h: '−2ден 7ге чейин сана.', e: '7 − (−2) = 9 кадам: миллиард эсе.' },
    { sort: 'Кайсынысы чоңураак масштабда?', g: { '10⁵ мден чоң': ['Жер', 'Күн', 'Галактика'], '10⁵ мден кичине': ['вирус', 'адам', 'Жеңиш чокусу'] }, h: 'Слайдерди 5ке кой да, тегеректерди салыштыр.' },
  ],
};
