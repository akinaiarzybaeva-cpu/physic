/* 45-сабак. Оюн: американдык дөбөнүн башталыш бийиктигин тандоо. Тажрыйба: идиш сымал жолдо тоголонгон шар жана үч энергия. */
import { B, G, P, R, Y, ball, box, circ, line, path, row, scene, t } from '../../art.js';
import { num } from '../../../core/board.js';
import { film } from './_move.js';
import { OK, bars, onOk, panel, sliders } from './_kit.js';

const g = 10;
/* Жол беш чекиттен өтөт: старт h0, анан pts бийиктиктери. loss — старттан финишке чейин сүрүлүүгө кеткен бийиктик (м), бир калыпта бөлүнөт.
   Максат: i-чекитте (A = 1, B = 2, …) ылдамдык v болсун. */
const ROUNDS = [
  { q: 'Сүрүлүү жок. Вагон түбүндө (A чекитинде) <b>10 м/с</b> ылдамдык алсын.', pts: [0, 3, 0, 2], loss: 0, i: 1, v: 10, why: 'm · g · h = m · v² / 2, демек h = v² / (2g) = 100 : 20 = 5 м. Масса кыскарып кетти!' },
  { q: 'Сүрүлүү жок. B дөбөсү <b>3 м</b>. Анын үстүндө вагон <b>6 м/с</b> менен өтсүн.', pts: [0, 3, 0, 2], loss: 0, i: 2, v: 6, why: 'v² / (2g) = 36 : 20 = 1,8 м. Демек старт B дөбөсүнөн 1,8 м бийик: 3 + 1,8 = 4,8 м.' },
  { q: 'Сүрүлүү жок. B чекитинде <b>тереңдиги 1 м чуңкур</b> бар (h = −1 м). Ал жерде <b>12 м/с</b> болсун.', pts: [0, -1, 1, 0], loss: 0, i: 2, v: 12, why: 'v² / (2g) = 144 : 20 = 7,2 м түшүү керек: −1 + 7,2 = 6,2 м.' },
  { q: 'Эми сүрүлүү бар: A чекитине чейин энергиянын <b>1 м бийиктикке барабар</b> бөлүгү жылуулукка кетет. A чекитинде <b>8 м/с</b> болсун.', pts: [0, 2, 0, 1], loss: 4, i: 1, v: 8, why: 'v² / (2g) = 64 : 20 = 3,2 м, ага сүрүлүүгө кеткен 1 метрди кош: 4,2 м.' },
];
const P1 = [{ k: 'h', label: 'Старт h', min: 1, max: 8, step: 0.2, value: 2, unit: 'м' }];
const XS = [34, 134, 234, 334, 434];
const Yh = (h) => 216 - h * 22;
const part = (k) => { const i = Math.min(3, Math.floor(k * 4)); return [i, (1 - Math.cos(Math.PI * (k * 4 - i))) / 2]; };
const hAt = (hs, k) => { const [i, u] = part(k); return hs[i] + (hs[i + 1] - hs[i]) * u; };
const lost = (r, k) => { const [i, u] = part(k); return (r.loss / 4) * (i + u); };
const speed2 = (r, hs, k) => 2 * g * (hs[0] - hAt(hs, k) - lost(r, k));
const track = (r, h0, k) => {
  const hs = [h0, ...r.pts];
  const pts = row(81, (i) => `${i ? ' L' : 'M'}${34 + i * 5} ${Yh(hAt(hs, i / 80)).toFixed(1)}`);
  const v2 = speed2(r, hs, k);
  const x = 34 + k * 400, y = Yh(hAt(hs, k));
  return scene(276, 'Американдык дөбө', [path(`${pts} V262 H34 Z`, '#dfe9f5'), line(20, Yh(0), 466, Yh(0), '4 6'), ['A', 'B', 'C', 'D'].map((s, i) => circ(XS[i + 1], Yh(r.pts[i]), 4, R) + t(XS[i + 1] - (i === 3 ? 12 : 0), Yh(r.pts[i]) + 24, s, '#1d2b4f', 17)), box(x - 15, y - 22, 30, 18, Y, 5), circ(x - 8, y - 4, 4), circ(x + 8, y - 4, 4), t(464, 24, `v = ${num(Math.sqrt(Math.max(0, v2)))} м/с`, R, 19, 'end'), t(464, 48, `h = ${num(hAt(hs, k))} м`, 'currentColor', 17, 'end')]);
};

