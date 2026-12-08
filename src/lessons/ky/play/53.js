/* 53-сабак. Оюн: керектүү заряд өткөндө токту токтотуу. Тажрыйба: зымдын кесилиши аркылуу өткөн электрондорду эсептөө. */
import { B, C, D, R, W, Y, arrow, box, circ, line, path, row, scene, t } from '../../art.js';
import { num } from '../../../core/board.js';
import { onOk, OK, panel } from './_kit.js';
import { wrap } from './_move.js';

/* I(t) бөлүктөрү: [качантан, ампер]. q — керектүү заряд */
const ROUNDS = [
  { q: 'Аккумуляторго <b>12 Кл</b> заряд бер. Ток күчү — 4 А.', need: 12, I: [[0, 4]] },
  { q: 'Конденсаторго <b>10 Кл</b> керек. Ток күчү — 2 А.', need: 10, I: [[0, 2]] },
  { q: 'Телефонго <b>3 Кл</b> бер. Ток күчү — <b>500 мА</b>. Адегенде ампер менен туюнт.', need: 3, I: [[0, 0.5]] },
  { q: '<b>14 Кл</b> керек. Ток күчү алгач 2 А, <b>3-секунддан кийин</b> 4 А болот.', need: 14, I: [[0, 2], [3, 4]] },
];
const charge = (I, time) => I.reduce((s, [from, a], k) => s + a * Math.max(0, Math.min(time, I[k + 1]?.[0] ?? Infinity) - from), 0);
const now = (I, time) => I.findLast(([from]) => time >= from)[1];
/** Керектүү заряд качан өтөт, с */
export const when = (r) => { let x = 0; while (charge(r.I, x) < r.need - 1e-6) x += 0.01; return x; };

const SLIP = 0.4; // колдун кечигүүсү, с

export const game = {
  title: 'Өз убагында токтот',
  rule: 'Заряддын эсептегичи жабык. I = q / t формуласынан убакытты тап, токту кош да, секундомер ошол убакытка жеткенде <b>токтот</b>. ±0,4 секунд кечирилет.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pic = panel(stage, r.q, OK('▶ Токту кошуу'));
    const btn = stage.querySelector('[data-ok]');
    let on = false, from = 0;
    const paint = (time, open) => {
      const q = charge(r.I, time);
      pic.innerHTML = scene(216, `Секундомер: ${num(time, 1)} с`, [box(12, 88, 216, 50, B, 25), row(8, (i) => { const x = 28 + wrap(i * 24 + time * now(r.I, time) * 14, 180); return circ(x, 102 + ((i * 11) % 24), 7, W) + t(x, 107 + ((i * 11) % 24), '−', D, 15); }), on ? arrow(50, 160, 180, 160) : '', t(120, 72, `I = ${num(now(r.I, time), 1)} А`, 'currentColor', 20),
        box(290, 20, 176, 64, D, 10), t(378, 62, `${num(time, 1)} с`, '#ffd84d', 30), box(290, 108, 176, 84, C, 10), open ? box(290, 192 - Math.min(84, (q / r.need) * 56), 176, Math.min(84, (q / r.need) * 56), Y, 10) : '', line(290, 136, 466, 136, '5 5'), t(378, 164, open ? `${num(q, 1)} Кл` : '? Кл', open ? D : 'currentColor', 26), t(282, 141, `${r.need} Кл`, R, 16, 'end')]);
    };
    const tick = () => {
      if (!on || !btn.isConnected) return;
      const time = (performance.now() - from) / 1000;
      if (time > 14) { stop(time); return; }
      paint(time);
      requestAnimationFrame(tick);
    };
    const stop = (time) => {
      on = false;
      paint(time, true);
      btn.textContent = '↻ Кайра кошуу';
      const d = time - when(r);
      if (Math.abs(d) <= SLIP) win(`${num(charge(r.I, time), 1)} Кл өттү. ${r.I.length > 1 ? '3 секундда 2 · 3 = 6 Кл, калган 8 Кл 4 А менен 2 секундда: t = 5 с.' : `t = q / I = ${r.need} : ${num(r.I[0][1], 1)} = ${num(when(r), 1)} с.`}`);
      else miss(`${num(time, 1)} секундда ${num(charge(r.I, time), 1)} Кл өттү — ${d > 0 ? 'ашып кетти' : 'аз'}. Убакытты алдын ала эсепте: ${r.I.length > 1 ? 'адегенде биринчи 3 секунддагы зарядды тап.' : 't = q / I.'}`);
    };
    onOk(stage, () => {
      if (on) { stop((performance.now() - from) / 1000); return; }
      on = true;
      from = performance.now();
      btn.textContent = '■ Токтотуу';
      tick();
    });
    paint(0);
  },
};

const E = 1.6e-19; // электрондун заряды, Кл
export const lab = {
  title: 'өткөн электрондорду эсептейбиз',
  goal: 'Ток күчүн жана убакытты өзгөрт. Кесилиш аркылуу канча заряд жана канча электрон өттү?',
  model: {
    h: 200, live: true, label: 'Зымдагы электрондордун багытталган кыймылы',
    params: [
      { k: 'I', label: 'Ток күчү', min: 0, max: 5, step: 0.1, value: 1, unit: 'А', d: 1 },
      { k: 't', label: 'Убакыт', min: 1, max: 60, value: 10, unit: 'с' },
    ],
    draw: (p, time) => box(10, 50, 460, 80, '#e8b48a', 40) + row(14, (i) => circ(40 + i * 31, 70 + (i % 2) * 40, 10, '#f3d3ba') + t(40 + i * 31, 75 + (i % 2) * 40, '+', D, 15)) + row(16, (i) => { const x = 24 + wrap(i * 27.5 - time * p.I * 16 + Math.sin(time * 5 + i) * 3, 432); return circ(x, 64 + ((i * 23) % 54) + Math.cos(time * 6 + i * 2) * 3, 7, B) + t(x, 69 + ((i * 23) % 54) + Math.cos(time * 6 + i * 2) * 3, '−', D, 15); }) + `<g stroke-width="3">${path('M240 34 V146', 'none', R)}</g>` + t(240, 26, 'кесилиш', R, 16) + (p.I ? arrow(330, 160, 150, 160, '#2563c9') + t(240, 184, 'электрондор', 'currentColor', 16) + arrow(400, 22, 460, 22) + t(392, 28, 'I', 'currentColor', 18, 'end') : t(240, 178, 'ток жок: электрондор баш аламан гана кыймылдайт', 'currentColor', 15)),
    out: (p) => [['Заряд q = I · t', `${num(p.I * p.t, 1)} Кл`], ['Электрондор', p.I ? `${num((p.I * p.t) / E / 1e18, 2)} · 10¹⁸` : '0']],
    note: () => 'Токтун багыты деп <b>оң</b> заряддардын багыты алынат, ошондуктан I жебеси электрондордун кыймылына каршы. Сүрөттө электрондор өтө аз жана тез: чыныгы зымда алар секундуна миллиметрдин бөлүгүн гана өтөт.',
  },
  tasks: [
    { num: '2 А ток 30 секунд акты. Канча заряд өттү?', a: 60, u: 'Кл', h: 'q = I · t.', e: '2 · 30 = 60 Кл.' },
    { num: '1 Кл зарядда канча электрон бар? Жоопту 10¹⁸ менен бер.', a: 6.25, u: '· 10¹⁸', h: 'Моделде I = 0,1 А, t = 10 с кой. Же 1 : (1,6 · 10⁻¹⁹).', e: '1 : (1,6 · 10⁻¹⁹) = 6,25 · 10¹⁸.' },
  ],
};
