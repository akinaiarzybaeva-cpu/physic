/* Симуляторлор: жумуш, кубаттуулук, энергия, электр тогу. Түзүлүшү — core/sim.js. */
import { t } from '../core/i18n.js';
import { num, txt } from '../core/board.js';

const G = 10;
const V = 2; // м/с — жумуш симуляторундагы туруктуу ылдамдык

export const work = {
  goal: t('Күч туруктуу болсо, жумуш жолго түз пропорциялуу: A = F · s. Графиктин эңкейиши күчкө барабар.'),
  sim: {
    h: 190,
    params: [
      { k: 'F', label: t('Күч'), min: 10, max: 200, step: 10, value: 80, unit: t('Н') },
      { k: 's', label: t('Жол'), min: 2, max: 20, value: 10, unit: t('м') },
    ],
    at: (time, p) => ({ s: V * time, A: p.F * V * time }),
    tMax: (p) => p.s / V,
    draw: (s, p) => {
      const x = 60 + s.s * 17;
      return `<path d="M0 140 H480" stroke="currentColor" stroke-width="4"/>${[0, 5, 10, 15, 20].map((v) => `<path d="M${60 + v * 17} 140 v9" stroke="currentColor" stroke-width="2"/>${txt(60 + v * 17, 167, v)}`).join('')}<path d="M${60 + p.s * 17} 140 V70 l24 9 l-24 9" fill="#c8102e" stroke="currentColor" stroke-width="3"/><rect x="${x - 26}" y="92" width="52" height="46" rx="4" fill="#ffd84d" stroke="#1d2b4f" stroke-width="2"/><path d="M${x + 26} 115 h${p.F * 0.2 + 8} m-9 -7 l9 7 l-9 7" fill="none" stroke="var(--red)" stroke-width="4"/>${txt(240, 34, `F = ${p.F} ${t('Н')}`)}`;
    },
    out: (s) => [[t('Жол'), `${num(s.s)} ${t('м')}`], [t('Жумуш'), `${num(s.A, 0)} ${t('Дж')}`]],
    graph: { x: (s) => s.s, xMax: (p) => p.s, xl: `s, ${t('м')}`, yl: `A, ${t('Дж')}`, yMax: (p) => p.F * p.s, lines: [{ f: (s) => s.A, name: t('Жумуш') }] },
  },
  tasks: [{ num: t('80 Н күч менен 10 м жылдырды. Жумуш канча?'), a: 800, u: t('Дж'), h: 'A = F · s.', e: '80 · 10 = 800.' }],
};

export const power = {
  goal: t('Эки мотор бирдей жүктү бирдей бийиктикке көтөрөт: жумуш бирдей, бирок кубаттуусу тезирээк бүтүрөт.'),
  sim: {
    h: 300,
    params: [
      { k: 'm', label: t('Жүк'), min: 10, max: 100, step: 10, value: 50, unit: t('кг') },
      { k: 'h', label: t('Бийиктик'), min: 2, max: 20, value: 10, unit: t('м') },
      { k: 'a', label: t('1-мотор'), min: 500, max: 3000, step: 100, value: 1000, unit: t('Вт') },
      { k: 'b', label: t('2-мотор'), min: 500, max: 3000, step: 100, value: 2000, unit: t('Вт') },
    ],
    at: (time, p) => { const W = p.m * G * p.h; return { W, A: Math.min(W, p.a * time), B: Math.min(W, p.b * time) }; },
    tMax: (p) => (p.m * G * p.h) / Math.min(p.a, p.b),
    speed: (p) => Math.max(1, (p.m * G * p.h) / Math.min(p.a, p.b) / 10),
    draw: (s, p) => `<path d="M30 272 H450 M60 40 H420" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>${[[150, s.A, '#c8102e', 1, p.a], [330, s.B, '#5b9bd5', 2, p.b]].map(([x, A, c, n, N]) => {
      const y = 232 - (A / s.W) * 130;
      return `<rect x="${x - 26}" y="40" width="52" height="30" rx="5" fill="${c}" stroke="#1d2b4f" stroke-width="2"/><path d="M${x} 70 V${y}" stroke="currentColor" stroke-width="3"/><rect x="${x - 30}" y="${y}" width="60" height="38" rx="4" fill="#ffd84d" stroke="#1d2b4f" stroke-width="2"/><text x="${x}" y="${y + 25}" text-anchor="middle" font-size="16" font-weight="700" fill="#1d2b4f">${p.m} ${t('кг')}</text>${txt(x, 26, `${n}: ${N} ${t('Вт')}`)}`;
    }).join('')}`,
    out: (s, p, time) => [[t('Убакыт'), `${num(time)} ${t('с')}`], [t('Керектүү жумуш'), `${s.W} ${t('Дж')}`], [`t₁ = A / N₁`, `${num(s.W / p.a, 2)} ${t('с')}`], [`t₂ = A / N₂`, `${num(s.W / p.b, 2)} ${t('с')}`]],
    graph: { xl: `t, ${t('с')}`, yl: `A, ${t('Дж')}`, yMax: (p) => p.m * G * p.h, lines: [{ f: (s) => s.A, name: t('1-мотор') }, { f: (s) => s.B, name: t('2-мотор') }] },
  },
  tasks: [{ num: t('1000 Вт мотор 50 кг жүктү 10 м бийиктикке канча секундда көтөрөт? (g = 10 Н/кг)'), a: 5, u: t('с'), h: t('Адегенде A = m · g · h, анан t = A / N.'), e: '50 · 10 · 10 = 5000; 5000 : 1000 = 5.' }],
};

