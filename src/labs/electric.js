/* Электр лабораториялары: чынжыр чогултуу, өткөргүчтөр жана изоляторлор. */
import { t } from '../core/i18n.js';
import { mountBoard, num } from '../core/board.js';

const bulb = (glow) => `${glow > 0 ? `<circle r="${22 + glow * 16}" fill="#ffd84d" fill-opacity="${0.2 + glow * 0.5}"/>` : ''}<circle r="19" fill="${glow > 0 ? '#ffe98a' : 'var(--card)'}" stroke="currentColor" stroke-width="3"/><path d="M-13 -13 L13 13 M13 -13 L-13 13" stroke="${glow > 0 ? '#1d2b4f' : 'currentColor'}" stroke-width="2.5"/>`;
const BASE = '<rect x="-36" y="-26" width="72" height="52" rx="8" fill="var(--card)" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/>';
const ENDS = '<path d="M-36 0 H-19 M19 0 H36" stroke="currentColor" stroke-width="3"/>';

export const chain = {
  goal: t('Электр чынжырын өзүң чогултуп, ток күчүн амперметр менен өлчөйсүң.'),
  steps: [t('Батареяны жана лампаны бош орундарга кой. Бош калган орун жөнөкөй зым менен туташкан.'), t('Амперметрди жана ачкычты кош.'), t('Ачкычты туюктап, лампаны жана амперметрди байка. Экинчи батареяны же лампаны кошуп көр.')],
  mount(box, res) {
    let closed = false;
    const tokens = [
      ...[1, 2].map((i) => ({ id: 'b' + i, kind: 'bat', name: t('Батарея 1,5 В'), svg: `${BASE}<path d="M-36 0 H-6 M6 0 H36 M-6 -18 V18" stroke="currentColor" stroke-width="3"/><path d="M6 -10 V10" stroke="currentColor" stroke-width="7"/><text x="-21" y="-8" font-size="16" fill="var(--red)" text-anchor="middle">+</text>` })),
      ...[1, 2].map((i) => ({ id: 'l' + i, kind: 'lamp', name: t('Лампа 5 Ом'), svg: `${BASE}${ENDS}<g data-lamp>${bulb(0)}</g>` })),
      { id: 'a', kind: 'amp', name: t('Амперметр'), svg: `${BASE}${ENDS}<circle r="19" fill="var(--card)" stroke="currentColor" stroke-width="3"/><text y="7" font-size="20" font-weight="700" text-anchor="middle" fill="currentColor">A</text>` },
      { id: 's', kind: 'sw', name: t('Ачкыч'), svg: `${BASE}<path d="M-36 0 H-16 M16 0 H36" stroke="currentColor" stroke-width="3"/><circle cx="-16" r="4" fill="currentColor"/><circle cx="16" r="4" fill="currentColor"/><path data-sw d="M-16 0 L12 -18" stroke="var(--red)" stroke-width="4"/>` },
    ];
    const slots = [[115, 60], [240, 60], [365, 60], [115, 200], [240, 200], [365, 200]].map(([x, y], i) => ({ id: 's' + i, x: x - 60, y: y - 55, w: 120, h: 110, max: 1, cx: x, cy: y }));
    const ctl = document.createElement('button');
    ctl.className = 'btn y';
    ctl.style.marginBottom = '14px';
    box.before(ctl);
    const count = (at, kind) => tokens.filter((k) => k.kind === kind && at.has(k.id)).length;
    const show = (at) => {
      const U = 1.5 * count(at, 'bat');
      const R = 5 * count(at, 'lamp');
      const open = count(at, 'sw') > 0 && !closed;
      const short = !open && U > 0 && !R;
      const I = open || !R ? 0 : U / R;
      const amp = count(at, 'amp');
      ctl.textContent = closed ? t('Ачкычты ажыратуу') : t('Ачкычты туюктоо');
      ctl.disabled = !count(at, 'sw');
      box.querySelectorAll('.tok [data-lamp]').forEach((el) => {
        const on = el.closest('.tok').dataset.id;
        el.innerHTML = bulb(at.has(on) ? Math.min(1, I / 0.6) : 0);
      });
      box.querySelector('[data-sw]').setAttribute('d', closed ? 'M-16 0 L16 0' : 'M-16 0 L12 -18');
      res.innerHTML = !U ? t('Чынжырда ток булагы жок.')
        : open ? t('Ачкыч ачык: чынжыр үзүлгөн, ток жок.')
        : short ? `<b>${t('Кыска туташуу!')}</b> ${t('Чынжырда керектөөчү жок: ток өтө чоңоюп, зым ысып кетет. Лампа кош.')}`
        : `<b>${t('Ток өтүп жатат.')}</b> ${amp ? `I = U / R = ${num(U)} ${t('В')} : ${R} ${t('Ом')} = <b>${num(I, 2)} ${t('А')}</b>` : t('Өлчөө үчүн амперметр кош.')}`;
    };
    const b = mountBoard(box, {
      h: 372, label: t('Электр чынжыры'), tokens,
      home: (k, i) => [42 + i * 79, 335],
      zones: slots,
      place: (z) => { const s = slots.find((k) => k.id === z); return [s.cx, s.cy]; },
      draw: () => `<rect x="40" y="60" width="400" height="140" rx="10" fill="none" stroke="currentColor" stroke-width="3"/>${slots.map((s) => `<rect x="${s.cx - 40}" y="${s.cy - 30}" width="80" height="60" rx="8" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 6" stroke-opacity=".5"/>`).join('')}<path d="M0 284 H480" stroke="currentColor" stroke-width="2" stroke-dasharray="5 6" stroke-opacity=".5"/>`,
      onChange: show,
    });
    ctl.onclick = () => { closed = !closed; show(b.at); };
    show(b.at);
    return b;
  },
  tasks: [
    { num: t('2 батарея жана 1 лампа туташты. Ток күчү канча?'), a: 0.6, u: t('А'), h: t('Чынжырды чогултуп, амперметрди оку.'), e: '3 : 5 = 0,6.' },
    { num: t('1 батарея жана ырааттуу 2 лампа. Ток күчү канча?'), a: 0.15, u: t('А'), h: t('Экинчи лампа каршылыкты көбөйтөт. Өлчөп көр.'), e: '1,5 : 10 = 0,15.' },
  ],
};

