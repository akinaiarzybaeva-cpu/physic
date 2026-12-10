/* 28-сабак. Оюн: сейфтин коддорун Ньютондун закондору менен ачуу. Тажрыйба: машинанын тормоз жолу. */
import { B, D, G, R, W, Y, arrow, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

const LAWS = ['1-закон: күчтөр теңдешкен', '2-закон: a = F / m', '3-закон: аракет = каршы аракет'];
/* law — керектүү закон, code — сейфтин коду (сан) */
const ROUNDS = [
  { q: 'Лифт <b>бир калыпта</b> көтөрүлөт. Ага 6000 Н оордук күчү аракет этет. Тростун тартуу күчү канча ньютон?', law: 0, code: 6000, lh: 'Ылдамдык өзгөрбөйт. Бул эмнени билдирет?', h: 'Теңдешкен күчтөр барабар.', why: 'Ылдамдануу жок, демек күчтөр теңдешкен: 6000 Н.' },
  { q: 'Массасы 12 кг чананы 60 Н күч менен тартышат, сүрүлүү 24 Н. Ылдамдануусу канча м/с²?', law: 1, code: 3, lh: 'Күчтөр теңдешпеген, чана ылдамдайт.', h: 'Адегенде 60 − 24, анан 12ге бөл.', why: '(60 − 24) : 12 = 3 м/с².' },
  { q: 'Балка мыкка 450 Н күч менен урат. Мык балкага канча ньютон күч менен аракет этет?', law: 2, code: 450, lh: 'Бул жерде эки нерсе бири-бирине аракет этет.', h: 'Каршы аракет аракетке барабар.', why: 'Мык да балкага 450 Н күч менен аракет этет.' },
  { q: 'Массасы 1200 кг машина ордунан козголуп, 5 секундда 15 м/с ылдамдык алды. Тең аракеттүүчү күч канча ньютон?', law: 1, code: 3600, lh: 'Күч, масса жана ылдамдыктын өзгөрүшү байланышкан.', h: 'a = 15 : 5 = 3 м/с², анан F = m · a.', why: '1200 · 3 = 3600 Н.' },
  { q: 'Музда массасы 30 кг бала массасы 60 кг атасын 90 Н менен түрттү. Баланы артка түрткөн күч канча ньютон?', law: 2, code: 90, lh: 'Бала түртсө, атасы да аны түртөт.', h: 'Массалары ар башка, бирок күчтөрү барабар.', why: 'Балага да 90 Н күч аракет этет. Ал 90 : 30 = 3 м/с², атасы 90 : 60 = 1,5 м/с² ылдамдануу алат.' },
];
const safe = (open, text, i) => scene(176, open ? 'Сейф ачылды' : 'Жабык сейф', [box(130, 10, 220, 156, '#9aa3b5', 10), open ? box(146, 26, 188, 124, D, 6) + row(i + 1, (k) => circ(178 + k * 31, 120, 14, Y) + t(178 + k * 31, 126, 'Н', D, 16)) + t(240, 74, 'АЧЫЛДЫ', Y, 22) + path('M350 22 l62 18 v112 l-62 12 Z', '#cfd8e6') : box(146, 26, 188, 124, '#cfd8e6', 6) + box(168, 40, 144, 42, D, 5) + t(240, 69, text || '· · ·', '#7dffb0', 26) + circ(240, 116, 22, W) + line(240, 98, 240, 134) + line(222, 116, 258, 116)]);

export const game = {
  title: 'Ньютондун сейфи',
  rule: 'Беш сейф, ар биринин коду — маселенин жообу. Адегенде <b>кайсы закон</b> керек экенин танда, анан кодду терип, сейфти ач.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r, i) {
    let code = '';
    stage.innerHTML = `<div data-pic>${safe(false, '', i)}</div><p class="q">${r.q}</p><div class="opts" data-law>${LAWS.map((x, k) => `<button class="opt" data-k="${k}">${x}</button>`).join('')}</div><div data-pad hidden><div class="ptab" style="grid-template-columns:repeat(6,1fr);max-width:420px;margin-top:14px">${[...'1234567890'].map((d) => `<button data-d="${d}">${d}</button>`).join('')}<button data-d="back" aria-label="Өчүрүү">⌫</button><button data-d="ok" aria-label="Ачуу" class="good">✓</button></div></div>`;
    const pic = stage.querySelector('[data-pic]');
    const pad = stage.querySelector('[data-pad]');
    onPick(stage, '[data-k]', (b) => {
      const ok = +b.dataset.k === r.law;
      b.classList.add(ok ? 'good' : 'bad');
      b.disabled = true;
      if (!ok) return miss(r.lh);
      stage.querySelectorAll('[data-k]').forEach((x) => { x.disabled = true; });
      pad.hidden = false;
      return pad.querySelector('button').focus({ preventScroll: true });
    });
    onPick(stage, '[data-d]', (b) => {
      const { d } = b.dataset;
      if (d === 'ok') {
        if (+code === r.code && code) { pic.innerHTML = safe(true, '', i); return win(r.why); }
        miss(code ? `Код ${code} туура келбеди. ${r.h}` : 'Адегенде кодду тер.');
        code = '';
      } else if (d === 'back') code = code.slice(0, -1);
      else if (code.length < 5) code += d;
      pic.innerHTML = safe(false, code, i);
      return undefined;
    });
  },
};

