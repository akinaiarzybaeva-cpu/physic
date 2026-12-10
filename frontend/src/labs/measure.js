/* Өлчөө лабораториялары: масса жана көлөм, тыгыздык, динамометр. */
import { t } from '../core/i18n.js';
import { block, mountBoard, num, txt } from '../core/board.js';

const g = (m) => `${m} ${t('г')}`;
const STONE = '<path d="M-22 8 L-16 -14 L4 -20 L22 -6 L18 14 L-8 18 Z" fill="#9aa3b5" stroke="#1d2b4f" stroke-width="2"/>';
const NUT = '<path d="M-20 0 L-10 -17 H10 L20 0 L10 17 H-10 Z" fill="#c98a3c" stroke="#1d2b4f" stroke-width="2"/><circle r="7" fill="#fff9d6" stroke="#1d2b4f" stroke-width="2"/>';
const BALL = '<circle r="18" fill="#c8102e" stroke="#1d2b4f" stroke-width="2"/><path d="M-9 -8 Q-4 -14 3 -13" stroke="#fff" stroke-width="3" fill="none"/>';
const SHELF = '<path d="M0 256 H480" stroke="currentColor" stroke-width="2" stroke-dasharray="5 6" stroke-opacity=".5"/>';

/** Мензурка: max мл шкаласы, учурдагы деңгээли. x — сол чети. */
function cylinder(x, top, bottom, max, level, step) {
  const y = (v) => bottom - (v / max) * (bottom - top);
  let s = `<rect x="${x}" y="${y(level)}" width="74" height="${bottom - y(level)}" fill="#7fb8f0" fill-opacity=".6"/><path d="M${x} ${top - 12} V${bottom} H${x + 74} V${top - 12}" fill="none" stroke="currentColor" stroke-width="3"/>`;
  for (let v = 0; v <= max; v += step) {
    const big = v % (step * 5) === 0;
    s += `<line x1="${x}" x2="${x + (big ? 16 : 9)}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-width="1.5"/>`;
    if (big && v) s += txt(x - 5, y(v) + 5, v, 'style="text-anchor:end;font-size:14px"');
  }
  return s + txt(x + 37, top - 20, t('мл'));
}

export const massa = {
  goal: t('Нерсенин массасын рычагдуу тараза менен, көлөмүн мензурка менен өлчөйсүң.'),
  steps: [t('Ташты тараза табагынын бирине кой.'), t('Экинчи табакка гирлерди чоңунан баштап кой. Тараза теңелгенде массаларды кош.'), t('Ташты мензуркага сал. Көлөм — суунун эки деңгээлинин айырмасы.')],
  mount(box, res) {
    const items = [['tash', t('Таш'), STONE, 156, 60], ['gaika', t('Гайка'), NUT, 47, 20], ['shar', t('Шар'), BALL, 88, 40]];
    const weights = [100, 50, 20, 20, 10, 5, 2, 1];
    const tokens = [
      ...items.map(([id, name, svg, m, v]) => ({ id, name, svg, m, v })),
      ...weights.map((m, i) => ({ id: 'w' + i, name: `${t('Гир')} ${g(m)}`, svg: block(44, 26, '#ffd84d', m), m })),
    ];
    const sum = (at, z) => tokens.filter((k) => at.get(k.id) === z).reduce((s, k) => s + k.m, 0);
    const tilt = (at) => Math.max(-24, Math.min(24, (sum(at, 'r') - sum(at, 'l')) * 1.2));
    const pan = (z, at) => 188 + (z === 'r' ? 1 : -1) * tilt(at);
    const inCyl = (at) => tokens.find((k) => at.get(k.id) === 'c')?.v ?? 0;
    const show = (at) => {
      const l = sum(at, 'l');
      const r = sum(at, 'r');
      res.innerHTML = `<b>${t('Тараза')}:</b> ${!l && !r ? t('бош') : l === r ? t('тең салмакта') : l > r ? t('сол табак оор') : t('оң табак оор')}. <b>${t('Мензурка')}:</b> ${100 + inCyl(at)} ${t('мл')} (${t('башында')} 100 ${t('мл')}).`;
    };
    const b = mountBoard(box, {
      h: 372, label: t('Тараза жана мензурка'), tokens,
      home: (k, i) => (i < 3 ? [60 + i * 70, 284] : [32 + (i - 3) * 59, 340]),
      zones: [{ id: 'l', x: 0, y: 30, w: 148, h: 215 }, { id: 'r', x: 152, y: 30, w: 150, h: 215 }, { id: 'c', x: 340, y: 20, w: 140, h: 230, max: 1, accept: (k) => !!k.v }],
      place: (z, i, k, at) => (z === 'c' ? [407, 220] : [(z === 'l' ? 65 : 235) + (i % 2 ? 24 : -24), pan(z, at) - (k.v ? 21 : 16) - Math.floor(i / 2) * 30]),
      draw: (at) => {
        const d = tilt(at);
        const p = (x, y) => {
          const top = 62 + (x < 150 ? -d : d);
          return `<path d="M${x} ${top} L${x - 48} ${y} M${x} ${top} L${x + 48} ${y}" stroke="currentColor" stroke-width="1.5"/><path d="M${x - 56} ${y} H${x + 56}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`;
        };
        return `<path d="M150 62 V238 M110 238 H190" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M65 ${62 - d} L235 ${62 + d}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="62" r="7" fill="var(--red)"/>`
          + p(65, pan('l', at)) + p(235, pan('r', at)) + cylinder(370, 50, 240, 200, 100 + inCyl(at), 10) + SHELF;
      },
      onChange: show,
    });
    show(b.at);
    return b;
  },
  tasks: [
    { num: t('Таштын массасы канча?'), a: 156, u: t('г'), h: t('Тараза теңелгенче гир кош: 100 г, анан 50 г, анан майдалары.'), e: '100 + 50 + 5 + 1 = 156.' },
    { num: t('Таштын көлөмү канча?'), a: 60, u: t('см³'), h: t('Суунун деңгээли канча миллилитрге көтөрүлдү?'), e: '160 − 100 = 60.' },
  ],
};