export const game = {
  title: 'Дөбөнүн долбоорчусу',
  rule: 'Вагон моторсуз түшөт. Старттын бийиктигин тандап, белгиленген чекитте <b>керектүү ылдамдыкты</b> ал. g = 10 м/с².',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const pic = panel(stage, r.q, sliders.html(45, P1) + OK('▶ Вагонду коё берүү'));
    const read = sliders.wire(stage, 45, P1, (p) => { pic.innerHTML = track(r, p.h, 0); });
    onOk(stage, () => {
      const { h } = read();
      const hs = [h, ...r.pts];
      const goal = r.i / 4;
      let stop = goal;
      for (let k = 0.01; k < goal; k += 0.01) if (speed2(r, hs, k) < 0) { stop = k; break; }
      film(stage, 1.8, (s) => { const u = s / 1.8; pic.innerHTML = track(r, h, stop * u * u * (3 - 2 * u)); }, () => {
        const v = Math.sqrt(Math.max(0, speed2(r, hs, goal)));
        if (stop < goal || speed2(r, hs, goal) < 0) miss('Вагон дөбөгө жетпей токтоду: энергиясы жетпейт. Стартты бийигирээк кыл.');
        else if (Math.abs(v - r.v) > 0.11) miss(`Ылдамдык ${num(v)} м/с болду, ${r.v} м/с керек. h = v² / (2g) формуласы менен канча түшүү керек экенин тап.`);
        else win(r.why);
      });
    });
  },
};

/* Циклоида сымал чуңкур: шардын жол боюнча кыймылы — так гармоникалык, y = s² / (8r) */
const RR = 1, OM = Math.sqrt(g / (4 * RR));
const pos = (th) => [RR * (th + Math.sin(th)), RR * (1 - Math.cos(th))];
export const lab = {
  title: 'чуңкурдагы шар',
  goal: 'Шарды чуңкурдун четинен коё бер. Сүрүлүүсүз канча бийиктикке чыгат? Сүрүлүү болсочу? Үч мамычанын суммасын байка.',
  model: {
    h: 270, live: true, label: 'Чуңкурдагы шар жана энергиянын мамычалары',
    params: [
      { k: 'm', label: 'Масса', min: 1, max: 5, value: 2, unit: 'кг' },
      { k: 'h', label: 'Бийиктик', min: 0.5, max: 2, step: 0.5, value: 2, unit: 'м' },
      { k: 'f', label: 'Сүрүлүү', options: [[0, 'жок'], [0.12, 'аз'], [0.4, 'көп']], value: 0 },
    ],
    mem: () => ({ from: 0 }),
    actions: [{ label: () => '↺ Башынан коё берүү', run: (p, m, time) => { m.from = time; } }],
    draw(p, time, m) {
      const s = this.state(p, time - m.from);
      const K = 44, cx = 158, cy = 226;
      const bowl = row(61, (i) => { const [x, y] = pos(-Math.PI + (i * Math.PI) / 30); return `${i ? ' L' : 'M'}${(cx + x * K).toFixed(1)} ${(cy - y * K * 1.6).toFixed(1)}`; });
      const [x, y] = pos(s.th);
      return path(`${bowl} V250 H${(cx - Math.PI * K).toFixed(1)} Z`, '#dfe9f5') + line(20, cy - p.h * K * 1.6, 296, cy - p.h * K * 1.6, '4 6') + ball(cx + x * K, cy - y * K * 1.6 - 11, 11, Y)
        + bars(320, 236, 180, [['Eп', s.Ep, B], ['Eк', s.Ek, P], ['жыл.', s.Q, '#e5484d']], s.E0, 38, 12) + path('M314 56 H464', 'none', 'var(--ok)') + t(390, 42, `баары: ${num(s.E0)} Дж`, 'currentColor', 16) + box(0, 250, 300, 20, G, 0);
    },
    state(p, time) {
      const E0 = p.m * g * p.h;
      const E = E0 * Math.exp(-p.f * time);
      const S = Math.sqrt(8 * RR * (E / (p.m * g)));
      const s = -S * Math.cos(OM * time);
      const Ep = (p.m * g * s * s) / (8 * RR);
      return { E0, Ep, Ek: Math.max(0, E - Ep), Q: E0 - E, th: 2 * Math.asin(Math.max(-1, Math.min(1, s / (4 * RR)))), v: Math.sqrt((2 * Math.max(0, E - Ep)) / p.m) };
    },
    out(p, time, m) { const s = this.state(p, time - m.from); return [['Eп + Eк', `${num(s.Ep + s.Ek)} Дж`], ['Жылуулук', `${num(s.Q)} Дж`], ['Эң төмөндө v (сүрүлүүсүз)', `${num(Math.sqrt(2 * g * p.h), 2)} м/с`]]; },
    note: (p) => (p.f ? 'Шар улам жапызыраак чыгат: механикалык энергия жылуулукка айланат. Бирок <b>жалпы сумма өзгөрбөйт</b>.' : 'Сүрүлүү жок: шар дайыма ошол эле бийиктикке чыгат, E<sub>п</sub> + E<sub>к</sub> өзгөрбөйт.'),
  },
  tasks: [
    { num: 'm = 3 кг, h = 2 м, сүрүлүү жок. Эң төмөнкү чекиттеги кинетикалык энергия?', a: 60, u: 'Дж', h: 'Потенциалдык энергиянын баары айланат.', e: '3 · 10 · 2 = 60 Дж.' },
    { num: 'h = 0,5 м ордуна 2 м болсо, эң төмөндөгү ылдамдык канча эсе өсөт?', a: 2, u: 'эсе', h: 'Эки маанини тең моделден оку.', e: 'Энергия 4 эсе өстү, ылдамдык — 2 эсе: 3,16 → 6,32 м/с.' },
  ],
};
