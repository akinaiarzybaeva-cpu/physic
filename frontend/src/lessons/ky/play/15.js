/* 15-сабак. Оюн: таблицанын бош орундарын толтуруу. Тажрыйба: молекулалардагы атомдорду саноо. */
import { R, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { shuffle } from '../../../core/practice.js';
import { ATOMS, MOLS, molecule } from './_mol.js';

/* rows: [аты, сандар…]. hide: бош орундар [сап, мамыча]. extra — ашыкча сандар. why — ар бир мамычанын эрежеси. */
const ATOM_COLS = ['Z', 'N', 'A', 'Электрон'];
const ATOM_WHY = ['Z — протондордун саны: Z = A − N. Нейтралдуу атомдо электрондордун саны да Zге барабар', 'Нейтрондор: N = A − Z', 'Массалык сан: A = Z + N', 'Нейтралдуу атомдо электрондордун саны Zге барабар'];
const ROUNDS = [
  { q: 'Нейтралдуу атомдор', cols: ATOM_COLS, why: ATOM_WHY, rows: [['Көмүртек', 6, 6, 12, 6], ['Фтор', 9, 10, 19, 9], ['Натрий', 11, 12, 23, 11]], hide: [[0, 2], [0, 3], [1, 1], [2, 0]], extra: [13, 18], end: 'Эки сан белгилүү болсо, калгандары эсептелет.' },
  { q: 'Молекулалардагы атомдор', cols: ['H', 'O', 'Бардыгы'], why: ['Суутектин атомдору: коэффициент · H тамгасынан кийинки сан', 'Кычкылтектин атомдору: коэффициент · O тамгасынан кийинки сан (сан жок болсо — 1)', 'Бардык атомдор: H менен O атомдорунун суммасы'], rows: [['2H₂O', 4, 2, 6], ['5H₂O', 10, 5, 15], ['3H₂O₂', 6, 6, 12]], hide: [[0, 0], [0, 2], [1, 1], [1, 2], [2, 1]], extra: [3, 7], end: 'Чоң сан — молекулалардын саны, кичине сан — бир молекуладагы атомдор.' },
  { q: 'Атомдор жана иондор', cols: ['Протон', 'Электрон', 'Заряды'], why: ['Протон = электрон + заряд', 'Электрон = протон − заряд: оң ион электрон жоготкон, терс ион кошуп алган', 'Заряд = протон − электрон'], rows: [['Натрий иону', 11, 10, '+1'], ['Хлор иону', 17, 18, '−1'], ['Магний иону', 12, 10, '+2'], ['Неон атому', 10, 10, '0']], hide: [[0, 2], [1, 1], [2, 1], [3, 2]], extra: ['−2', 16], end: 'Оң ион электрон жоготот, терс ион кошуп алат, нейтралдуу атомдун заряды — 0.' },
];

export const game = {
  title: 'Атомдук таблица',
  rule: 'Таблицадагы бош орунду танда, анан ылдыйдагы сандардан туурасын бас. Эки сан ашыкча — алар эч жерге туура келбейт.',
  rounds: ROUNDS,
  play({ stage, win, miss, say }, r) {
    const value = ([i, j]) => r.rows[i][j + 1];
    const tiles = shuffle([...r.hide.map(value), ...r.extra]);
    const blank = (i, j) => r.hide.findIndex(([a, b]) => a === i && b === j);
    stage.innerHTML = `<p class="q">${r.q}</p><div class="scroll"><table class="tab"><tr><th></th>${r.cols.map((c) => `<th>${c}</th>`).join('')}</tr>${r.rows.map(([name, ...v], i) => `<tr><th>${name}</th>${v.map((x, j) => `<td>${blank(i, j) < 0 ? x : `<button class="chip" data-h="${blank(i, j)}" aria-pressed="false" aria-label="${name}, ${r.cols[j]}: бош орун">?</button>`}</td>`).join('')}</tr>`).join('')}</table></div><p class="sub" style="margin:14px 0 8px">Сандар:</p><div class="chips nums">${tiles.map((x) => `<button class="chip" data-x="${x}">${x}</button>`).join('')}</div>`;
    const slots = [...stage.querySelectorAll('[data-h]')];
    let cur = null;
    let left = slots.length;
    const choose = (b) => { cur = b; slots.forEach((x) => x.setAttribute('aria-pressed', x === b)); };
    onPick(stage, '[data-h]', choose);
    onPick(stage, '[data-x]', (b) => {
      const h = r.hide[cur.dataset.h];
      const what = `${r.rows[h[0]][0]}, «${r.cols[h[1]]}»`;
      if (String(value(h)) !== b.dataset.x) return miss(`${what}: ${b.dataset.x} туура келбейт. ${r.why[h[1]]}.`);
      const td = cur.parentElement;
      slots.splice(slots.indexOf(cur), 1);
      td.innerHTML = `<b class="done">${b.dataset.x}</b>`;
      b.remove();
      if (!--left) return win(r.end);
      choose(slots[0]);
      return say(`Туура! ${what}. Дагы ${left} бош орун калды.`);
    });
    choose(slots[0]);
  },
};

const LIST = Object.values(MOLS);
const all = (m) => Object.values(m.n).reduce((a, b) => a + b, 0);
const place = (i, k) => [k > 3 ? 88 + (i % 3) * 152 : 240 + (i - (k - 1) / 2) * 152, k > 3 ? 66 + Math.floor(i / 3) * 112 : 120];

export const lab = {
  title: 'атомдорду санайбыз',
  goal: 'Заттын формуласын жана молекулалардын санын (коэффициентти) өзгөрт. Атомдорду сүрөттөн санап, эсептөө менен салыштыр.',
  model: {
    h: 260, label: 'Молекулалардын моделдери',
    params: [
      { k: 'm', label: 'Зат', options: LIST.map((m, i) => [i, `${m.f} — ${m.name}`]), value: 1 },
      { k: 'k', label: 'Молекула', min: 1, max: 6, value: 3, unit: '' },
    ],
    draw: (p) => Array.from({ length: p.k }, (_, i) => molecule(LIST[p.m], ...place(i, p.k))).join('') + t(240, 246, `${p.k > 1 ? p.k : ''}${LIST[p.m].f}`, R, 26),
    out: (p) => [...Object.entries(LIST[p.m].n).map(([e, n]) => [`${e}, ${ATOMS[e][0]}`, `${p.k} · ${n} = ${p.k * n}`]), ['Бардык атомдор', `${p.k} · ${all(LIST[p.m])} = ${p.k * all(LIST[p.m])}`]],
    note: () => 'Атомдордун саны = коэффициент · индекс. Индекси жазылбаган элементтен молекулада 1 атом бар.',
  },
  tasks: [
    { num: '6NH₃ жазуусунда бардыгы канча атом бар?', a: 24, u: 'атом', h: 'Аммиакты танда, 6 молекула кой. Бир молекулада канча атом бар?', e: '6 · 4 = 24 атом.' },
    { num: '5CH₄ жазуусунда суутектин канча атому бар?', a: 20, u: 'атом', h: 'Метанды танда, 5 молекула кой.', e: '5 · 4 = 20 атом.' },
  ],
};
