/* 33-сабак (кайталоо). Оюн: тамгалардан терминди чогултуу. Тажрыйба: заттан кыймылга чейин — үч формула бир чынжырда. */
import { D, R, Y, arrow, box, line, row, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { shuffle } from '../../../core/practice.js';
import { cart } from './_move.js';
import { OK, onOk } from './_kit.js';

/* [аныктама, сөз, ашыкча тамгалар, түшүндүрмө, формула же мисал] */
const WORDS = [
  ['Бир бирдик көлөмдөгү заттын массасы. Формуласы ρ = m / V.', 'ТЫГЫЗДЫК', 'АС', 'Тыгыздык заттын өзүнө таандык: темирдин бир кесими да, бир тоннасы да 7800 кг/м³.'],
  ['Нерсенин ылдамдыгын сактап калуу касиети.', 'ИНЕРЦИЯ', 'ОТ', 'Масса канчалык чоң болсо, инерттүүлүк ошончолук чоң.'],
  ['Атомдун борборундагы оң заряддуу бөлүк.', 'ЯДРО', 'НКИ', 'Ядро протондордон жана нейтрондордон турат.'],
  ['Кыймылдагы нерсе калтырган сызык.', 'ТРАЕКТОРИЯ', 'ЛУ', 'Траекториянын узундугу — жол.'],
  ['Күчтүн СИдеги бирдиги.', 'НЬЮТОН', 'АИД', '1 Н күч 1 кг массага 1 м/с² ылдамдануу берет.'],
  ['Бири-бирине тийген беттердин жылышуусуна каршы аракет эткен күч.', 'СҮРҮЛҮҮ', 'КЕ', 'Май сүрүлүүнү азайтат, кум көбөйтөт.'],
  ['Нерсенин таянычты басуу же илгичти тартуу күчү.', 'САЛМАК', 'ОТЫ', 'Салмак ньютон менен, масса килограмм менен өлчөнөт.'],
];

export const game = {
  title: 'Терминди чогулт',
  rule: 'Аныктаманы оку да, термин чыкканча тамгаларды ирети менен бас. Абайла: <b>ашыкча тамгалар</b> бар!',
  rounds: () => shuffle(WORDS).slice(0, 5),
  play({ stage, win, miss }, [q, word, extra, why]) {
    const letters = shuffle([...word, ...extra]);
    const used = [];
    stage.innerHTML = `<p class="q">${q}</p><div class="chips nums" data-word aria-live="polite" style="min-height:52px"></div><div class="chips nums" style="margin-top:18px">${letters.map((x, i) => `<button class="chip" data-l="${i}">${x}</button>`).join('')}</div><div class="row" style="margin-top:14px">${OK().replace(' style="margin-top:14px"', '')}<button class="btn" data-back>↶ Өчүрүү</button></div>`;
    const out = stage.querySelector('[data-word]');
    const paint = () => {
      out.innerHTML = [...word].map((_, i) => `<span class="chip" style="cursor:default;text-align:center${used[i] === undefined ? ';opacity:.45' : ''}">${used[i] === undefined ? '·' : letters[used[i]]}</span>`).join('');
      stage.querySelectorAll('[data-l]').forEach((b) => { b.disabled = used.includes(+b.dataset.l); b.style.opacity = b.disabled ? 0.3 : 1; });
    };
    onPick(stage, '[data-l]', (b) => { if (used.length < word.length) { used.push(+b.dataset.l); paint(); } });
    stage.querySelector('[data-back]').onclick = () => { used.pop(); paint(); };
    onOk(stage, () => {
      const mine = used.map((i) => letters[i]).join('');
      if (mine === word) return win(`<b>${word}</b>. ${why}`);
      if (mine.length < word.length) return miss(`Бул терминде ${word.length} тамга бар, сен ${mine.length} тамга койдуң.`);
      const k = [...word].findIndex((x, i) => x !== mine[i]);
      used.length = k;
      paint();
      return miss(`Биринчи ${k} тамга туура, ${k + 1}-тамгадан баштап кайра ойлон.`);
    });
    paint();
  },
};

const STUFF = [['карагай', 400, '#d9a441'], ['муз', 900, '#cfe8fb'], ['алюминий', 2700, '#cfd8e6'], ['темир', 7800, '#9aa3b5']];
const T = 4, g = 10;
const calc = (p) => { const m = (STUFF[p.s][1] * p.V) / 1000; const fr = 0.02 * m * g; const net = Math.max(0, p.F - fr); const a = net / m; return { m, fr, net, a, v: a * T, s: (a * T * T) / 2 }; };
export const lab = {
  title: 'заттан кыймылга чейин',
  goal: 'Затты, көлөмдү жана тартуу күчүн танда. Бир чынжырдагы формулалардын баары чогуу иштейт: ρ, V → масса → ылдамдануу → ылдамдык.',
  model: {
    h: 230, live: true, label: 'Араба үстүндөгү кубду 4 секунд тартуу',
    params: [
      { k: 's', label: 'Зат', options: STUFF.map(([n, ro], i) => [i, `${n}, ${ro} кг/м³`]), value: 2 },
      { k: 'V', label: 'Көлөм', min: 5, max: 20, step: 5, value: 10, unit: 'л' },
      { k: 'F', label: 'Күч F', min: 10, max: 60, step: 5, value: 30, unit: 'Н' },
    ],
    mem: () => ({ from: null }),
    onParam: (m) => { m.from = null; },
    actions: [{ label: (m) => (m.from === null ? '▶ 4 секунд тартуу' : '↺ Кайра'), run: (p, m, time) => { m.from = m.from === null ? time : null; } }],
    draw(p, time, m) {
      const o = calc(p);
      const k = m.from === null ? 0 : Math.min(T, time - m.from);
      const s = (o.a * k * k) / 2;
      const far = Math.max(10, Math.ceil(o.s / 10) * 10);
      const x = 60 + (s / far) * 330;
      const a = 20 + p.V * 1.4;
      return line(10, 170, 470, 170) + row(6, (i) => line(60 + i * 66, 170, 60 + i * 66, 178) + t(60 + i * 66, 196, num((far * i) / 5), 'currentColor', 15)) + t(440, 218, 'жол, м', 'currentColor', 15)
        + cart(x, 170, 70, Y) + box(x - a / 2, 118 - a, a, a, STUFF[p.s][2], 3) + t(x, 124 - a / 2, STUFF[p.s][0][0], D, 16) + (o.net ? arrow(x + 36, 136, x + 40 + p.F * 0.7, 136) : '')
        + t(240, 28, `t = ${num(k)} с,  v = ${num(o.a * k)} м/с`, 'currentColor', 18);
    },
    out: (p) => { const o = calc(p); return [['m = ρ · V', `${num(o.m)} кг`], ['Сүрүлүү', `${num(o.fr, 2)} Н`], ['a = F / m', `${num(o.a, 2)} м/с²`], ['4 с кийинки v', `${num(o.v)} м/с`]]; },
    note: () => 'Арабанын өз массасы эске алынган жок. Сүрүлүү кичине: жүктүн салмагынын 2%и. Ылдамданууну тең аракеттүүчү күч (F − сүрүлүү) берет.',
  },
  tasks: [
    { num: 'Көлөмү 10 л алюминийдин массасы канча?', a: 27, u: 'кг', h: '10 л = 0,01 м³. m = ρ · V.', e: '2700 · 0,01 = 27 кг.' },
    { num: 'Темир 5 л, күч 45 Н. Ылдамдануу канча м/с² (жүздөн бирге чейин)?', a: 0.95, u: 'м/с²', h: 'm = 39 кг, сүрүлүү 7,8 Н. Моделден текшер.', e: '(45 − 7,8) : 39 ≈ 0,95 м/с².' },
  ],
};
