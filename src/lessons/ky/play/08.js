/* 8-сабак. Оюн: берилген аянтты же көлөмдү торчодо куруу. Тажрыйба: куб сантиметрлерден куту. */
import { B, P, R, Y, line, path, row, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

const COLS = 8, ROWS = 5;
/** Боёлгон чакмактардын чеги: тик бурчтукпу жана анын жактары. */
function shape(on) {
  const xs = on.map((k) => k % COLS), ys = on.map((k) => Math.floor(k / COLS));
  const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
  return { w, h, rect: w * h === on.length };
}
/* n — керектүү чакмак, rect/square — форма, why — түшүндүрмө, hint — катадагы багыт */
const ROUNDS = [
  { q: 'Бир чакмак — 1 см². Аянты <b>12 см²</b> болгон тик бурчтук бойо.', n: 12, rect: true, hint: 'Көбөйтүндүсү 12 болгон эки санды тап: узундугу жана туурасы.', why: 'S = a · b: мисалы 4 · 3 = 12 же 6 · 2 = 12.' },
  { q: 'Бир чакмак — 1 см². Аянты <b>16 см²</b> болгон <b>квадрат</b> бойо.', n: 16, rect: true, square: true, hint: 'Квадраттын эки жагы барабар. Кайсы санды өзүнө көбөйтсөк 16 чыгат?', why: '4 · 4 = 16 см².' },
  { q: 'Эми бир чакмактын жагы <b>2 см</b>. Аянты <b>24 см²</b> болгон каалаган фигура бойо.', n: 6, hint: 'Жагы 2 см болгон чакмактын аянты 2 · 2 = 4 см².', why: 'Бир чакмак 4 см², 24 : 4 = 6 чакмак.' },
  { q: 'Куту курабыз, бийиктиги <b>3 см</b>. Бир чакмак — 1 см². Көлөмү <b>24 см³</b> болуш үчүн кутунун тик бурчтуу түбүн бойо.', n: 8, rect: true, hint: 'Көлөм = түбүнүн аянты · бийиктиги. 24 : 3 канча?', why: 'Түбүнүн аянты 24 : 3 = 8 см².' },
  { q: 'Суу куюлчу идиштин бийиктиги <b>10 см</b>. Бир чакмак — 1 см². Идишке <b>0,15 л</b> баткыдай кылып, тик бурчтуу түбүн бойо.', n: 15, rect: true, hint: '1 л = 1000 см³. Адегенде 0,15 литрди см³ менен жаз.', why: '0,15 л = 150 см³, 150 : 10 = 15 см².' },
];

export const game = {
  title: 'Аянттын архитектору',
  rule: 'Торчодогу чакмактарды басып бойо (кайра басса — өчөт). Керектүү аянтты же көлөмдү түзүп, «Текшерүүнү» бас.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    stage.innerHTML = `<p class="q">${r.q}</p><div class="cells" role="group" aria-label="Торчо">${row(COLS * ROWS, (k) => `<button data-k="${k}" aria-pressed="false" aria-label="${Math.floor(k / COLS) + 1}-сап, ${(k % COLS) + 1}-мамыча"></button>`)}</div><div class="row" style="margin-top:14px"><button class="btn y" data-ok>Текшерүү</button><button class="btn" data-clear>Тазалоо</button></div>`;
    const cells = [...stage.querySelectorAll('.cells button')];
    onPick(stage, '.cells button', (b) => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'false'));
    stage.querySelector('[data-clear]').onclick = () => cells.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    stage.querySelector('[data-ok]').onclick = () => {
      const on = cells.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => +b.dataset.k);
      if (!on.length) return miss('Бир да чакмак боёлгон жок.');
      const s = shape(on);
      if (on.length !== r.n) return miss(`Сен ${on.length} чакмак бойодуң. ${r.hint}`);
      if (r.rect && !s.rect) return miss('Чакмактардын саны туура, бирок форма тик бурчтук эмес.');
      if (r.square && s.w !== s.h) return miss('Аянты туура, бирок жактары барабар эмес — бул квадрат эмес.');
      return win(r.why);
    };
  },
};

