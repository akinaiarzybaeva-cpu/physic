/* 61-сабак. Оюн: кеменин капитаны ташкындын графиги боюнча убакыт тандайт. Тажрыйба: Ай менен Күндүн орду жана ташкындын күчү. */
import { B, C, D, P, R, W, Y, box, circ, ell, line, path, scene, t } from '../../art.js';
import { num } from '../../../core/board.js';
import { OK, axes, curve, onOk, panel, sliders } from './_kit.js';
import { film } from './_move.js';
import { MONTH, lit, phaseName } from './_sky.js';

const T = 12.42; // эки ташкындын арасы, саат
const clock = (x) => { const m = Math.round(x * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
/* peak — биринчи ташкын, саат; base ± amp — суунун тереңдиги, м */
const depth = (r, x) => r.base + r.amp * Math.cos((2 * Math.PI * (x - r.peak)) / T);
/* need — керектүү тереңдик (low — андан тайыз), stay — канча саат сакталышы керек; next — эртеңки ташкынды болжоо */
const ROUNDS = [
  { q: 'Кемеге <b>6 м</b> тереңдик керек. Портко кирүү убактысын танда.', peak: 5, base: 5, amp: 2, need: 6, stay: 0, value: 12, why: 'Ташкындын чокусуна жакын учурда суу жетиштүү.' },
  { q: 'Кеме портто <b>3 саат</b> турат, ошол убакытта тереңдик <b>6 мден</b> кем болбосун.', peak: 5, base: 5, amp: 2.4, need: 6, stay: 3, value: 8, why: 'Чокудан 1,5 саат мурун келип, 1,5 саат кийин кетүү эң ишенимдүү.' },
  { q: 'Жээктен үлүл чогултабыз: <b>2 саат</b> бою суу <b>1 мден</b> тайыз болсун.', peak: 3, base: 2, amp: 1.6, need: 1, stay: 2, low: true, value: 2, why: 'Суунун тартылышы ташкындан болжол менен 6 саат 12 мүнөт кийин болот.' },
  { q: 'Бүгүн ташкындын чокусу <b>саат 3:00дө</b>. <b>Эртең</b> түнкү чокуну канчада күтөбүз? График бүгүнкү гана күндү көрсөтөт.', peak: 3, base: 3, amp: 2, stay: 0, next: true, value: 3, why: 'Ай Жерди айланып жылып турат, ошондуктан ташкындар күн сайын болжол менен 50 мүнөткө кечигет: 3:50.' },
];
const fits = (r, x) => {
  if (r.next) return Math.abs(x - 3.84) < 0.3;
  for (let k = 0; k <= r.stay + 1e-9; k += 0.25) { const d = depth(r, x + k); if (r.low ? d > r.need : d < r.need) return false; }
  return true;
};

export const game = {
  title: 'Портко качан кирем?',
  rule: 'График — порттогу суунун тереңдиги. Слайдер менен убакытты танда да, ишти башта. Суу жетпесе, кеме кумга отуруп калат!',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const par = [{ k: 't', label: 'Убакыт', min: 0, max: 24 - r.stay, step: 0.25, value: r.value, unit: 'саат', d: 2 }];
    let x = r.value;
    const pic = panel(stage, r.q, sliders.html(61, par) + OK('▶ Баштоо'));
    const ax = axes({ x: 46, y: 164, w: 410, h: 112, xm: 24, ym: 8, xs: 3, ys: 2, xl: 'саат', yl: 'тереңдик, м' });
    const boat = (go, y, tilt) => `<g transform="translate(${(20 + go * 250).toFixed(1)} ${y.toFixed(1)}) rotate(${tilt})">${path('M0 0 H110 L94 16 H14 Z', R)}${box(36, -20, 40, 20, W, 2)}${line(62, -20, 62, -36)}</g>`;
    const paint = (go = 0, ok = true) => {
      const d = r.next ? r.base + r.amp : depth(r, x);
      const top = 324 - d * 9;
      pic.innerHTML = scene(340, 'Суунун тереңдигинин графиги жана порт', [ax.svg, curve((v) => depth(r, v), 0, 24, ax, '#4a8fd6'), r.next ? '' : `<g style="color:${R}">${line(46, ax.Y(r.need), 456, ax.Y(r.need), '6 5')}</g>`, `<rect x="${ax.X(x) - (r.stay ? 0 : 1.5)}" y="52" width="${Math.max(3, (r.stay / 24) * 410)}" height="112" style="fill:${R}" fill-opacity="${r.stay ? 0.22 : 0.9}" stroke="none"/>`, t(Math.min(430, Math.max(190, ax.X(x))), 34, r.next ? `эртең ${clock(x)}` : clock(x), R, 18),
        box(-4, top, 488, 350 - top, B, 0), box(-4, 324, 488, 30, '#d9b98a', 0), r.low ? circ(60 + go * 160, 316, 7, P) + circ(120 + go * 200, 317, 6, P) : boat(go, ok ? top - 6 : 308, ok ? 0 : 7), r.next ? '' : t(444, top - 8, `${num(d, 1)} м`, 'currentColor', 17)]);
    };
    sliders.wire(stage, 61, par, (p) => { x = p.t; paint(); });
    onOk(stage, () => {
      const ok = fits(r, x);
      film(stage, 1, (k) => paint(k, r.next || r.low || ok || k < 1), () => {
        if (ok) win(r.why);
        else if (r.next) miss('Жер бир айланганча Ай да бир аз жылып кетет. Жер аны «кууп жетиши» үчүн дагы 50 мүнөттөй керек.');
        else miss(`${clock(x)}дө тереңдик ${num(depth(r, x), 1)} м${r.stay ? `, ${r.stay} сааттан кийин ${num(depth(r, x + r.stay), 1)} м` : ''}. ${r.low ? 'Ийри сызык кызыл сызыктан (1 м) төмөн турган убакытты изде.' : `Ийри сызык кызыл сызыктан (${r.need} м) жогору турган убакытты изде.`}`);
      });
    });
  },
};

const S = 0.46; // Күндүн ташкын таасири Айдыкына салыштырмалуу
const range = (d) => Math.sqrt(1 + S * S + 2 * S * Math.cos((4 * Math.PI * d) / MONTH));
export const lab = {
  title: 'Күн менен Ай бирге тартканда',
  goal: 'Айды айлантып, ташкындын күчүн байка. Кайсы фазаларда ташкын эң күчтүү?',
  model: {
    h: 270, label: 'Күн, Ай, Жер жана суунун дөмпөйүшү',
    params: [{ k: 'd', label: 'Күн өттү', min: 0, max: 29, value: 4, unit: 'сутка' }],
    draw(p) {
      const a = Math.PI + (2 * Math.PI * p.d) / MONTH; // жаңы Айда Ай Күн жакта
      const k = range(p.d);
      const tilt = 0.5 * Math.atan2(Math.sin(2 * a), Math.cos(2 * a) + S); // эки таасирдин натыйжалуу багыты
      const [mx, my] = [270 + Math.cos(a) * 108, 135 - Math.sin(a) * 108];
      return circ(-40, 135, 90, Y) + t(22, 141, 'Күн', D, 18) + ell(270, 135, 108, 108, 'none', '4 6') + `<g transform="rotate(${((-tilt * 180) / Math.PI).toFixed(1)} 270 135)">${ell(270, 135, 46 + 18 * k, 46 - 6 * k, B)}</g>` + lit(270, 135, 32, '#93d3a2') + lit(mx, my, 13, W) + t(mx + (mx > 270 ? 20 : -20), my + 6, 'Ай', 'currentColor', 16, mx > 270 ? 'start' : 'end') + box(436, 50, 22, 160, C, 3) + box(436, 210 - (k / 1.5) * 160, 22, (k / 1.5) * 160, B, 3) + t(447, 232, 'күчү', 'currentColor', 15);
    },
    out: (p) => [['Айдын фазасы', phaseName(p.d)], ['Ташкындын күчү', `${num(range(p.d), 2)} (Ай өзү — 1)`]],
    note: (p) => (range(p.d) > 1.35 ? 'Күн, Ай жана Жер бир сызыкта: таасирлери <b>кошулат</b> — күчтүү ташкын.' : range(p.d) < 0.65 ? 'Күн менен Ай тик бурчта: бири-бирин <b>алсыратат</b> — алсыз ташкын.' : 'Күн Айдан алда канча оор, бирок өтө алыс, ошондуктан анын ташкын таасири Айдыкынан эки эседей алсыз.') + ' Дөмпөйүү өтө чоңойтулуп тартылган.',
  },
  tasks: [
    { sort: 'Ташкын кандай болот?', g: { 'Күчтүү': ['жаңы Айда', 'толук Айда'], 'Алсыз': ['биринчи чейректе', 'акыркы чейректе'] }, h: 'Фазаны моделден оку, күчүн салыштыр.' },
    { num: 'Эң күчтүү ташкындын күчү канча (моделдеги сан, 0-күн)?', a: 1.46, u: '', h: 'Слайдерди 0гө кой.', e: 'Айдыкы 1 + Күндүкү 0,46 = 1,46.' },
  ],
};
