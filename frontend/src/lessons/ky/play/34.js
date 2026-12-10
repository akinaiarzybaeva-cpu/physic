/* 34-сабак (текшерүү иш). Оюн: мугалим болуп, чыгарылыштагы катаны табуу. Тажрыйба: белгисиз арабанын массасын кыймылы боюнча табуу. */
import { B, G, P, R, Y, arrow, box, line, row, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { cart } from './_move.js';

/* s — чыгарылыштын саптары, bad — катанын сабы, fix — [туурасы, калптары], why */
const ROUNDS = [
  { q: 'Көлөмү 50 см³, массасы 135 г нерсенин тыгыздыгы?', s: ['Берилди: m = 135 г, V = 50 см³', 'ρ = m / V', 'ρ = 50 / 135', 'Жооп: ρ ≈ 0,37 г/см³'], bad: 2, fix: ['135 / 50 = 2,7 г/см³', '135 · 50 = 6750 г/см³', '135 − 50 = 85 г/см³'], why: 'Формула туура жазылган, бирок сандар тескери коюлган. ρ = 2,7 г/см³ — алюминий.' },
  { q: 'Велосипедчи 36 км/саат менен 20 секунд жүрдү. Жолу?', s: ['s = v · t', 'v = 36 км/саат, t = 20 с', 's = 36 · 20', 'Жооп: s = 720 м'], bad: 2, fix: ['s = 10 · 20 = 200 м', 's = 36 : 20 = 1,8 м', 's = 129,6 · 20 = 2592 м'], why: 'Ылдамдыкты м/ска которуу унутулган: 36 км/саат = 10 м/с.' },
  { q: 'Массасы 4 кг нерсеге оңго 20 Н, солго 8 Н күч аракет этет. Ылдамдануу?', s: ['Күчтөр карама-каршы', 'F = 20 + 8 = 28 Н', 'a = F / m', 'a = 28 : 4 = 7 м/с²'], bad: 1, fix: ['F = 20 − 8 = 12 Н', 'F = 20 · 8 = 160 Н', 'F = 20 : 8 = 2,5 Н'], why: 'Карама-каршы күчтөр кемитилет: 12 Н. Анда a = 12 : 4 = 3 м/с².' },
  { q: 'Катар номери 11, массалык саны 23 болгон атомдун курамы?', s: ['Протондор: 11', 'Электрондор: 11', 'Нейтрондор: 23', 'Атом нейтралдуу'], bad: 2, fix: ['Нейтрондор: 23 − 11 = 12', 'Нейтрондор: 23 + 11 = 34', 'Нейтрондор: 11'], why: 'Массалык сан — протондор менен нейтрондордун суммасы. Бул натрий.' },
  { q: 'Массасы 60 кг космонавт Айда (g = 1,6 Н/кг). Массасы жана салмагы?', s: ['Салмак P = m · g', 'P = 60 · 1,6 = 96 Н', 'Айда масса 6 эсе азаят: 10 кг', 'Салмагы 96 Н'], bad: 2, fix: ['Масса өзгөрбөйт: 60 кг', 'Масса 6 эсе көбөйөт: 360 кг', 'Айда масса нөл'], why: 'Масса планетага көз каранды эмес, салмак гана өзгөрөт.' },
];

export const game = {
  title: 'Бүгүн сен мугалимсиң',
  rule: 'Окуучунун дептеринде бир <b>ката сап</b> бар. Адегенде ошол сапты бас, анан аны туура сап менен алмаштыр.',
  rounds: ROUNDS,
  play({ stage, win, miss, say }, r) {
    stage.innerHTML = `<p class="q">${r.q}</p><ol class="opts" style="grid-template-columns:1fr;padding:0;margin:0;list-style:none">${r.s.map((x, i) => `<li><button class="opt" data-s="${i}" style="width:100%;text-align:left">${i + 1}. ${x}</button></li>`).join('')}</ol><div data-fix hidden style="margin-top:16px"><p>Туура сапты танда:</p><div class="opts">${[r.fix[1], r.fix[0], r.fix[2]].map((x) => `<button class="opt" data-f>${x}</button>`).join('')}</div></div>`;
    onPick(stage, '[data-s]', (b) => {
      if (+b.dataset.s !== r.bad) { b.disabled = true; return miss('Бул сапта ката жок. Ар бир сапты мурункусу менен салыштыр.'); }
      stage.querySelectorAll('[data-s]').forEach((x) => { x.disabled = true; });
      b.classList.add('bad');
      stage.querySelector('[data-fix]').hidden = false;
      stage.querySelector('[data-f]').focus({ preventScroll: true });
      return say('Катаны таптың! Эми аны оңдо.');
    });
    onPick(stage, '[data-f]', (b) => {
      if (b.textContent !== r.fix[0]) { b.disabled = true; b.classList.add('bad'); return miss('Муну менен да жооп туура чыкпайт.'); }
      const bad = stage.querySelector(`[data-s="${r.bad}"]`);
      bad.className = 'opt good';
      bad.textContent = `${r.bad + 1}. ${r.fix[0]}`;
      return win(r.why);
    });
  },
};

const CARTS = [['А арабасы', 2, Y], ['Б арабасы', 5, B], ['В арабасы', 8, P]];
export const lab = {
  title: 'белгисиз массаны тап',
  goal: 'Арабалардын массасы жазылган эмес. Белгилүү күч менен түртүп, ылдамдыкты жана убакытты өлчө. Анан a = v / t жана m = F / a формулалары менен массаны эсепте.',
  model: {
    h: 220, live: true, label: 'Белгисиз араба, күч жана секундомер',
    params: [
      { k: 'c', label: 'Араба', options: CARTS.map(([n], i) => [i, n]), value: 0 },
      { k: 'F', label: 'Күч F', min: 2, max: 20, step: 2, value: 4, unit: 'Н' },
    ],
    mem: () => ({ from: null, log: [] }),
    onParam: (m) => { m.from = null; },
    actions: [{ label: () => '▶ 2 секунд түртүү', run: (p, m, time) => { m.from = time; const v = (p.F / CARTS[p.c][1]) * 2; m.log = [`${CARTS[p.c][0]}: F = ${p.F} Н, t = 2 с, v = ${num(v, 2)} м/с`, ...m.log.filter((x) => !x.startsWith(`${CARTS[p.c][0]}: F = ${p.F} Н`))].slice(0, 4); } }],
    draw(p, time, m) {
      const [name, kg, fill] = CARTS[p.c];
      const a = p.F / kg;
      const k = m.from === null ? 0 : Math.min(2, time - m.from);
      const x = 70 + ((a * k * k) / 2) * 16;
      return line(10, 160, 470, 160) + row(5, (i) => line(70 + i * 80, 160, 70 + i * 80, 168) + t(70 + i * 80, 188, i * 5, 'currentColor', 15)) + t(440, 210, 'м', 'currentColor', 15) + cart(x, 160, 84, fill, name[0]) + (k < 2 ? arrow(x - 46 - p.F * 2 - 8, 126, x - 46, 126) : '')
        + box(300, 18, 160, 50, G, 8) + t(380, 50, `t = ${num(k)} с`, '#1d2b4f', 20) + t(30, 48, `F = ${p.F} Н`, R, 20, 'start');
    },
    out: (p, time, m) => { const k = m.from === null ? 0 : Math.min(2, time - m.from); return [['Убакыт', `${num(k)} с`], ['Ылдамдык', `${num((p.F / CARTS[p.c][1]) * k, 2)} м/с`]]; },
    note: (p, m) => (m.log.length ? `<b>Өлчөө журналы:</b><br>${m.log.join('<br>')}` : 'Тажрыйба өткөр — өлчөөлөр ушул жерге жазылат. Сүрүлүү жок.'),
  },
  tasks: [
    { num: 'А арабасынын массасы?', a: 2, u: 'кг', h: 'a = v / t, анан m = F / a.', e: 'F = 4 Н: v = 4 м/с, a = 2 м/с², m = 4 : 2 = 2 кг.' },
    { num: 'Б арабасынын массасы?', a: 5, u: 'кг', h: 'Мисалы, F = 10 Н кылып көр.', e: 'F = 10 Н: v = 4 м/с, a = 2 м/с², m = 5 кг.' },
    { num: 'В арабасынын массасы?', a: 8, u: 'кг', h: 'Мисалы, F = 16 Н кылып көр.', e: 'F = 16 Н: v = 4 м/с, a = 2 м/с², m = 8 кг.' },
  ],
};