const stop = (p) => { const v = p.v / 3.6, a = p.F / p.m; return { v, a, T: v / a, s: (v * v) / (2 * a) }; };
const FAST = 3; // тасма 3 эсе тез

export const lab = {
  title: 'тормоз жолу',
  goal: 'Машина канча метрден кийин токтойт? Ылдамдыкты, массаны жана тормоз күчүн өзгөртүп, тормоз жолун салыштыр.',
  model: {
    h: 220, live: true, label: 'Тормоз берген машина жана жол',
    params: [
      { k: 'v', label: 'Ылдамдык, км/саат', min: 36, max: 108, step: 18, value: 72, unit: '' },
      { k: 'm', label: 'Масса', options: [[1, '1 т'], [1.5, '1,5 т'], [2, '2 т']], value: 1 },
      { k: 'F', label: 'Тормоз күчү', min: 4, max: 8, step: 1, value: 8, unit: 'кН' },
    ],
    mem: () => ({ from: null }),
    onParam: (m) => { m.from = null; },
    actions: [{ label: () => '■ Тормоз', run: (p, m, time) => { m.from = time; } }],
    draw(p, time, m) {
      const o = stop(p);
      const k = m.from === null ? 0 : Math.min(o.T, (time - m.from) * FAST);
      const X = (s) => 46 + s * 1.8;
      const x = X(o.v * k - (o.a * k * k) / 2);
      return line(10, 150, 470, 150) + row(5, (i) => line(X(i * 50), 150, X(i * 50), 160) + t(X(i * 50), 180, i * 50, 'currentColor', 15)) + t(452, 204, 'м', 'currentColor', 15)
        + (k ? `<path d="M46 146 H${x}" stroke-width="5" style="stroke:${R}"/>` : '') + path(`M${x - 40} 140 v-20 l14 -4 l10 -16 h22 l12 16 l14 4 v20 Z`, [Y, G, B][p.m * 2 - 2]) + circ(x - 25, 141, 8, W) + circ(x + 17, 141, 8, W)
        + (m.from !== null && k < o.T ? arrow(x - 44, 122, x - 48 - p.F * 5, 122) : '') + (m.from !== null && k === o.T ? t(Math.max(70, Math.min(400, x)), 78, `${num(o.s)} м`, R, 22) : '') + t(240, 30, `${p.v} км/саат = ${num(o.v)} м/с`, 'currentColor', 17);
    },
    out: (p, time, m) => { const o = stop(p); const done = m.from !== null && (time - m.from) * FAST >= o.T; return [['Жайлоо a = F / m', `${num(o.a, 2)} м/с²`], ['Токтоо убактысы', done ? `${num(o.T, 2)} с` : '…'], ['Тормоз жолу', done ? `${num(o.s)} м` : '…']]; },
    note: () => 's = v² / (2a): ылдамдык эки эсе чоңойсо, тормоз жолу <b>төрт эсе</b> узарат. Айдоочунун реакциясы (болжол менен 1 с) эске алынган жок, чыныгы жолдо машина дагы алысыраак барат.',
  },
  tasks: [
    { num: 'Ылдамдык 72 км/саат, масса 1 т, күч 8 кН. Тормоз жолу канча метр?', a: 25, u: 'м', h: 'Слайдерлерди коюп, «Тормозду» бас.', e: 'a = 8 м/с², s = 20 · 20 : 16 = 25 м.' },
    { num: 'Ошол эле машина 36 км/саат менен жүрсө, тормоз жолу канча эсе кыска болот?', a: 4, u: 'эсе', h: 'Эки тормоз жолун салыштыр.', e: '25 : 6,25 = 4 эсе.' },
  ],
};