export const tygyz = {
  goal: t('Белгисиз металлдын тыгыздыгын табасың жана таблицадан анын атын аныктайсың.'),
  steps: [t('Кубду электрондук таразага кой, массасын жаз.'), t('Аны мензуркага сал, көлөмүн тап.'), t('ρ = m / V боюнча эсептеп, таблица менен салыштыр.')],
  mount(box, res) {
    const size = (v) => (v > 10 ? 42 : 34);
    const tokens = [['A', 54, 20, '#cdd6e3'], ['B', 156, 20, '#8a93a6'], ['C', 89, 10, '#d98b4a'], ['D', 113, 10, '#a9afc4']]
      .map(([id, m, v, c]) => ({ id, name: `${t('Куб')} ${id}`, m, v, svg: block(size(v), size(v), c, id) }));
    const inZone = (at, z) => tokens.find((k) => at.get(k.id) === z);
    const show = (at) => {
      const s = inZone(at, 's');
      const c = inZone(at, 'c');
      res.innerHTML = `<b>${t('Тараза')}:</b> ${s ? `${s.id} = ${g(s.m)}` : g(0)}. <b>${t('Мензурка')}:</b> ${50 + (c?.v ?? 0)} ${t('мл')} (${t('башында')} 50 ${t('мл')}).
<table class="dtab">${[[t('Алюминий'), 2.7], [t('Темир'), 7.8], [t('Жез'), 8.9], [t('Коргошун'), 11.3]].map(([a, b]) => `<tr><td>${a}</td><td>${num(b)} ${t('г/см³')}</td></tr>`).join('')}</table>`;
    };
    const b = mountBoard(box, {
      h: 330, label: t('Электрондук тараза жана мензурка'), tokens,
      home: (k, i) => [80 + i * 105, 295],
      zones: [{ id: 's', x: 20, y: 40, w: 240, h: 205, max: 1 }, { id: 'c', x: 320, y: 10, w: 160, h: 235, max: 1 }],
      place: (z, i, k) => (z === 's' ? [140, 146 - size(k.v) / 2] : [407, 236 - size(k.v) / 2]),
      draw: (at) => `<path d="M60 150 H220" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M140 150 V172" stroke="currentColor" stroke-width="8"/><rect x="50" y="172" width="180" height="66" rx="8" fill="#1d2b4f" stroke="currentColor" stroke-width="2"/><rect x="72" y="184" width="136" height="40" rx="4" fill="#d9f5e3"/><text x="140" y="212" text-anchor="middle" font-size="24" font-weight="700" fill="#1d2b4f">${g(inZone(at, 's')?.m ?? 0)}</text>`
        + cylinder(370, 50, 238, 100, 50 + (inZone(at, 'c')?.v ?? 0), 5) + SHELF,
      onChange: show,
    });
    show(b.at);
    return b;
  },
  tasks: [
    { num: t('C кубунун тыгыздыгы канча?'), a: 8.9, u: t('г/см³'), h: t('Массасын көлөмүнө бөл.'), e: '89 : 10 = 8,9.' },
    { match: t('Кубду анын металлы менен дал келтир.'), pairs: [['A', t('Алюминий')], ['B', t('Темир')], ['C', t('Жез')], ['D', t('Коргошун')]], h: t('Ар бир кубдун тыгыздыгын эсептеп, таблицадан тап.') },
  ],
};

