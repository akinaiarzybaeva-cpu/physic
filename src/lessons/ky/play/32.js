/* 32-сабак. Оюн: парашютту өз убагында ачуу (чыныгы убакыттагы модель). Тажрыйба: абада түшүүнүн ылдамдык графиги. */
import { B, G, P, R, W, Y, arrow, ball, box, circ, ell, line, path, row, scene, t } from '../../art.js';
import { num } from '../../../core/board.js';
import { person } from './_move.js';
import { OK, axes, curve, onOk, panel } from './_kit.js';

const g = 9.8;
/* Абада түшүү: v' = g · (1 − v²/vt²). vt — каршылык оордук күчүнө барабарланган ылдамдык. */
const STEP = 0.02;
/* H — бийиктик, f — парашютсуз чектүү ылдамдык, o — парашют менен, limit — убакыттын чеги, с */
const ROUNDS = [
  { q: 'Биринчи секирик. Жерге <b>7 м/с</b> же андан жай кон. Шашылбай ач.', H: 1000, f: 50, o: 6, limit: 999, who: 'парашютчу' },
  { q: 'Эми <b>75 секундга</b> батып, ошол эле учурда <b>7 м/сдан</b> тез эмес кон. Эрте ачсаң, абада көпкө илинип каласың.', H: 1000, f: 50, o: 6, limit: 75, who: 'парашютчу' },
  { q: 'Спортчу башын төмөн каратып, <b>70 м/с</b> менен түшөт: каршылыгы аз. 2000 метрден секирип, <b>100 секундга</b> бат.', H: 2000, f: 70, o: 6, limit: 100, who: 'спортчу' },
  { q: 'Жардам жүгү: чоң парашют <b>4 м/ска</b> чейин жайлатат. Жүк сынбасын (7 м/с) жана <b>80 секундга</b> батсын.', H: 800, f: 45, o: 4, limit: 80, who: 'жүк' },
];
const FAST = 4, FAST_OPEN = 10; // тасма чыныгы убакыттан канча эсе тез

function sky(r, s, says) {
  const Yp = 40 + (1 - s.h / r.H) * 196;
  return scene(280, 'Парашют менен секирүү', [row(5, (i) => line(52, 40 + i * 49, 62, 40 + i * 49) + t(46, 45 + i * 49, num(r.H * (1 - i / 4), 0), 'currentColor', 14, 'end')), line(57, 40, 57, 236), box(0, 252, 480, 28, G, 0),
    path('M300 62 q10 -22 34 -14 q22 -18 40 4 q26 2 18 20 h-92 q-14 -2 0 -10', W),
    s.open ? path(`M${150} ${Yp - 36} q50 -50 100 0 Z`, P) + line(152, Yp - 36, 200, Yp - 6) + line(248, Yp - 36, 200, Yp - 6) : '', r.who === 'жүк' ? box(186, Yp - 8, 28, 24, Y, 3) : `<g transform="translate(200 ${Yp - 4}) scale(.42)">${person(0, 48, Y)}</g>`,
    s.v > 1 ? arrow(226, Yp, 226, Math.min(250, Yp + 8 + s.v * 0.8)) : '', t(300, 128, `h = ${num(s.h, 0)} м`, 'currentColor', 19, 'start'), t(300, 158, `v = ${num(s.v)} м/с`, R, 19, 'start'), t(300, 188, `t = ${num(s.time, 0)} с`, 'currentColor', 19, 'start'), t(300, 222, says, 'currentColor', 16, 'start')]);
}

export const game = {
  title: 'Парашютту өз убагында ач',
  rule: '«Секирүү» бас, бийиктикти кара жана парашютту керектүү учурда ач. Жыйынтыкты формула эсептейт: тасма чыныгы секириктен тезирээк өтөт.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pic = panel(stage, r.q, OK('▼ Секирүү'));
    const btn = stage.querySelector('[data-ok]');
    let s;
    const reset = () => { s = { h: r.H, v: 0, time: 0, open: false, on: false }; btn.textContent = '▼ Секирүү'; };
    const draw = (says = '') => { pic.innerHTML = sky(r, s, says); };
    reset();
    draw('даяр');
    onOk(stage, () => {
      if (s.on) { if (!s.open) { s.open = true; s.at = s.h; btn.textContent = 'Парашют ачылды'; } return; }
      reset();
      s.on = true;
      btn.textContent = '☂ Парашютту ачуу';
      let last = performance.now();
      const run = s;
      const frame = () => {
        if (!btn.isConnected || run !== s) return;
        const now = performance.now();
        let dt = Math.min(0.2, (now - last) / 1000) * (s.open ? FAST_OPEN : FAST);
        last = now;
        for (; dt > 0 && s.h > 0; dt -= STEP) {
          const vt = s.open ? r.o : r.f;
          s.v = Math.max(0, s.v + g * (1 - (s.v * s.v) / (vt * vt)) * Math.min(STEP, dt));
          s.h = Math.max(0, s.h - s.v * Math.min(STEP, dt));
          s.time += Math.min(STEP, dt);
        }
        if (s.h > 0) { draw(s.open ? 'парашют ачык' : 'эркин түшүү'); requestAnimationFrame(frame); return; }
        const soft = s.v <= 7, quick = s.time <= r.limit;
        draw(soft ? 'жерде' : 'өтө тез!');
        const res = `Конуу ылдамдыгы ${num(s.v)} м/с, убакыт ${num(s.time, 0)} с.`;
        if (soft && quick) { win(`${res} Каршылык оордук күчүнө барабарланганда ылдамдык өзгөрбөй калат.`); return; }
        s.on = false;
        btn.textContent = '↺ Кайра секирүү';
        miss(soft ? `${res} Парашют ${num(s.at, 0)} м бийиктикте ачылды — өтө эрте. Кийинирээк ач.` : `${res} Парашют ${s.open ? 'өтө кеч ачылды' : 'ачылган жок'}: каршылык аны жайлатып жетишкен жок.`);
      };
      requestAnimationFrame(frame);
    });
  },
};

