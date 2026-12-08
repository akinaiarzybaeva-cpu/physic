/* Симуляторлор: күч жана кыймыл, масса жана ылдамдануу, гравитация, Күн системасы. Түзүлүшү — core/sim.js. */
import { t } from '../core/i18n.js';
import { num, txt } from '../core/board.js';
import { PLANETS } from '../data/planets.js';

const G = 10;
const TRACK = 40; // м
const X = (s) => 50 + s * 9.5;
const road = (y) => `<path d="M0 ${y} H480" stroke="currentColor" stroke-width="4"/>${[0, 10, 20, 30, 40].map((v) => `<path d="M${X(v)} ${y} v9" stroke="currentColor" stroke-width="2"/>${txt(X(v), y + 27, v)}`).join('')}`;
const arrow = (x, y, len, color) => (Math.abs(len) < 2 ? '' : `<path d="M${x} ${y} h${len} m${len > 0 ? -9 : 9} -7 l${len > 0 ? 9 : -9} 7 l${len > 0 ? -9 : 9} 7" fill="none" stroke="${color}" stroke-width="4"/>`);
const cart = (x, y, m, c) => {
  const s = 24 + m * 0.7;
  return `<rect x="${x - s / 2}" y="${y - 16 - s}" width="${s}" height="${s}" rx="4" fill="${c}" stroke="#1d2b4f" stroke-width="2"/><circle cx="${x - s / 3}" cy="${y - 9}" r="8" fill="var(--card)" stroke="currentColor" stroke-width="3"/><circle cx="${x + s / 3}" cy="${y - 9}" r="8" fill="var(--card)" stroke="currentColor" stroke-width="3"/>`;
};

export const force = {
  goal: t('Тартуу күчү сүрүлүүдөн чоң болгондо гана нерсе ылдамдайт. Күчтөрдү өзгөртүп, ылдамдыктын графигин байка.'),
  sim: {
    h: 210,
    params: [
      { k: 'F', label: t('Тартуу күчү'), min: 0, max: 200, step: 10, value: 100, unit: t('Н') },
      { k: 'm', label: t('Масса'), min: 5, max: 50, step: 5, value: 20, unit: t('кг') },
      { k: 'mu', label: t('Сүрүлүү μ'), min: 0, max: 0.5, step: 0.05, value: 0.2, unit: '', d: 2 },
    ],
    at: (time, p) => {
      const fr = p.mu * p.m * G;
      const a = Math.max(0, (p.F - fr) / p.m);
      return { fr: Math.min(fr, p.F), a, v: a * time, s: (a * time * time) / 2 };
    },
    tMax: (p) => { const a = (p.F - p.mu * p.m * G) / p.m; return a > 0 ? Math.min(10, Math.sqrt((2 * TRACK) / a)) : 4; },
    draw: (s, p) => {
      const w = 34 + p.m * 0.6;
      const x = X(s.s);
      return `${road(150)}<rect x="${x - w / 2}" y="${150 - w}" width="${w}" height="${w}" rx="4" fill="#ffd84d" stroke="#1d2b4f" stroke-width="2"/>${arrow(x + w / 2, 150 - w / 2, p.F * 0.35, 'var(--red)')}${arrow(x - w / 2, 142, -s.fr * 0.35, 'light-dark(#2563c9, #7fb0ff)')}${txt(240, 30, `<tspan fill="var(--red)">${t('тартуу')} ${p.F} ${t('Н')}</tspan> · <tspan style="fill:light-dark(#2563c9, #7fb0ff)">${t('сүрүлүү')} ${num(s.fr)} ${t('Н')}</tspan>`)}`;
    },
    out: (s, p, time) => [[t('Убакыт'), `${num(time)} ${t('с')}`], [t('Ылдамдануу'), `${num(s.a, 2)} ${t('м/с²')}`], [t('Ылдамдык'), `${num(s.v)} ${t('м/с')}`], [t('Жол'), `${num(s.s)} ${t('м')}`]],
    graph: { xl: `t, ${t('с')}`, yl: `v, ${t('м/с')}`, yMax: (p) => { const a = Math.max(0, (p.F - p.mu * p.m * G) / p.m); return Math.min(a * 10, Math.sqrt(2 * a * TRACK)) || 10; }, lines: [{ f: (s) => s.v, name: t('Ылдамдык') }] },
  },
  tasks: [{ num: t('Масса 20 кг, μ = 0,2, күч 100 Н. Ылдамдануу канча? (g = 10 Н/кг)'), a: 3, u: t('м/с²'), h: t('Адегенде сүрүлүүнү тап: μ · m · g, анан калган күчтү массага бөл.'), e: '0,2 · 20 · 10 = 40; 100 − 40 = 60; 60 : 20 = 3.' }],
};

