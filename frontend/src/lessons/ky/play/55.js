/* 55-сабак. Оюн: амперметрди туура жерге туташтырып, өлчөө чегин тандап, шкаланы окуу. Тажрыйба: батарейкалар, лампалар жана амперметр. */
import { D, R, W, Y, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { parseNumber } from '../../../core/practice.js';
import { bulb, panel } from './_kit.js';

/** Амперметрдин шкаласы: 30 бөлүк, max — өлчөө чеги */
const dial = (x, y, r, max, v) => {
  const A = (k) => Math.PI * (1 - Math.min(1.04, k));
  const p = (k, q) => [(x + Math.cos(A(k)) * q).toFixed(1), (y - Math.sin(A(k)) * q).toFixed(1)];
  return path(`M${x - r - 16} ${y + 24} V${y - 8} A${r + 16} ${r + 16} 0 0 1 ${x + r + 16} ${y - 8} V${y + 24} Z`, W) + `<g style="color:${D}">${row(31, (i) => { const [a, b] = p(i / 30, r), [c, d] = p(i / 30, r - (i % 5 ? 7 : 14)); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke-width="1.6"/>`; })}${row(7, (i) => { const [a, b] = p(i / 6, r - 27); return t(a, +b + 5, num((max * i) / 6, 1), D, 14); })}${t(x, y - r * 0.32, 'A', D, 20)}</g><line x1="${x}" y1="${y}" x2="${p(v / max, r - 5)[0]}" y2="${p(v / max, r - 5)[1]}" style="stroke:${R}" stroke-width="3"/>` + circ(x, y, 5, D);
};
const RANGE = [0.6, 3];
/* spots: [x, y, аты, ток же null (кыска туташуу)]; ok — туура орун */
const ONE = { w: 'M214 40 H80 V170 H223 M257 170 H400 V40 H266', lamps: [[240, 170]] };
const TWO = { w: 'M214 40 H80 V170 H223 M257 170 H400 V40 H266 M80 110 H223 M257 110 H400', lamps: [[240, 110, 'Л₁'], [240, 170, 'Л₂']] };
const ROUNDS = [
  { q: 'Лампа аркылуу өткөн токту өлчө.', c: ONE, spots: [[330, 170, 'лампа менен ырааттуу', 0.4], [240, 120, 'лампага жарыш', null]], ok: 0 },
  { q: 'Эки лампанын <b>жалпы</b> тогун өлчө.', c: TWO, spots: [[330, 110, 'биринчи лампанын жолунда', 0.5], [140, 40, 'батареянын жанында, жалпы зымда', 1.7], [330, 170, 'экинчи лампанын жолунда', 1.2]], ok: 1 },
  { q: '<b>Биринчи лампанын</b> (Л₁) гана тогун өлчө.', c: TWO, spots: [[330, 170, 'экинчи лампанын жолунда', 1.2], [340, 40, 'жалпы зымда', 1.76], [330, 110, 'биринчи лампанын жолунда', 0.56]], ok: 2 },
];

export const game = {
  title: 'Амперметрди туташтыр',
  rule: 'Үч иш кыл: <b>1)</b> «A» белгиси бар орундардын туурасын бас; <b>2)</b> өлчөө чегин танда; <b>3)</b> көрсөтүүнү окуп жаз.',
  rounds: ROUNDS,
  play({ stage, win, miss, say }, r) {
    const pic = panel(stage, r.q, '<div data-low></div>');
    const low = stage.querySelector('[data-low]');
    const real = r.spots[r.ok][3];
    const good = RANGE.find((x) => real <= x);
    const draw = (chosen) => {
      pic.innerHTML = scene(210, 'Чынжыр жана амперметрдин мүмкүн болгон орундары', [path(r.c.w), line(214, 18, 214, 62), line(226, 28, 226, 52), line(254, 18, 254, 62), line(266, 28, 266, 52), line(226, 40, 254, 40), r.spots.map((s, i) => (s[3] === null && chosen === undefined ? path(`M190 170 V${s[1]} H${s[0] - 20} M${s[0] + 20} ${s[1]} H290 V170`) : '') + (chosen === undefined ? `<g class="hot" tabindex="0" role="button" data-s="${i}" aria-label="Амперметр ${s[2]}">${circ(s[0], s[1], 21, Y)}${t(s[0], s[1] + 8, 'A', D, 22)}</g>` : i === chosen ? circ(s[0], s[1], 21, Y) + t(s[0], s[1] + 8, 'A', D, 22) : '')), r.c.lamps.map(([x, y, n]) => bulb(x, y, 0.6) + (n ? t(x - 44, y - 8, n, 'currentColor', 17) : ''))], 'group');
      onPick(pic, '[data-s]', (g) => {
        const i = +g.dataset.s, s = r.spots[i];
        if (s[3] === null) miss('Амперметр лампага жарыш туташса, ток дээрлик толугу менен ал аркылуу өтөт: куралга зыян, лампа өчөт. Амперметр ырааттуу туташат.');
        else if (i !== r.ok) miss(`Бул жерде амперметр башка токту өлчөйт: ал ${s[2]} турат. Керектүү ток кайсы зым аркылуу өтөрүн издеп тап.`);
        else { say('Орду туура. Эми өлчөө чегин танда.'); draw(i); range(); }
      });
    };
    const range = () => {
      low.innerHTML = `<p style="margin:14px 0 6px">Өлчөө чеги:</p><div class="chips">${RANGE.map((x) => `<button class="chip" data-m="${x}">${num(x, 1)} А</button>`).join('')}</div>`;
      onPick(low, '[data-m]', (b) => {
        const m = +b.dataset.m;
        if (m < real) { miss('Жебе шкаланын чегинен чыгып кетти: ток бул чектен чоң. Дароо чоң чекке которул.'); return; }
        if (m !== good) { miss('Жебе араң кыймылдады: ток кичине. Так окуу үчүн кичине чекти танда.'); return; }
        say('Эми жебени окуп жаз. Адегенде бир бөлүктүн баасын тап.');
        read(m);
      });
    };
    const read = (m) => {
      low.innerHTML = `${scene(190, 'Амперметрдин шкаласы', [dial(240, 156, 118, m, real)])}<form class="inrow" style="margin-top:10px"><input class="num" inputmode="decimal" aria-label="Ток күчү, ампер" placeholder="?"> <b>А</b> <button class="btn y">Текшерүү</button></form>`;
      low.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        const v = parseNumber(low.querySelector('input').value);
        if (Math.abs(v - real) < m / 60 - 1e-9) win(`${num(real, 2)} А. Бир бөлүк — ${num(m, 1)} : 30 = ${num(m / 30, 2)} А.`);
        else miss(`Нөлдөн ${num(m, 1)} Ага чейин 30 бөлүк, демек бир бөлүк ${num(m / 30, 2)} А. Жебеге чейинки бөлүктөрдү сана.`);
      };
      low.querySelector('input').focus({ preventScroll: true });
    };
    draw();
  },
};

/* Лампалар бирдей, каршылыгы 5 Ом деп алынды */
const amp = (p) => (1.5 * p.c) / (5 * p.l);
export const lab = {
  title: 'токту эмне өзгөртөт?',
  goal: 'Батарейкалардын жана лампалардын санын өзгөртүп, амперметрди <b>өзүң оку</b>. Амперметрди лампанын экинчи жагына жылдырсаң, көрсөтүү өзгөрөбү?',
  model: {
    h: 320, label: 'Амперметр туташкан чынжыр жана анын шкаласы',
    params: [
      { k: 'c', label: 'Батарейка', min: 1, max: 3, value: 1, unit: '' },
      { k: 'l', label: 'Лампалар', min: 1, max: 3, value: 1, unit: '' },
      { k: 'm', label: 'Чеги', options: [[0.6, '0,6 А'], [3, '3 А']], value: 0.6 },
      { k: 's', label: 'Амперметр', options: [[0, 'лампалардан мурун'], [1, 'лампалардан кийин']], value: 0 },
    ],
    draw: (p) => path('M60 30 V120 H420 V30 Z') + row(p.c, (i) => { const x = 240 + (i - (p.c - 1) / 2) * 34; return `<rect x="${x - 6}" y="14" width="12" height="32" style="fill:var(--paper, var(--card));stroke:none"/>` + line(x - 6, 12, x - 6, 48) + line(x + 6, 20, x + 6, 40); }) + row(p.l, (i) => bulb(240 + (i - (p.l - 1) / 2) * 70, 120, Math.min(1, (amp(p) / 0.6) ** 1.5), 16)) + circ(p.s ? 420 : 60, 76, 20, Y) + t(p.s ? 420 : 60, 84, 'A', D, 21) + dial(240, 284, 104, p.m, amp(p)),
    out: (p) => [['Бир бөлүктүн баасы', `${num(p.m / 30, 2)} А`], ['Жебе', amp(p) > p.m + 1e-9 ? 'чектен чыкты!' : 'шкалада']],
    note: (p) => (amp(p) > p.m + 1e-9 ? 'Чек жетишсиз: чыныгы амперметр бузулушу мүмкүн. 3 Ага которул.' : 'Ырааттуу чынжырдын <b>бардык жеринде ток бирдей</b>: лампа токту «жеп койбойт». Лампа канчалык көп болсо, ток ошончолук аз.'),
  },
  tasks: [
    { num: '2 батарейка, 1 лампа. Амперметр канчаны көрсөтөт?', a: 0.6, u: 'А', h: 'Моделге коюп, шкаланы оку.', e: '30 бөлүктүн баары: 0,6 А.' },
    { num: '1 батарейка, 1 лампа. Ток күчү канча?', a: 0.3, u: 'А', h: 'Чеги 0,6 А болсо, бир бөлүк — 0,02 А.', e: '15 бөлүк · 0,02 = 0,3 А.' },
  ],
};
