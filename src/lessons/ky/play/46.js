/* 46-сабак (кайталоо). Оюн: чоңдуктарды формуланын үч бурчтугуна жайгаштыруу, анан эсептөө. Тажрыйба: лифт — жумуш, кубаттуулук, энергия, ПАК чогуу. */
import { B, D, G, P, R, Y, arrow, box, line, path, row, t } from '../../art.js';
import { mountBoard, num } from '../../../core/board.js';
import { parseNumber, shuffle } from '../../../core/practice.js';
import { art, person } from './_move.js';
import { bars } from './_kit.js';

/* top — үстүнкү чоңдук (көбөйтүндү), low — астындагы экөө, extra — ашыкчасы; ask — эсеп */
const ROUNDS = [
  { q: '<b>Жумуштун</b> үч бурчтугун толтур.', top: 'A', low: ['F', 's'], extra: ['t'], ask: 'A = 240 Дж, F = 60 Н. s канча метр?', a: 4, u: 'м', f: 's = A / F = 240 : 60 = 4 м' },
  { q: '<b>Кубаттуулуктун</b> үч бурчтугун толтур.', top: 'A', low: ['N', 't'], extra: ['s'], ask: 'N = 50 Вт, t = 2 мүнөт. A канча джоуль?', a: 6000, u: 'Дж', f: 'A = N · t = 50 · 120 = 6000 Дж' },
  { q: '<b>Туруктуу ылдамдыктагы</b> кубаттуулуктун үч бурчтугу.', top: 'N', low: ['F', 'v'], extra: ['A'], ask: 'N = 1,5 кВт, v = 5 м/с. F канча ньютон?', a: 300, u: 'Н', f: 'F = N / v = 1500 : 5 = 300 Н' },
  { q: '<b>Потенциалдык энергия</b>: mg — оордук күчү.', top: 'Eп', low: ['mg', 'h'], extra: ['v'], ask: 'Eп = 450 Дж, mg = 150 Н. h канча метр?', a: 3, u: 'м', f: 'h = Eп / (mg) = 450 : 150 = 3 м' },
  { q: '<b>ПАК</b>тын үч бурчтугу (η — бөлчөк түрүндө).', top: 'Aп', low: ['η', 'Aт'], extra: ['t'], ask: 'η = 0,8, Aт = 500 Дж. Aп канча джоуль?', a: 400, u: 'Дж', f: 'Aп = η · Aт = 0,8 · 500 = 400 Дж' },
];