/* Маятник: θ″ = −(g / L) · sin θ. Чоң бурчта даяр формула жок, ошондуктан сандык чыгарылат (Рунге — Кутта). */
const DT = 0.01;
const PEND_T = 8;
const cache = new Map();
function pendulum(L, deg) {
  const key = `${L}|${deg}`;
  if (!cache.has(key)) {
    const acc = (a) => -(G / L) * Math.sin(a);
    const path = [];
    let a = (deg * Math.PI) / 180;
    let w = 0;
    for (let i = 0; i <= PEND_T / DT + 1; i++) {
      path.push([a, w]);
      const k1 = [w, acc(a)];
      const k2 = [w + (DT / 2) * k1[1], acc(a + (DT / 2) * k1[0])];
      const k3 = [w + (DT / 2) * k2[1], acc(a + (DT / 2) * k2[0])];
      const k4 = [w + DT * k3[1], acc(a + DT * k3[0])];
      a += (DT / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      w += (DT / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    }
    cache.set(key, path);
  }
  return cache.get(key);
}
export const energy = {
  goal: t('Маятник термелгенде потенциалдык энергия кинетикалыкка жана кайра айланат, суммасы өзгөрбөйт. Сүрүлүү эске алынбайт.'),
  sim: {
    h: 290,
    params: [
      { k: 'm', label: t('Масса'), min: 1, max: 5, step: 0.5, value: 2, unit: t('кг') },
      { k: 'L', label: t('Узундук'), min: 1, max: 3, step: 0.5, value: 2, unit: t('м') },
      { k: 'd', label: t('Бурч'), min: 10, max: 80, step: 5, value: 45, unit: '°' },
    ],
    at: (time, p) => {
      const [a, w] = pendulum(p.L, p.d)[Math.round(time / DT)];
      const h = p.L * (1 - Math.cos(a));
      const v = Math.abs(p.L * w);
      return { a, h, v, P: p.m * G * h, K: (p.m * v * v) / 2 };
    },
    tMax: () => PEND_T,
    draw: (s, p) => {
      const l = 60 + p.L * 45;
      const [x, y] = [190 + l * Math.sin(s.a), 24 + l * Math.cos(s.a)];
      const E = s.P + s.K;
      const bar = (bx, v, c, n) => `<rect x="${bx}" y="${240 - (v / E) * 170}" width="34" height="${(v / E) * 170}" fill="${c}"/><rect x="${bx}" y="70" width="34" height="170" fill="none" stroke="currentColor" stroke-width="2"/>${txt(bx + 17, 264, n)}`;
      return `<path d="M140 24 H240" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M190 24 V${24 + l}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 6" stroke-width="2"/><path d="M190 24 L${x} ${y}" stroke="currentColor" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${12 + p.m * 2}" fill="#ffd84d" stroke="#1d2b4f" stroke-width="2"/>${bar(390, s.P, '#c8102e', 'Eп')}${bar(436, s.K, '#5b9bd5', 'Eк')}`;
    },
    out: (s) => [[t('Бийиктик'), `${num(s.h, 2)} ${t('м')}`], [t('Ылдамдык'), `${num(s.v, 2)} ${t('м/с')}`], [t('Потенциалдык'), `${num(s.P)} ${t('Дж')}`], [t('Кинетикалык'), `${num(s.K)} ${t('Дж')}`], [t('Толук энергия'), `${num(s.P + s.K)} ${t('Дж')}`]],
    graph: { xl: `t, ${t('с')}`, yl: `E, ${t('Дж')}`, yMax: (p) => p.m * G * p.L * (1 - Math.cos((p.d * Math.PI) / 180)), lines: [{ f: (s) => s.P, name: t('Потенциалдык') }, { f: (s) => s.K, name: t('Кинетикалык') }, { f: (s) => s.P + s.K, name: t('Толук энергия') }] },
  },
  tasks: [{ num: t('Толук энергия 20 Дж, потенциалдыгы 12 Дж. Кинетикалык энергия канча?'), a: 8, u: t('Дж'), h: t('Алардын суммасы толук энергияга барабар.'), e: '20 − 12 = 8.' }],
};

const loop = (d) => { // 400 × 150 тик бурчтуктун периметриндеги чекит
  const k = ((d % 1100) + 1100) % 1100;
  if (k < 400) return [40 + k, 200];
  if (k < 550) return [440, 200 - (k - 400)];
  if (k < 950) return [440 - (k - 550), 50];
  return [40, 50 + (k - 950)];
};
export const current = {
  goal: t('Ток күчү чыңалууга түз, каршылыкка тескери пропорциялуу: I = U / R. Өткөн заряд q = I · t. (Ом закону кийинки класста толук өтүлөт.)'),
  sim: {
    h: 240,
    params: [
      { k: 'U', label: t('Чыңалуу'), min: 1, max: 12, value: 6, unit: t('В') },
      { k: 'R', label: t('Каршылык'), min: 2, max: 20, value: 6, unit: t('Ом') },
    ],
    at: (time, p) => ({ I: p.U / p.R, q: (p.U / p.R) * time }),
    tMax: () => 10,
    draw: (s) => {
      const glow = Math.min(1, s.I / 3);
      const dots = Array.from({ length: 22 }, (_, i) => loop(i * 50 + s.q * 40)).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#5b9bd5" stroke="#1d2b4f"/>`).join('');
      return `<rect x="40" y="50" width="400" height="150" fill="none" stroke="currentColor" stroke-width="4"/>${dots}<rect x="200" y="176" width="80" height="48" rx="6" fill="var(--card)" stroke="currentColor" stroke-width="3"/><text x="240" y="207" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor">+ &#160; −</text><circle cx="240" cy="50" r="${28 + glow * 14}" fill="#ffd84d" fill-opacity="${glow * 0.6}"/><circle cx="240" cy="50" r="24" fill="${glow > 0.1 ? '#ffe98a' : 'var(--card)'}" stroke="currentColor" stroke-width="3"/><path d="M224 34 L256 66 M256 34 L224 66" stroke="#1d2b4f" stroke-width="3"/>${txt(240, 130, `I = ${num(s.I, 2)} ${t('А')}`, 'style="font-size:22px;font-weight:700"')}`;
    },
    out: (s, p, time) => [[t('Убакыт'), `${num(time)} ${t('с')}`], [t('Ток күчү'), `${num(s.I, 2)} ${t('А')}`], [t('Өткөн заряд'), `${num(s.q, 1)} ${t('Кл')}`]],
    graph: { xl: `t, ${t('с')}`, yl: `q, ${t('Кл')}`, yMax: (p) => (p.U / p.R) * 10, lines: [{ f: (s) => s.q, name: t('Заряд') }] },
  },
  tasks: [{ num: t('Ток күчү 2 А. 8 секундда канча заряд өтөт?'), a: 16, u: t('Кл'), h: 'q = I · t.', e: '2 · 8 = 16.' }],
};