export const accel = {
  goal: t('Эки арабага бирдей күч аракет этет. Массасы чоңу жайыраак ылдамдайт: a = F / m.'),
  sim: {
    h: 250,
    params: [
      { k: 'F', label: t('Күч'), min: 10, max: 100, step: 10, value: 40, unit: t('Н') },
      { k: 'm1', label: t('1-араба'), min: 5, max: 40, step: 5, value: 10, unit: t('кг') },
      { k: 'm2', label: t('2-араба'), min: 5, max: 40, step: 5, value: 20, unit: t('кг') },
    ],
    at: (time, p) => {
      const [a1, a2] = [p.F / p.m1, p.F / p.m2];
      return { a1, a2, v1: a1 * time, v2: a2 * time, s1: (a1 * time * time) / 2, s2: (a2 * time * time) / 2 };
    },
    tMax: (p) => Math.min(10, Math.sqrt((2 * TRACK * Math.min(p.m1, p.m2)) / p.F)),
    draw: (s, p) => `<path d="M0 95 H480" stroke="currentColor" stroke-width="3"/>${road(205)}${cart(X(s.s1), 95, p.m1, '#c8102e')}${cart(X(s.s2), 205, p.m2, '#5b9bd5')}`,
    out: (s, p, time) => [[t('Убакыт'), `${num(time)} ${t('с')}`], ['a₁', `${num(s.a1, 2)} ${t('м/с²')}`], ['a₂', `${num(s.a2, 2)} ${t('м/с²')}`], ['v₁', `${num(s.v1)} ${t('м/с')}`], ['v₂', `${num(s.v2)} ${t('м/с')}`]],
    graph: { xl: `t, ${t('с')}`, yl: `v, ${t('м/с')}`, yMax: (p) => { const a = p.F / Math.min(p.m1, p.m2); return Math.min(a * 10, Math.sqrt(2 * a * TRACK)); }, lines: [{ f: (s) => s.v1, name: t('1-араба') }, { f: (s) => s.v2, name: t('2-араба') }] },
  },
  tasks: [{ num: t('Күч 40 Н. 1-арабанын массасы 10 кг, 2-арабаныкы 20 кг. Биринчисинин ылдамдануусу канча эсе чоң?'), a: 2, u: t('эсе'), h: t('Эки ылдамданууну тең эсептеп, бөл.'), e: '40 : 10 = 4; 40 : 20 = 2; 4 : 2 = 2.' }],
};

const BODIES = [[t('Ай'), 1.6], [t('Марс'), 3.7], [t('Чолпон'), 8.9], [t('Юпитер'), 24.8]];
const fall = (g, h, time) => {
  const T = Math.sqrt((2 * h) / g);
  const k = Math.min(time, T);
  return { v: g * k, h: h - (g * k * k) / 2, T };
};
export const gravity = {
  goal: t('Бирдей бийиктиктен кое берилген топ ар кайсы планетада ар башка түшөт. Абанын каршылыгы эске алынбайт.'),
  sim: {
    h: 300,
    params: [
      { k: 'b', label: t('Планета'), options: BODIES.map(([n, g], i) => [i, `${n} (g = ${num(g)})`]), value: 0 },
      { k: 'h', label: t('Бийиктик'), min: 5, max: 100, step: 5, value: 20, unit: t('м') },
    ],
    at: (time, p) => ({ o: fall(BODIES[p.b][1], p.h, time), e: fall(9.8, p.h, time) }),
    tMax: (p) => Math.sqrt((2 * p.h) / Math.min(9.8, BODIES[p.b][1])),
    draw: (s, p) => {
      const y = (h) => 248 - (h / p.h) * 190;
      return `<path d="M30 262 H450" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>${[[150, s.o, BODIES[p.b][0], '#c8102e'], [330, s.e, t('Жер'), '#5b9bd5']].map(([x, b, n, c]) => `<path d="M${x} 58 V248" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 6" stroke-width="2"/><circle cx="${x}" cy="${y(b.h)}" r="14" fill="${c}" stroke="#1d2b4f" stroke-width="2"/>${txt(x, 290, n)}${txt(x, 30, `h = ${num(b.h)} ${t('м')}`)}`).join('')}`;
    },
    out: (s, p, time) => [[t('Убакыт'), `${num(time, 2)} ${t('с')}`], [`v (${BODIES[p.b][0]})`, `${num(s.o.v)} ${t('м/с')}`], [`v (${t('Жер')})`, `${num(s.e.v)} ${t('м/с')}`], [`${t('Түшүү убактысы')} (${BODIES[p.b][0]})`, `${num(s.o.T, 2)} ${t('с')}`]],
    graph: { xl: `t, ${t('с')}`, yl: `v, ${t('м/с')}`, yMax: (p) => Math.sqrt(2 * Math.max(9.8, BODIES[p.b][1]) * p.h), lines: [{ f: (s) => s.o.v, name: t('Тандалган планета') }, { f: (s) => s.e.v, name: t('Жер') }] },
  },
  tasks: [{ num: t('Айда топ 5 секунд түштү (g = 1,6 м/с²). Ылдамдыгы канча болду?'), a: 8, u: t('м/с'), h: 'v = g · t.', e: '1,6 · 5 = 8.' }],
};