export const conduct = {
  goal: t('Материалдарды өткөргүчтөргө жана изоляторлорго тажрыйба менен бөлөсүң.'),
  steps: [t('Адегенде божомолдо: бул материал ток өткөрөбү?'), t('Материалды чынжырдын үзүгүнө кой.'), t('Лампа күйсө — өткөргүч, күйбөсө — изолятор.')],
  mount(box, res) {
    const mats = [[t('Жез'), 1, '#d98b4a'], [t('Резина'), 0, '#a3a9b5'], [t('Темир'), 1, '#b4bccb'], [t('Айнек'), 0, '#bfe3f5'], [t('Графит'), 1, '#9a9fad'], [t('Пластмасса'), 0, '#f2a3a3'], [t('Алюминий'), 1, '#cdd6e3'], [t('Кургак жыгач'), 0, '#d9a441']];
    const tokens = mats.map(([name, ok, c], i) => ({ id: 'x' + i, name, ok, svg: `<rect x="-56" y="-18" width="112" height="36" rx="8" fill="${c}" stroke="#1d2b4f" stroke-width="2"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#1d2b4f">${name}</text>` }));
    const seen = new Set();
    const cur = (at) => tokens.find((k) => at.has(k.id));
    const show = (at) => {
      const k = cur(at);
      if (k) seen.add(k);
      const list = (ok) => [...seen].filter((m) => m.ok === ok).map((m) => m.name).join(', ') || '—';
      res.innerHTML = `${k ? `<b>${k.name}:</b> ${k.ok ? t('лампа күйдү, ток өтөт.') : t('лампа күйгөн жок, ток өтпөйт.')}<br>` : ''}<b>${t('Өткөргүчтөр')}:</b> ${list(1)}<br><b>${t('Изоляторлор')}:</b> ${list(0)}`;
    };
    const b = mountBoard(box, {
      h: 330, label: t('Чынжырдагы үзүк жана материалдар'), tokens,
      home: (k, i) => [60 + (i % 4) * 120, 255 + Math.floor(i / 4) * 46],
      // Үзүктө бир гана материал турат; жаңысы коюлса, эскиси текчеге кайтат
      zones: [{ id: 'gap', x: 100, y: 100, w: 280, h: 118, swap: true }],
      place: () => [240, 170],
      draw: (at) => `<path d="M180 170 H60 V50 H150 M170 50 H300 M340 50 H420 V170 H300" fill="none" stroke="currentColor" stroke-width="3"/><path d="M150 30 V70" stroke="currentColor" stroke-width="3"/><path d="M170 38 V62" stroke="currentColor" stroke-width="7"/><g transform="translate(320 50)">${bulb(cur(at)?.ok ? 0.8 : 0)}</g><circle cx="180" cy="170" r="5" fill="var(--red)"/><circle cx="300" cy="170" r="5" fill="var(--red)"/><path d="M0 222 H480" stroke="currentColor" stroke-width="2" stroke-dasharray="5 6" stroke-opacity=".5"/>`,
      onChange: show,
    });
    show(b.at);
    return b;
  },
  tasks: [
    { sort: t('Тажрыйбаңдын жыйынтыгы: өткөргүчпү же изоляторбу?'), g: { [t('Өткөргүч')]: [t('Жез'), t('Графит'), t('Алюминий')], [t('Изолятор')]: [t('Айнек'), t('Резина'), t('Пластмасса')] }, h: t('Материалды чынжырга коюп текшер.') },
  ],
};