/* Каршылык: F = C · ρ · S · v² / 2, абанын тыгыздыгы ρ = 1,2 кг/м³ */
const SHAPE = [['шар', 0.47, (x, y, r) => ball(x, y, r, Y)], ['тамчы', 0.1, (x, y, r) => path(`M${x} ${y - r * 2.2} Q${x + r * 1.1} ${y - r * 0.4} ${x + r} ${y} A${r} ${r} 0 1 1 ${x - r} ${y} Q${x - r * 1.1} ${y - r * 0.4} ${x} ${y - r * 2.2} Z`, B)], ['жалпак диск', 1.1, (x, y, r) => ell(x, y, r, 7, P)]];
const vt = (p) => Math.sqrt((2 * p.m * g) / (SHAPE[p.c][1] * 1.2 * (p.S / 100)));
export const lab = {
  title: 'абада түшүү',
  goal: 'Аба жок болсо, ылдамдык токтобой өсөр эле (үзүк сызык). Чыныгы абада эмне болот? Форманы, аянтты жана массаны өзгөрт.',
  model: {
    h: 270, live: true, label: 'Түшүп жаткан нерсе жана ылдамдыктын графиги',
    params: [
      { k: 'c', label: 'Форма', options: SHAPE.map(([n], i) => [i, n]), value: 0 },
      { k: 'm', label: 'Масса', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'кг' },
      { k: 'S', label: 'Аянт S', min: 1, max: 20, value: 5, unit: 'дм²' },
    ],
    draw(p, time) {
      const V = vt(p), k = time % 9;
      const f = (tt) => V * Math.tanh((g * tt) / V);
      const a = axes({ x: 196, y: 222, w: 264, h: 180, xm: 8, ym: 60, xs: 2, ys: 20, xl: 't, с', yl: 'v, м/с' });
      const tt = Math.min(8, k), v = f(tt);
      const F = p.m * g, f1 = F * (v / V) ** 2;
      const u = (n) => (n / F) * 52;
      return SHAPE[p.c][2](84, 130, 12 + p.S) + arrow(84, 146, 84, 150 + u(F)) + t(98, 146 + u(F), 'mg', R, 17, 'start') + (f1 > F * 0.05 ? arrow(84, 112, 84, 108 - u(f1), 'var(--ok)') + t(98, 112 - u(f1), 'Fк', 'var(--ok)', 17, 'start') : '')
        + a.svg + `<g stroke-dasharray="5 6">${path(`M${a.X(0)} ${a.Y(0)} L${a.X(60 / g)} ${a.Y(60)}`)}</g>` + curve((x) => Math.min(60, f(x)), 0, 8, a, R) + circ(a.X(tt), a.Y(Math.min(60, v)), 6, Y);
    },
    out: (p, time) => { const V = vt(p), v = V * Math.tanh((g * Math.min(8, time % 9)) / V); return [['Азыркы v', `${num(v)} м/с`], ['Каршылык', `${num(p.m * g * (v / V) ** 2, 2)} Н`], ['Оордук күчү', `${num(p.m * g, 2)} Н`], ['Чектүү ылдамдык', `${num(V)} м/с`]]; },
    note: () => 'Каршылык ылдамдыктын квадраты менен өсөт. Ал оордук күчүнө барабарланганда ылдамдык өзгөрбөй калат — график жантаюусун токтотот.',
  },
  tasks: [
    { num: 'Шар, 0,5 кг, 5 дм². Чектүү ылдамдыгы канча м/с? Моделден оку.', a: 18.6, u: 'м/с', h: 'Параметрлерди коюп, «Чектүү ылдамдыкты» оку.', e: 'Ошондо каршылык 4,9 Н болуп, оордук күчүнө барабарланат.' },
    { sort: 'Чектүү ылдамдык эмне болот?', g: { 'Өсөт': ['массаны чоңойтсок', 'шарды тамчыга алмаштырсак'], 'Азаят': ['аянтты чоңойтсок', 'шарды жалпак дискке алмаштырсак'] }, h: 'Ар бир параметрди өзүнчө өзгөртүп көр.' },
  ],
};