/** Кыйшык проекциядагы чекит: x — оңго, y — тереңге, z — өйдө. */
const U = 24;
const pt = (x, y, z) => `${(70 + x * U + y * U * 0.5).toFixed(1)} ${(262 - z * U - y * U * 0.42).toFixed(1)}`;
const face = (p, fill) => path(`M${p.join(' L')} Z`, fill);
const seg = (a, b) => `<path d="M${a} L${b}" stroke="#1d2b4f" stroke-width="1" stroke-opacity=".6"/>`;

export const lab = {
  title: 'куб сантиметрлерден куту',
  goal: 'Кутунун үч өлчөмүн өзгөрт. Түбүнө канча кубик батат? Канча катмар болот? Көлөмдүн формуласы ушундан чыгат.',
  model: {
    h: 302, label: 'Куб сантиметрлерден түзүлгөн куту',
    params: [
      { k: 'a', label: 'Узундугу a', min: 1, max: 10, value: 5, unit: 'см' },
      { k: 'b', label: 'Туурасы b', min: 1, max: 10, value: 3, unit: 'см' },
      { k: 'c', label: 'Бийиктиги c', min: 1, max: 6, value: 2, unit: 'см' },
    ],
    draw({ a, b, c }) {
      return face([pt(0, 0, 0), pt(a, 0, 0), pt(a, 0, c), pt(0, 0, c)], Y) + face([pt(0, 0, c), pt(a, 0, c), pt(a, b, c), pt(0, b, c)], B) + face([pt(a, 0, 0), pt(a, b, 0), pt(a, b, c), pt(a, 0, c)], P)
        + row(a - 1, (i) => seg(pt(i + 1, 0, 0), pt(i + 1, 0, c)) + seg(pt(i + 1, 0, c), pt(i + 1, b, c)))
        + row(c - 1, (i) => seg(pt(0, 0, i + 1), pt(a, 0, i + 1)) + seg(pt(a, 0, i + 1), pt(a, b, i + 1)))
        + row(b - 1, (i) => seg(pt(0, i + 1, c), pt(a, i + 1, c)) + seg(pt(a, i + 1, 0), pt(a, i + 1, c)))
        + line(70, 274, 70 + a * U, 274) + t(70 + (a * U) / 2, 293, `a = ${a}`, R, 15) + t(60, 266 - (c * U) / 2, `c = ${c}`, R, 15, 'end') + t(84 + a * U + b * U * 0.25, 264 - b * U * 0.21, `b = ${b}`, R, 15, 'start');
    },
    out: ({ a, b, c }) => [['Түбүнүн аянты S = a · b', `${a * b} см²`], ['Көлөмү V = a · b · c', `${a * b * c} см³`], ['Литр менен', `${num((a * b * c) / 1000, 3)} л`], ['СИде', `${num((a * b * c) / 1e6, 6)} м³`]],
    note: ({ a, b, c }) => `Бир катмарда ${a} · ${b} = ${a * b} кубик бар, катмарлар — ${c}. Бардыгы ${a * b} · ${c} = ${a * b * c} кубик, ар бири 1 см³.`,
  },
  tasks: [
    { num: 'Өлчөмдөрү 6 см, 5 см, 4 см болгон кутуга канча куб сантиметр батат?', a: 120, u: 'см³', h: 'Үч слайдерди коюп, көлөмдү оку. Анан өзүң да көбөйтүп текшер.', e: '6 · 5 · 4 = 120 см³.' },
    { num: 'Кырлары 2 см болгон кубду кырлары 4 см болгон куб менен салыштыр. Көлөмү канча эсе чоңойду?', a: 8, u: 'эсе', h: 'Эки кубдун көлөмүн жазып, чоңун кичинесине бөл.', e: '64 : 8 = 8 эсе.' },
  ],
};
