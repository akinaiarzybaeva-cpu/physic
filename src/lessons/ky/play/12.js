/* 12-сабак. Оюн: чокуга чыгуу (туура же жалган). Тажрыйба: практикалык текшерүү — белгисиз нерсени өлчөө. */
import { B, D, G, R, W, Y, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { XP_PER_TASK, parseNumber, shuffle } from '../../../core/practice.js';
import * as progress from '../../../core/progress.js';
import { feedback } from '../../../core/ui.js';
import { num } from '../../../core/board.js';

/* [айтым, туурабы, түшүндүрмө] — 1–11-сабактардан */
const FACTS = [
  ['Магнит талаасы — материянын бир түрү.', true, 'Материя зат жана талаа түрүндө болот.'],
  ['Гипотеза — далилденген закон.', false, 'Гипотеза — текшериле элек божомол.'],
  ['Муздун эриши — химиялык кубулуш.', false, 'Муз да, суу да — H₂O. Жаңы зат жок, демек физикалык кубулуш.'],
  ['Бир тажрыйбада бир гана шартты өзгөртүү керек.', true, 'Ошондо натыйжанын себебин так билебиз.'],
  ['Килограмм — физикалык чоңдук.', false, 'Масса — чоңдук, килограмм — анын бирдиги.'],
  ['0 менен 20нын арасында 4 бөлүк болсо, бөлүктүн баасы 5.', true, '(20 − 0) : 4 = 5.'],
  ['Бөлүгү 1 мм сызгычтын катасы 0,5 мм деп алынат.', true, 'Ката — бөлүктүн баасынын жарымы.'],
  ['1 м² = 100 см².', false, '100 · 100 = 10 000 см².'],
  ['Нерсенин жарымы гана чөксө да, V₂ − V₁ анын толук көлөмүн берет.', false, 'Чөккөн бөлүгүнүн гана көлөмүн берет.'],
  ['0,25 кг = 250 г.', true, '0,25 · 1000 = 250.'],
  ['2 саат = 120 с.', false, '2 саат = 120 мин = 7200 с.'],
  ['Суунун деңгээлин мензурканын четине жабышкан жеринен окуйбуз.', false, 'Суунун бетинин эң төмөнкү жеринен окуйбуз.'],
];
const N = 8;
const CAMP = [[50, 206], [104, 186], [140, 160], [182, 148], [214, 118], [252, 108], [276, 78], [308, 62], [336, 34]];
const mountain = (k, from) => scene(226, `Чокуга чыгуу: ${k} / ${N}`, [
  path('M0 222 L120 150 L200 110 L336 34 L400 96 L480 170 V226 H0 Z', '#b9c7da'), path('M284 63 L336 34 L374 70 L352 64 L336 78 L314 62 Z', W),
  `<path d="M${CAMP.map((p) => p.join(' ')).join(' L')}" stroke-dasharray="3 7" stroke="${D}"/>`, CAMP.map(([x, y], i) => circ(x, y, 5, i <= k ? Y : W)), line(336, 34, 336, 8), path('M336 8 h24 l-7 8 l7 8 h-24 Z', R),
  `<g transform="translate(${CAMP[k].join(' ')})">${circ(0, -22, 8, Y)}${path('M0 -14 V4 M0 4 l-7 12 M0 4 l7 12 M0 -8 l-10 8 M0 -8 l11 4 v18', 'none', D)}${from === undefined || from === k ? '' : `<animateTransform attributeName="transform" type="translate" from="${CAMP[from].join(' ')}" to="${CAMP[k].join(' ')}" dur=".8s"/>`}</g>`]);

export const game = {
  title: 'Чокуга чыгуу',
  rule: 'Айтым туурабы же жалганбы? Туура жооп сени кийинки лагерге көтөрөт, ката жоопто ордуңда каласың. Чокуга катасыз жете аласыңбы?',
  rounds: () => shuffle(FACTS).slice(0, N),
  play({ stage, mem, win, fail }, [text, truth, why]) {
    mem.k ??= 0;
    stage.innerHTML = `<div>${mountain(mem.k)}</div><p class="pitem" style="margin-top:14px">${text}</p><div class="opts"><button class="opt" data-v="true">✓ Туура</button><button class="opt" data-v="false">✗ Жалган</button></div>`;
    onPick(stage, '.opt', (b) => {
      const ok = (b.dataset.v === 'true') === truth;
      b.classList.add(ok ? 'good' : 'bad');
      if (!ok) return fail(why);
      mem.k++;
      stage.firstElementChild.innerHTML = mountain(mem.k, mem.k - 1);
      return win(why);
    });
  },
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const GIRS = [100, 50, 20, 20, 10, 5, 2, 1];
/** Массага тең гирлер, чоңунан баштап. */
function girs(m) {
  return GIRS.filter((g) => { if (g > m) return false; m -= g; return true; });
}
const variant = () => ({ c: pick([2, 5, 10]), v1: pick([4, 5, 6, 7]), dv: pick([2, 3, 4, 5]), m: pick([87, 126, 138, 152, 165, 173, 187]) });

export const lab = {
  title: 'практикалык текшерүү',
  goal: 'Белгисиз нерсе өлчөндү, бирок натыйжасын эч ким жазган жок. Куралдарды өзүң окуп, үч жоопту тап. Ар бир вариант жаңы.',
  mount(box0) {
    const key = 'lab-l12-0';
    let v;
    box0.innerHTML = '<div data-pic></div><form class="frm"></form><div class="fb" role="status"></div><button class="btn" data-new style="margin-top:14px">↻ Жаңы вариант</button>';
    const form = box0.querySelector('form');
    const fb = box0.querySelector('.fb');
    const ASK = [
      ['c', 'Мензурканын бөлүгүнүн баасы', 'мл', () => v.c, () => `Жанаша сандардын айырмасы ${5 * v.c}, алардын арасында 5 бөлүк бар.`],
      ['v', 'Нерсенин көлөмү', 'см³', () => v.dv * v.c, () => 'Эки деңгээлди окуп, айырмасын тап: V = V₂ − V₁.'],
      ['m', 'Нерсенин массасы', 'г', () => v.m, () => 'Тараза тең салмакта. Гирлердин массаларын кош.'],
    ];
    const tube = (x, k, label, stone) => {
      const y = (i) => 206 - i * 13;
      return `<rect x="${x + 2}" y="${y(k)}" width="66" height="${206 - y(k)}" stroke="none" style="fill:${B}" fill-opacity=".8"/>` + path(`M${x} 14 V208 H${x + 70} V14`) + row(15, (i) => line(x, y(i), x + (i % 5 ? 10 : 18), y(i)) + (i % 5 ? '' : t(x - 7, y(i) + 5, i * v.c, 'currentColor', 15, 'end'))) + (stone ? path(`M${x + 24} 198 l6 -16 l18 -2 l8 14 l-6 10 h-20 Z`, G) : '') + t(x + 35, 230, label, 'currentColor', 16);
    };
    const draw = () => {
      const w = girs(v.m);
      box0.querySelector('[data-pic]').innerHTML = scene(240, 'Эки мензурка: нерсе салганга чейин жана кийин. Тең салмактагы тараза', [
        tube(44, v.v1, 'чейин'), tube(168, v.v1 + v.dv, 'кийин', true),
        line(366, 50, 366, 206), line(330, 208, 402, 208), line(290, 56, 442, 56), circ(366, 56, 6, R), path('M290 56 L262 150 H318 Z M442 56 L412 150 H472 Z'), path('M276 149 l6 -16 l18 -2 l8 14 v4 Z', G),
        w.map((g, i) => box(414 + (i % 2) * 28, 127 - Math.floor(i / 2) * 23, 27, 22, Y, 3) + t(427.5 + (i % 2) * 28, 143 - Math.floor(i / 2) * 23, g, D, 13)), t(442, 180, 'гирлер, г', 'currentColor', 15)]);
    };
    const start = () => {
      v = variant();
      draw();
      fb.className = 'fb';
      form.innerHTML = `${ASK.map(([k, label, u]) => `<label class="fld">${label}, ${u}<input name="${k}" class="num" inputmode="decimal" autocomplete="off"></label>`).join('')}<button class="btn y">Текшерүү</button>`;
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const wrong = ASK.filter(([k, , , answer]) => {
        const ok = Math.abs(parseNumber(form.elements[k].value) - answer()) < 1e-9;
        form.elements[k].setAttribute('aria-invalid', !ok);
        return !ok;
      });
      if (wrong.length) return feedback(fb, false, wrong.map(([, label, , , hint]) => `<b>${label}:</b> ${hint()}`).join('<br>'));
      const first = progress.solveTask(key, XP_PER_TASK);
      form.querySelectorAll('input, button').forEach((x) => { x.disabled = true; });
      return feedback(fb, true, `<b>Үч жооп тең туура!</b> c = ${v.c} мл; V = ${(v.v1 + v.dv) * v.c} − ${v.v1 * v.c} = ${v.dv * v.c} см³; m = ${girs(v.m).join(' + ')} = ${num(v.m)} г.${first ? ` <b>+${XP_PER_TASK} XP</b>` : ''}`);
    };
    box0.querySelector('[data-new]').onclick = start;
    start();
  },
};