const others = PLANETS.map((p, i) => [i, p.name]).filter(([i]) => i !== 2);
const turns = (years, i) => years / (PLANETS[i].days / 365.25);
export const orbits = {
  goal: t('Планета Күндөн канчалык алыс болсо, ошончолук жай айланат. Аны Жер менен салыштыр. Аралыктар масштабсыз.'),
  sim: {
    h: 320,
    params: [{ k: 'i', label: t('Планета'), options: others, value: 3 }],
    at: (y, p) => ({ o: turns(y, p.i), e: y }),
    tMax: (p) => Math.max(2, (PLANETS[p.i].days / 365.25) * 1.1),
    speed: (p) => Math.max(2, (PLANETS[p.i].days / 365.25) * 1.1) / 14,
    draw: (s, p) => {
      const far = Math.sqrt(Math.max(1, PLANETS[p.i].au));
      const body = (i, n) => {
        const R = 30 + (Math.sqrt(PLANETS[i].au) / far) * 100;
        const a = -2 * Math.PI * n;
        const [x, y] = [240 + R * Math.cos(a), 160 + R * Math.sin(a)];
        return `<circle cx="240" cy="160" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="2" stroke-dasharray="5 5"/><circle cx="${x}" cy="${y}" r="${Math.min(13, PLANETS[i].r)}" fill="${PLANETS[i].c}" stroke="#1d2b4f" stroke-width="2"/>`;
      };
      return `<circle cx="240" cy="160" r="20" fill="#ffd84d" stroke="#e09a1a" stroke-width="3"/>${body(p.i, s.o)}${body(2, s.e)}<circle cx="20" cy="22" r="8" fill="${PLANETS[p.i].c}" stroke="#1d2b4f"/>${txt(36, 28, PLANETS[p.i].name, 'style="text-anchor:start"')}<circle cx="20" cy="50" r="8" fill="${PLANETS[2].c}" stroke="#1d2b4f"/>${txt(36, 56, PLANETS[2].name, 'style="text-anchor:start"')}`;
    },
    out: (s, p, y) => [[t('Өткөн убакыт'), `${num(y, 2)} ${t('Жер жылы')}`], [`${PLANETS[p.i].name}: ${t('айлануу')}`, num(s.o, 2)], [`${PLANETS[2].name}: ${t('айлануу')}`, num(s.e, 2)], [t('Бир айлануу мезгили'), `${num(PLANETS[p.i].days / 365.25, 2)} ${t('Жер жылы')}`]],
    graph: { xl: t('Жер жылы'), yl: t('айлануулар саны'), yMax: (p) => Math.max(1, 365.25 / PLANETS[p.i].days) * Math.max(2, (PLANETS[p.i].days / 365.25) * 1.1), lines: [{ f: (s) => s.o, name: t('Тандалган планета') }, { f: (s) => s.e, name: t('Жер') }] },
  },
  tasks: [{ num: t('Меркурийдин жылы 88 сутка. 880 суткада ал Күндү канча жолу айланат?'), a: 10, u: t('жолу'), h: t('Бардык убакытты бир айлануунун убактысына бөл.'), e: '880 : 88 = 10.' }],
};