export const game = {
  title: 'Формуланын үч бурчтугу',
  rule: 'Чоңдуктарды үч бурчтукка сүйрөп кой же бас. Үстүндөгүсү астындагы экөөнүн <b>көбөйтүндүсүнө</b> барабар. Табылуучу чоңдукту колуң менен жапсаң, формуласы өзү көрүнөт!',
  rounds: ROUNDS,
  play({ stage, win, miss, say }, r) {
    const all = shuffle([r.top, ...r.low, ...r.extra]);
    stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div><div data-ask hidden style="margin-top:14px"><p><b>${r.ask}</b></p></div><form class="inrow" style="margin-top:14px"><input class="num" inputmode="decimal" autocomplete="off" aria-label="Жообуң, ${r.u}" hidden><span data-u hidden>${r.u}</span><button class="btn y" data-ok>Текшерүү</button></form>`;
    const pic = stage.querySelector('[data-pic]');
    const input = stage.querySelector('input');
    let solved = false;
    const b = mountBoard(pic, {
      h: 280, label: 'Формуланын үч бурчтугу',
      tokens: all.map((k, i) => ({ id: String(i), name: k, svg: `<circle r="28" fill="${[Y, B, G, P][i]}" stroke="${D}" stroke-width="2"/><text y="7" text-anchor="middle" font-size="21" font-weight="700" fill="${D}">${k}</text>` })),
      home: (k, i) => [420, 40 + i * 66],
      zones: [{ id: 'top', x: 110, y: 20, w: 160, h: 122, max: 1 }, { id: 'l', x: 20, y: 142, w: 170, h: 120, max: 1 }, { id: 'r', x: 190, y: 142, w: 170, h: 120, max: 1 }],
      place: (z) => ({ top: [190, 102], l: [128, 202], r: [252, 202] })[z],
      draw: () => art(path('M190 14 L344 250 H36 Z', 'var(--card)'), line(106, 143, 274, 143), line(190, 143, 190, 250)),
    });
    stage.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      if (!solved) {
        const at = (z) => { const x = [...b.at].find(([, v]) => v === z); return x && all[+x[0]]; };
        if (b.at.size < 3) return miss('Үч орунду тең толтур.');
        if (at('top') !== r.top) return miss(`«${at('top')}» үстүнө туура келбейт. Кайсы чоңдук калган экөөнүн көбөйтүндүсү?`);
        if (!r.low.includes(at('l')) || !r.low.includes(at('r'))) return miss('Үстү туура, бирок астында ашыкча чоңдук турат.');
        solved = true;
        pic.inert = true;
        stage.querySelector('[data-ask]').hidden = input.hidden = stage.querySelector('[data-u]').hidden = false;
        input.focus({ preventScroll: true });
        return say(`Туура: ${r.top} = ${r.low.join(' · ')}. Эми үч бурчтукту колдонуп эсепте.`);
      }
      const v = parseNumber(input.value);
      if (Number.isNaN(v)) return miss('Жоопту сан менен жаз.');
      if (Math.abs(v - r.a) > 1e-6) return miss(`${num(v, 2)} туура эмес. Белгисизди үч бурчтукта жап: калган экөө кандай турат? Бирдиктерди да текшер.`);
      return win(`${r.f}.`);
    };
  },
};

const g = 10;
const calc = (p) => { const use = p.m * g * p.h; return { use, N: use / p.t, all: use / (p.n / 100), v: p.h / p.t }; };
export const lab = {
  title: 'лифттин толук эсеби',
  goal: 'Бир лифт — бөлүмдүн бардык формулалары. Параметрлерди өзгөртүп, кайсы чоңдуктар өзгөрүп, кайсылары өзгөрбөй турганын байка.',
  model: {
    h: 290, live: true, label: 'Лифт жүктү көтөрөт',
    params: [
      { k: 'm', label: 'Масса', min: 100, max: 500, step: 100, value: 300, unit: 'кг' },
      { k: 'h', label: 'Бийиктик', min: 3, max: 15, step: 3, value: 9, unit: 'м' },
      { k: 't', label: 'Убакыт', min: 5, max: 30, step: 5, value: 15, unit: 'с' },
      { k: 'n', label: 'ПАК', min: 50, max: 90, step: 10, value: 80, unit: '%' },
    ],
    draw(p, time) {
      const o = calc(p), k = Math.min(1, (time % (p.t / 4 + 1)) / (p.t / 4));
      const y = 264 - p.h * 13 * k;
      return line(10, 266, 230, 266) + row(6, (i) => line(60, 266 - i * 39, 160, 266 - i * 39, '4 6') + t(50, 271 - i * 39, `${i * 3}`, 'currentColor', 15, 'end')) + line(110, 10, 110, y - 64) + box(78, y - 64, 64, 62, '#dfe9f5') + `<g style="color:${D}">${person(106, y - 4, Y)}</g>` + arrow(184, 266, 184, 266 - p.h * 13) + t(196, 266 - p.h * 6.5, `${p.h} м`, 'currentColor', 17, 'start')
        + bars(276, 256, 200, [['Aп = Eп', o.use, G], ['Aт', o.all, '#e5484d']], 150000, 60, 30) + t(340, 30, 'жумуш (150 кДж чейин)', 'currentColor', 15);
    },
    out: (p) => { const o = calc(p); return [['Aп = m·g·h', `${num(o.use / 1000, 2)} кДж`], ['N = Aп / t', `${num(o.N / 1000, 2)} кВт`], ['Aт = Aп / η', `${num(o.all / 1000, 2)} кДж`], ['Жылуулукка', `${num((o.all - o.use) / 1000, 2)} кДж`]]; },
    note: () => 'Убакыт кубаттуулукту гана өзгөртөт, жумушту — жок. ПАК толук жумушту өзгөртөт, пайдалуусун — жок. Лифттин өз массасы каршы жүк менен теңдештирилген деп алдык.',
  },
  tasks: [
    { num: 'm = 400 кг, h = 15 м, t = 20 с. Пайдалуу кубаттуулук канча киловатт?', a: 3, u: 'кВт', h: 'N = m · g · h / t.', e: '400 · 10 · 15 : 20 = 3000 Вт = 3 кВт.' },
    { num: 'm = 300 кг, h = 12 м, ПАК 90%. Толук жумуш канча килоджоуль?', a: 40, u: 'кДж', h: 'Aт = Aп / η.', e: '36 кДж : 0,9 = 40 кДж.' },
  ],
};
