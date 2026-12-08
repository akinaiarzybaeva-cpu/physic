/* Механика лабораториялары: Ньютондун закондору, инерция, рычаг. */
import { t } from '../core/i18n.js';
import { block, mountBoard, num, txt } from '../core/board.js';
import { slider } from '../core/ui.js';

/** Кыймылды T секунд көрсөтөт: step(өткөн убакыт). Бет жашырылса, done(false) менен токтойт. */
function animate(box, T, step, done) {
  let t0 = null;
  const f = (now) => {
    t0 ??= now;
    const s = Math.min(T, (now - t0) / 1000);
    if (!box.isConnected || box.closest('[hidden]')) return done(false);
    step(s);
    if (s < T) requestAnimationFrame(f);
    else done(true);
  };
  requestAnimationFrame(f);
}
const wheels = (x, y) => [x - 24, x + 24].map((c) => `<circle cx="${c}" cy="${y}" r="9" fill="var(--card)" stroke="currentColor" stroke-width="3"/>`).join('');
/** Тактанын үстүндөгү башкаруу элементтери. */
function controls(box, html) {
  const d = document.createElement('div');
  d.innerHTML = html;
  box.before(d);
  return d;
}

export const newton = {
  goal: t('Ылдамдануу күчкө жана массага кандай көз каранды экенин тажрыйбада табасың.'),
  steps: [t('Күчтү танда жана арабага жүктөрдү кой.'), t('«Баштоо» баскычын бас: саат арабанын 2 м жолду канча убакытта өткөнүн өлчөйт.'), t('Бир гана чоңдукту өзгөртүп кайтала жана таблицаны салыштыр.')],
  mount(box, res) {
    const S = 2; // м
    const runs = [];
    let x = 0;
    let busy = false;
    const c = controls(box, `${slider({ id: 'newton-f', label: t('Күч'), min: 1, max: 8, value: 2 })}<button class="btn y" style="margin:6px 0 14px">▶ ${t('Баштоо')}</button>`);
    const fEl = c.querySelector('input');
    const btn = c.querySelector('button');
    const tokens = [1, 2, 3].map((i) => ({ id: 'k' + i, name: `${t('Жүк')} 1 ${t('кг')}`, svg: block(50, 26, '#ffd84d', `1 ${t('кг')}`) }));
    const cx = () => 60 + x * 170;
    const show = () => {
      c.querySelector('output').textContent = `${fEl.value} ${t('Н')}`;
      res.innerHTML = runs.length
        ? `<table class="dtab"><tr><td>F, ${t('Н')}</td><td>m, ${t('кг')}</td><td>t, ${t('с')}</td><td>a = 2s/t², ${t('м/с²')}</td></tr>${runs.slice(-6).map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${num(r[2], 2)}</td><td>${num(r[3], 2)}</td></tr>`).join('')}</table>`
        : t('Арабанын өз массасы 1 кг. Сүрүлүү эске алынбайт.');
    };
    const b = mountBoard(box, {
      h: 270, label: t('Араба жана жүктөр'), tokens,
      home: (k, i) => [120 + i * 110, 240],
      zones: [{ id: 'cart', x: 0, y: 0, w: 480, h: 205 }],
      place: (z, i) => [cx(), 112 - i * 28],
      draw: () => `<path d="M10 162 H470" stroke="currentColor" stroke-width="4"/>${[0, 1, 2].map((v) => `<path d="M${60 + v * 170} 162 v12" stroke="currentColor" stroke-width="3"/>${txt(60 + v * 170, 194, `${v} ${t('м')}`)}`).join('')}<rect x="${cx() - 40}" y="126" width="80" height="20" rx="4" fill="#c8102e" stroke="#1d2b4f" stroke-width="2"/>${wheels(cx(), 152)}${busy || x === 0 ? `<path d="M${cx() + 40} 136 h${10 + fEl.value * 3} m-8 -6 l8 6 l-8 6" stroke="var(--red)" stroke-width="4" fill="none"/>` : ''}`,
      onChange: show,
    });
    fEl.oninput = () => { b.refresh(); show(); };
    btn.onclick = () => {
      if (busy) return;
      const F = +fEl.value;
      const m = 1 + b.at.size;
      const a = F / m;
      const T = Math.sqrt((2 * S) / a);
      busy = btn.disabled = fEl.disabled = box.inert = true;
      animate(box, T, (s) => { x = (a * s * s) / 2; b.refresh(); }, (ok) => {
        if (ok) runs.push([F, m, T, a]);
        show();
        setTimeout(() => {
          busy = btn.disabled = fEl.disabled = box.inert = false;
          x = 0;
          b.refresh();
        }, ok ? 600 : 0);
      });
    };
    show();
    return b;
  },
  tasks: [
    { num: t('F = 6 Н, жалпы масса 3 кг. Ылдамдануу канча?'), a: 2, u: t('м/с²'), h: t('Арабага 2 жүк кой: 1 + 2 = 3 кг. a = F / m.'), e: '6 : 3 = 2.' },
    { num: t('Күч өзгөрбөй, масса 4 эсе өссө, ылдамдануу канча эсе азаят?'), a: 4, u: t('эсе'), h: t('Бош арабаны жана 3 жүк салынган арабаны салыштыр.'), e: t('a = F / m, ошондуктан 4 эсе азаят.') },
  ],
};

export const inertia = {
  goal: t('Араба тосмого урунуп токтогондо, анын үстүндөгү жүк кыймылын улантарын байкайсың.'),
  steps: [t('Арабага бир жүктү кой.'), t('Ылдамдыкты жана беттин түрүн танда.'), t('«Баштоо» баскычын бас жана жүк канча метр жылганын жаз. Жүктү алмаштырып кайтала.')],
  mount(box, res) {
    const G = 10;
    const M = 35; // 1 м = 35 px
    const surf = [[t('Муз'), 0.1], [t('Тактай'), 0.3], [t('Килем'), 0.6]];
    let cart = 45;
    let load = null; // жүктүн өз орду (арабадан ажыраганда)
    let busy = false;
    const c = controls(box, `${slider({ id: 'inertia-v', label: t('Ылдамдык'), min: 1, max: 4, value: 2 })}<div class="sl s2"><label for="inertia-s">${t('Бет')}</label><select id="inertia-s">${surf.map(([n, mu], i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>${n} (μ = ${num(mu)})</option>`).join('')}</select></div><button class="btn y" style="margin:6px 0 14px">▶ ${t('Баштоо')}</button>`);
    const v = c.querySelector('input');
    const s = c.querySelector('select');
    const btn = c.querySelector('button');
    const tokens = [
      { id: 'wood', name: t('Жыгач жүк, 0,2 кг'), svg: block(60, 30, '#d9a441', `${num(0.2)} ${t('кг')}`) },
      { id: 'steel', name: t('Болот жүк, 2 кг'), svg: block(60, 30, '#9aa3b5', `2 ${t('кг')}`) },
    ];
    const out = () => { c.querySelector('output').textContent = `${v.value} ${t('м/с')}`; };
    const home = () => { cart = 45; load = null; };
    const b = mountBoard(box, {
      h: 250, label: t('Араба, тосмо жана жүктөр'), tokens,
      home: (k, i) => [170 + i * 140, 222],
      zones: [{ id: 'cart', x: 0, y: 0, w: 480, h: 185, max: 1 }],
      place: () => [load ?? cart, 93],
      draw: () => `<path d="M0 147 H150" stroke="currentColor" stroke-width="4"/><path d="M150 108 H478 V174 H150 Z" fill="var(--card)" stroke="currentColor" stroke-width="3"/>${[0, 2, 4, 6, 8].map((k) => `<path d="M${168 + k * M} 108 v10" stroke="currentColor" stroke-width="2"/>${txt(168 + k * M, 136, k)}`).join('')}${txt(310, 164, t('метр'))}<rect x="${cart - 40}" y="108" width="80" height="20" rx="4" fill="#c8102e" stroke="#1d2b4f" stroke-width="2"/>${wheels(cart, 137)}`,
      onChange: () => { home(); b.refresh(); },
    });
    v.oninput = out;
    btn.onclick = () => {
      if (busy) return;
      if (!b.at.size) { res.textContent = t('Адегенде арабага жүк кой.'); return; }
      const V = +v.value;
      const mu = surf[s.value][1];
      const dist = (V * V) / (2 * mu * G);
      const t1 = (108 - 45) / (M * V);
      const t2 = V / (mu * G);
      busy = btn.disabled = box.inert = true;
      home();
      animate(box, t1 + t2, (k) => {
        cart = Math.min(108, 45 + M * V * k);
        const q = k - t1;
        load = q > 0 ? 108 + M * (V * q - (mu * G * q * q) / 2) : null;
        b.refresh();
      }, (ok) => {
        busy = btn.disabled = box.inert = false;
        if (ok) res.innerHTML = `${t('Араба токтоду, жүк дагы')} <b>${num(dist, 2)} ${t('м')}</b> ${t('жылды')}. s = v² / (2μg) = ${V * V} : (2 · ${num(mu)} · 10).`;
        else { home(); b.refresh(); }
      });
    };
    out();
    res.textContent = t('Жүк инерция боюнча алдыга жылат, сүрүлүү аны акырындап токтотот.');
    return b;
  },
  tasks: [
    { sort: t('Жүктүн жылган аралыгы эмнеге көз каранды?'), g: { [t('Көз каранды')]: [t('арабанын ылдамдыгы'), t('беттин түрү')], [t('Көз каранды эмес')]: [t('жүктүн массасы'), t('жүктүн түсү')] }, h: t('Бир эле ылдамдыкта жана бетте эки жүктү салыштыр.') },
    { num: t('Ылдамдык 2 эсе чоңойсо, аралык канча эсе чоңоёт?'), a: 4, u: t('эсе'), h: t('1 м/с жана 2 м/с үчүн өлчө.'), e: '2 · 2 = 4.' },
  ],
};

export const lever = {
  goal: t('Рычагдын тең салмак эрежесин табасың: F₁ · l₁ = F₂ · l₂.'),
  steps: [t('Жүктөрдү рычагдын эки тарабына ил.'), t('Рычаг теңелгенче жүктүн ордун өзгөрт.'), t('Эки тараптагы F · l көбөйтүндүлөрүн салыштыр.')],
  mount(box, res) {
    const tokens = [1, 1, 2, 2, 3, 4].map((F, i) => ({ id: 'f' + i, F, name: `${t('Жүк')} ${F} ${t('Н')}`, svg: block(36, 28, '#ffd84d', F) }));
    const pegs = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
    const M = (at, side) => tokens.filter((k) => at.has(k.id) && Math.sign(+at.get(k.id)) === side).reduce((s, k) => s + k.F * Math.abs(+at.get(k.id)), 0);
    const ang = (at) => (Math.max(-10, Math.min(10, (M(at, 1) - M(at, -1)) * 1.4)) * Math.PI) / 180;
    const pos = (p, at) => [240 + p * 42 * Math.cos(ang(at)), 80 + p * 42 * Math.sin(ang(at))];
    const show = (at) => {
      const l = M(at, -1);
      const r = M(at, 1);
      res.innerHTML = `${t('Сол')}: <b>${num(l / 10)} ${t('Н·м')}</b> · ${t('Оң')}: <b>${num(r / 10)} ${t('Н·м')}</b>. ${!at.size ? t('Жүктөрдү ил.') : l === r ? `<b>${t('Рычаг тең салмакта!')}</b>` : t('Рычаг тең салмакта эмес.')}`;
    };
    const b = mountBoard(box, {
      h: 334, label: t('Рычаг'), tokens,
      home: (k, i) => [65 + i * 70, 310],
      zones: pegs.map((p) => ({ id: String(p), x: 240 + p * 42 - 21, y: 20, w: 42, h: 250, max: 3 })),
      place: (z, i, k, at) => { const [x, y] = pos(+z, at); return [x, y + 34 + i * 30]; },
      draw: (at) => {
        const [x1, y1] = pos(-5.3, at);
        const [x2, y2] = pos(5.3, at);
        return `<path d="M240 84 L212 262 H268 Z" fill="var(--card)" stroke="currentColor" stroke-width="3"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><circle cx="240" cy="80" r="8" fill="var(--red)"/>${pegs.map((p) => { const [x, y] = pos(p, at); return `<path d="M${x} ${y} V${y + 22}" stroke="currentColor" stroke-width="2"/>${txt(x, y - 12, Math.abs(p) * 10, 'style="font-size:14px"')}`; }).join('')}${txt(240, 56, t('см'))}${txt(240, 284, t('Жүктөр, Н'))}`;
      },
      onChange: show,
    });
    show(b.at);
    return b;
  },
  tasks: [
    { num: t('Солдо 30 см аралыкта 2 Н жүк илинген. 3 Н жүктү оңго канча см аралыкка илесиң?'), a: 20, u: t('см'), h: 'F₁ · l₁ = F₂ · l₂.', e: '2 · 30 : 3 = 20.' },
    { num: t('Узун ийин кыскасынан 5 эсе узун. Рычаг күчтөн канча эсе утуш берет?'), a: 5, u: t('эсе'), h: t('Ийин канча эсе узун болсо, күч ошончо эсе аз керек.'), e: t('l₁ / l₂ = 5, демек күчтөн 5 эсе утабыз.') },
  ],
};