export const dinamo = {
  goal: t('Динамометр менен салмакты өлчөп, анын массага жана планетага көз карандылыгын табасың.'),
  steps: [t('Жүктү динамометрдин илгичине ил.'), t('Шкаладан күчтү оку жана m · g менен салыштыр.'), t('Планетаны алмаштырып, ошол эле жүктүн салмагын кайра өлчө.')],
  mount(box, res) {
    const planets = [[t('Жер'), 9.8], [t('Марс'), 3.7], [t('Ай'), 1.6]];
    let cur = 0;
    const tokens = [100, 100, 200, 500].map((m, i) => ({ id: 'm' + i, m, name: `${t('Жүк')} ${g(m)}`, svg: block(64, 28, '#c8102e', g(m), '#fff') }));
    const mass = (at) => tokens.filter((k) => at.has(k.id)).reduce((s, k) => s + k.m, 0) / 1000;
    const F = (at) => mass(at) * planets[cur][1];
    const hook = (at) => 104 + F(at) * 14;
    const chips = document.createElement('div');
    chips.className = 'chips';
    chips.style.marginBottom = '14px';
    box.before(chips);
    const show = (at) => {
      chips.innerHTML = planets.map(([n, gg], i) => `<button class="chip" data-i="${i}" aria-pressed="${i === cur}">${n}: g = ${num(gg)} ${t('Н/кг')}</button>`).join('');
      res.innerHTML = `<b>F = m · g</b> = ${num(mass(at))} ${t('кг')} · ${num(planets[cur][1])} ${t('Н/кг')} = <b>${num(F(at), 2)} ${t('Н')}</b>`;
    };
    const b = mountBoard(box, {
      h: 372, label: t('Динамометр'), tokens,
      home: (k, i) => [60, 110 + i * 54],
      zones: [{ id: 'hook', x: 132, y: 0, w: 348, h: 372 }],
      place: (z, i, k, at) => [220, hook(at) + 22 + i * 30],
      draw: (at) => {
        const y = hook(at);
        let d = 'M220 24 V36';
        for (let i = 1; i < 14; i++) d += ` L${220 + (i % 2 ? 13 : -13)} ${36 + (i * (y - 52)) / 14}`;
        let s = `<path d="M170 24 H270" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="${d} L220 ${y - 16} V${y + 8}" fill="none" stroke="currentColor" stroke-width="3"/><rect x="300" y="94" width="66" height="160" rx="5" fill="#fff9d6" stroke="#1d2b4f" stroke-width="2"/>`;
        for (let n = 0; n <= 10; n++) s += `<line x1="300" x2="${n % 5 ? 312 : 320}" y1="${104 + n * 14}" y2="${104 + n * 14}" stroke="#1d2b4f" stroke-width="2"/>${n % 2 ? '' : `<text x="352" y="${109 + n * 14}" font-size="15" text-anchor="end" fill="#1d2b4f">${n}</text>`}`;
        return s + txt(333, 84, t('Н')) + `<path d="M220 ${y} H300" stroke="var(--red)" stroke-width="3"/><path d="M128 20 V360" stroke="currentColor" stroke-dasharray="5 6" stroke-opacity=".5" stroke-width="2"/>` + txt(62, 70, t('Жүктөр'));
      },
      onChange: show,
    });
    chips.onclick = (e) => {
      const c = e.target.closest('[data-i]');
      if (!c) return;
      cur = +c.dataset.i;
      b.refresh();
      show(b.at);
      chips.children[cur].focus();
    };
    show(b.at);
    return b;
  },
  tasks: [
    { num: t('500 г жүк Жерде динамометрди канча ньютонго созот?'), a: 4.9, u: t('Н'), h: t('Граммды килограммга которуп, 9,8ге көбөйт же шкаладан оку.'), e: '0,5 · 9,8 = 4,9.' },
    { num: t('Ошол эле жүктүн салмагы Айда канча?'), a: 0.8, u: t('Н'), h: t('Масса өзгөрбөйт, g = 1,6 Н/кг.'), e: '0,5 · 1,6 = 0,8.' },
  ],
};
