/* Оюн: «Чөгөт же калкыйт?». 4 раунд.
   Ар бир буюм үчүн: 1) окуучу божомолдойт, 2) буюмду сууга сүйрөп таштайт
   (же «Сууга таштоо» баскычын басат), 3) буюм чын эле чөгөт же калкыйт.
   Калкыган буюмдун суу астындагы бөлүгү ρ / ρсуу га барабар — сүрөттө так ошондой.
   4-раундда масса жана көлөм гана берилет: тыгыздыкты окуучу өзү эсептейт. */
import * as progress from '../../core/progress.js';
import { feedback } from '../../core/ui.js';
import { decimal, lang } from '../../core/i18n.js';
import { finishGame, XP_PER_CORRECT } from '../../core/topic.js';
import { L } from './text.js';

const WATER = 1000; // кг/м³

/* Сахна: viewBox 0 0 900 300. Сол жакта текче, оң жакта суу куюлган идиш. */
const SHELF_Y = 250;
const SHELF_SLOTS = [130, 330]; // текчедеги буюмдардын борбору (x)
const TANK = { x0: 500, x1: 870, top: 60, bottom: 288, surface: 130 };
const TANK_SLOTS = [605, 770]; // идиштеги буюмдардын борбору (x)

const fmt2 = (x) => decimal((Math.round(x * 100) / 100).toString());
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : ' ');

/* Буюмдардын кол менен чийилген сүрөттөрү (сол жогорку бурчу — 0,0). */
const SHAPES = {
  ice: { w: 60, h: 50, svg: '<rect width="60" height="50" rx="8" fill="#cdeefe" stroke="#1d2b4f" stroke-width="2.5"/><path d="M10 12 h14 M10 20 h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' },
  nail: { w: 90, h: 16, svg: '<rect width="8" height="16" rx="2" fill="#9aa3b5" stroke="#1d2b4f" stroke-width="2"/><path d="M8 5 H76 L90 8 L76 11 H8 Z" fill="#9aa3b5" stroke="#1d2b4f" stroke-width="2" stroke-linejoin="round"/>' },
  log: { w: 170, h: 50, svg: '<rect width="170" height="50" rx="22" fill="#c58b4f" stroke="#1d2b4f" stroke-width="2.5"/><ellipse cx="148" cy="25" rx="16" ry="22" fill="#e2b27a" stroke="#1d2b4f" stroke-width="2"/><ellipse cx="148" cy="25" rx="7" ry="10" fill="none" stroke="#1d2b4f" stroke-width="1.5"/><path d="M20 16 H110 M30 32 H120" stroke="#8a5a2b" stroke-width="2" stroke-linecap="round"/>' },
  ball: { w: 34, h: 34, svg: '<circle cx="17" cy="17" r="16" fill="#9aa3b5" stroke="#1d2b4f" stroke-width="2.5"/><circle cx="11" cy="11" r="4" fill="#fff" opacity=".7"/>' },
  candle: { w: 34, h: 80, svg: '<rect y="6" width="34" height="74" rx="4" fill="#fff3c4" stroke="#1d2b4f" stroke-width="2.5"/><path d="M17 6 V0" stroke="#1d2b4f" stroke-width="2.5" stroke-linecap="round"/>' },
  spoon: { w: 100, h: 26, svg: '<ellipse cx="18" cy="13" rx="17" ry="12" fill="#c9ced8" stroke="#1d2b4f" stroke-width="2.5"/><path d="M34 11 H98 V15 H34 Z" fill="#c9ced8" stroke="#1d2b4f" stroke-width="2" stroke-linejoin="round"/>' },
  cube: { w: 64, h: 64, svg: '<rect width="64" height="64" rx="4" fill="#ffd84d" stroke="#1d2b4f" stroke-width="2.5"/><text x="32" y="44" text-anchor="middle" font-family="Rubik" font-weight="800" font-size="34" fill="#1d2b4f">?</text>' },
};

/* Тыгыздыктар китептеги таблица боюнча (кг/м³). g: true — окуучуга г/см³ менен көрсөтүлөт. */
const ITEMS = {
  ice: { name: L('Муз кесеги'), rho: 900 },
  nail: { name: L('Темир мык'), rho: 7800 },
  log: { name: L('Чоң карагай бөрөнө'), rho: 400, note: L('Бөрөнө чоң жана оор, бирок анын тыгыздыгы суунукунан аз.') },
  ball: { name: L('Кичинекей темир шарик'), rho: 7800, note: L('Шарик кичинекей жана жеңил, бирок анын тыгыздыгы суунукунан чоң. Чоң-кичинелиги эмес, тыгыздыгы маанилүү!') },
  candle: { name: L('Парафин шам'), rho: 900, g: true },
  spoon: { name: L('Алюминий кашык'), rho: 2700, g: true },
  cube: { name: L('Белгисиз кубик'), rho: 600, g: true },
};

const ROUNDS = [
  { q: L('Адегенде божомолдо, анан буюмду сууга таштап текшер!'), items: ['ice', 'nail'] },
  { q: L('Бөрөнө чоң, шарик кичинекей. Кайсынысы чөгөт?'), items: ['log', 'ball'] },
  { q: L('Бул жолу тыгыздык г/см³ менен берилген. Суунуку — 1 г/см³.'), items: ['candle', 'spoon'] },
  { q: L('Белгисиз кубиктин массасы 120 г, көлөмү 200 см³.'), items: ['cube'], calc: { m: 120, V: 200 } },
];

export function mountGame(sec, { slug }) {
  sec.innerHTML = `<div class="gtop"><h2 style="margin:0">2. ${L('Оюн')}: ${L('Чөгөт же калкыйт?')}</h2><div class="dots"></div></div>
<div class="track"><svg viewBox="0 0 900 300" aria-label="${L('Сол жакта буюмдар коюлган текче, оң жакта суу куюлган идиш')}"></svg></div>
<div class="gbox"></div>`;
  const stage = sec.querySelector('.track svg');
  const gbox = sec.querySelector('.gbox');
  const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  let ri = 0;          // раунд
  let mist = 0;        // каталар
  let items = [];      // учурдагы раунддун буюмдары
  let idx = 0;         // учурдагы буюм
  let raf = 0;
  let drag = null;
  let calcKnown = true; // 4-раундда тыгыздык эсептелгенге чейин false

  const densText = (it) => (!calcKnown && it.key === 'cube') ? '?'
    : it.g ? `${fmt2(it.rho / 1000)} ${L('г/см³')}` : `${thousands(it.rho)} ${L('кг/м³')}`;
  const waterText = (it) => (it.g ? L('1 г/см³') : L('1 000 кг/м³'));

  /* ---------- сахна ---------- */
  function home(it) { it.x = SHELF_SLOTS[it.slot] - it.w / 2; it.y = SHELF_Y - it.h; }

  function finalPos(it) {
    const x = TANK_SLOTS[it.slot] - it.w / 2;
    const y = it.rho > WATER ? TANK.bottom - it.h : TANK.surface - it.h * (1 - it.rho / WATER);
    return [x, y];
  }

  function render() {
    const cx = (TANK.x0 + TANK.x1) / 2;
    let s = `<text x="24" y="40" font-family="Caveat" font-weight="700" font-size="26" fill="currentColor">${L('Текче')}</text>`
      + `<line x1="20" y1="${SHELF_Y}" x2="440" y2="${SHELF_Y}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
      + `<text x="${cx}" y="${TANK.top - 14}" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="24" fill="currentColor">${L('Суу: ρ = 1 000 кг/м³ = 1 г/см³')}</text>`;
    items.forEach((it, i) => {
      s += `<g data-i="${i}"${it.ready ? ' class="drag"' : ''} transform="translate(${it.x} ${it.y})">${SHAPES[it.key].svg}`
        + (it.ready ? `<rect class="pulse" x="-7" y="-7" width="${it.w + 14}" height="${it.h + 14}" rx="8" fill="none" stroke="#c8102e" stroke-width="2.5" stroke-dasharray="6 5"/>` : '')
        + '</g>';
      if (it.where === 'shelf') {
        const sx = SHELF_SLOTS[it.slot];
        const line2 = (!calcKnown && it.key === 'cube') ? L('m = 120 г, V = 200 см³') : 'ρ = ' + densText(it);
        s += `<text x="${sx}" y="270" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="20" fill="currentColor">${it.name}</text>`
          + `<text x="${sx}" y="291" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="20" fill="var(--red)">${line2}</text>`;
      }
    });
    // Суу буюмдардын үстүнөн тартылат — суу астындагы бөлүгү көгүш болуп көрүнөт
    let wave = `M${TANK.x0 + 2} ${TANK.surface}`;
    for (let x = TANK.x0 + 2; x < TANK.x1 - 2; x += 46) wave += ` q 11.5 -5 23 0 q 11.5 5 23 0`;
    s += `<rect x="${TANK.x0 + 2}" y="${TANK.surface}" width="${TANK.x1 - TANK.x0 - 4}" height="${TANK.bottom - TANK.surface}" fill="#2f6fd6" fill-opacity=".28" pointer-events="none"/>`
      + `<path d="${wave}" fill="none" stroke="#2f6fd6" stroke-width="2" pointer-events="none"/>`
      + `<path d="M${TANK.x0} ${TANK.top} V${TANK.bottom + 2} H${TANK.x1} V${TANK.top}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" pointer-events="none"/>`;
    stage.innerHTML = s;
  }

  /* ---------- сүйрөө (чычкан, манжа, калем) ---------- */
  const toSvg = (e) => {
    const p = stage.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(stage.getScreenCTM().inverse());
  };
  stage.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('g.drag');
    if (!g) return;
    const it = items[+g.dataset.i];
    const p = toSvg(e);
    drag = { it, g, dx: p.x - it.x, dy: p.y - it.y };
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* көрсөткүч жоголуп кетсе да сүйрөө иштей берет */ }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toSvg(e);
    drag.it.x = p.x - drag.dx;
    drag.it.y = p.y - drag.dy;
    drag.g.setAttribute('transform', `translate(${drag.it.x} ${drag.it.y})`);
  });
  const endDrag = () => {
    if (!drag) return;
    const it = drag.it;
    drag = null;
    const cx = it.x + it.w / 2;
    if (cx > TANK.x0 && cx < TANK.x1) drop(it);
    else { home(it); render(); } // идиштен тышка таштаса — текчеге кайтат
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /** Буюмду сууга түшүрүү анимациясы: идиштин үстүнө жылат, анан чөгөт же калкып калат. */
  function drop(it) {
    if (!it.ready) return;
    it.ready = false;
    it.where = 'water';
    stage.style.touchAction = '';
    const btn = gbox.querySelector('[data-ref="drop"]');
    if (btn) btn.disabled = true;
    const [x1, y1] = finalPos(it);
    const x0 = it.x;
    const y0 = it.y;
    const yA = Math.min(y0, TANK.surface - it.h - 14);
    const t0 = performance.now();
    const step = (now) => {
      const k = reduce() ? 1 : Math.min(1, (now - t0) / 1400);
      if (k < 0.35) {
        const a = k / 0.35;
        it.x = x0 + (x1 - x0) * a;
        it.y = y0 + (yA - y0) * a;
      } else {
        const b = (k - 0.35) / 0.65;
        it.x = x1;
        it.y = yA + (y1 - yA) * (1 - Math.pow(1 - b, 3)); // сууда жайлайт
      }
      render();
      if (k < 1) raf = requestAnimationFrame(step);
      else reveal(it);
    };
    raf = requestAnimationFrame(step);
  }

  /* ---------- раунддар ---------- */
  function dots() {
    sec.querySelector('.dots').innerHTML = ROUNDS.map((_, i) => `<i class="${i < ri ? 'd' : i === ri ? 'c' : ''}"></i>`).join('');
  }

  function startRound() {
    cancelAnimationFrame(raf);
    stage.style.touchAction = '';
    dots();
    if (ri >= ROUNDS.length) return finish();
    const r = ROUNDS[ri];
    items = r.items.map((key, slot) => {
      const it = { key, ...ITEMS[key], w: SHAPES[key].w, h: SHAPES[key].h, slot, ready: false, where: 'shelf' };
      home(it);
      return it;
    });
    idx = 0;
    calcKnown = !r.calc;
    render();
    if (r.calc) askCalc();
    else askPredict();
  }

  /** 4-раунд: адегенде тыгыздыкты эсептөө. */
  function askCalc() {
    const r = ROUNDS[ri];
    const { m, V } = r.calc;
    const ans = m / V;
    gbox.innerHTML = `<p class="q">${L('{n}-раунд.', { n: ri + 1 })} ${r.q} ${L('Адегенде анын тыгыздыгын эсепте.')}</p>`
      + `<form class="inrow"><label for="${slug}-rho">ρ =</label><input id="${slug}-rho" class="num" type="text" inputmode="decimal" autocomplete="off" placeholder="?"><span>${L('г/см³')}</span><button class="btn y">${L('Текшерүү')}</button></form><div class="fb"></div>`;
    const form = gbox.querySelector('form');
    const input = gbox.querySelector('input');
    const fbBox = gbox.querySelector('.fb');
    let tries = 0;
    form.onsubmit = (e) => {
      e.preventDefault();
      const v = parseFloat(input.value.trim().replace(',', '.'));
      if (isNaN(v)) return feedback(fbBox, false, L('Санды жаз, мисалы: 2,5'));
      if (Math.abs(v - ans) < 0.001) {
        progress.addXP(XP_PER_CORRECT);
        calcKnown = true;
        input.disabled = true;
        form.querySelector('button').disabled = true;
        render();
        feedback(fbBox, true, L('Туура! ρ = {m} г : {V} см³ = <b>{r} г/см³</b> (= {k} кг/м³).', { m, V, r: fmt2(ans), k: thousands(ans * 1000) }), { label: L('Эми божомолдо →'), onClick: askPredict });
      } else if (Math.abs(v - ans * 1000) < 0.5) {
        // Туура сан, бирок башка бирдикте — ката деп эсептебейбиз
        feedback(fbBox, false, L('{k} кг/м³ — бул да туура! Бирок бул жерде жоопту г/см³ менен жаз: {k} кг/м³ = {r} г/см³.', { k: thousands(ans * 1000), r: fmt2(ans) }));
      } else {
        tries++;
        mist++;
        feedback(fbBox, false, tries < 2
          ? L('Азырынча туура эмес. Кеңеш: ρ = m / V — массаны көлөмгө бөл.')
          : L('Эсепте: {m} : {V}. Масса көлөмдөн кичине, ошондуктан жооп 1ден кичине болот.', { m, V }));
      }
    };
  }

  /** Божомол: чөгөт же калкыйт? */
  function askPredict() {
    const r = ROUNDS[ri];
    const it = items[idx];
    gbox.innerHTML = `<p class="q">${L('{n}-раунд.', { n: ri + 1 })} ${r.q}</p>`
      + `<p style="margin:0 0 12px"><b>${it.name}</b>: ρ = ${densText(it)}. ${L('Сууга салсак эмне болот?')}</p>`
      + `<div class="opts"><button class="opt" data-p="sink">⬇ ${L('Чөгөт')}</button><button class="opt" data-p="float">⬆ ${L('Калкыйт')}</button></div>`
      + `<div data-ref="dropRow"></div><div class="fb"></div>`;
    const opts = gbox.querySelectorAll('.opt');
    opts.forEach((b) => (b.onclick = () => {
      it.pred = b.dataset.p;
      opts.forEach((o) => (o.disabled = true));
      b.classList.add('pick');
      gbox.querySelector('[data-ref="dropRow"]').innerHTML = `<div class="row" style="margin-top:14px"><span>${L('Эми буюмду сууга сүйрөп таш, же:')}</span><button class="btn y" data-ref="drop">💧 ${L('Сууга таштоо')}</button></div>`;
      gbox.querySelector('[data-ref="drop"]').onclick = () => drop(it);
      it.ready = true;
      stage.style.touchAction = 'none'; // сүйрөп жатканда бет жылбасын
      render();
    }));
  }

  /** Натыйжа: божомол туура болдубу? */
  function reveal(it) {
    const sinks = it.rho > WATER;
    const ok = it.pred === (sinks ? 'sink' : 'float');
    if (ok) progress.addXP(XP_PER_CORRECT);
    else mist++;
    gbox.querySelectorAll('.opt').forEach((o) => {
      o.classList.remove('pick');
      if (o.dataset.p === (sinks ? 'sink' : 'float')) o.classList.add('good');
      else if (o.dataset.p === it.pred) o.classList.add('bad');
    });
    const v = { name: it.name, d: densText(it), w: waterText(it) };
    let html = `<b>${ok ? L('Туура!') : L('Туура эмес.')}</b> ${sinks ? L('{name}: {d} — суунукунан ({w}) чоң, ошондуктан <b>чөгөт</b>.', v) : L('{name}: {d} — суунукунан ({w}) кичине, ошондуктан <b>калкыйт</b>.', v)}`;
    if (!sinks) html += ` ${L('Анын {p}% бөлүгү суунун астында турат.', { p: Math.round((it.rho / WATER) * 100) })}`;
    if (it.note) html += ' ' + it.note;
    const label = idx < items.length - 1 ? L('Кийинки буюм →') : ri < ROUNDS.length - 1 ? L('Кийинки раунд →') : L('Жыйынтык →');
    feedback(gbox.querySelector('.fb'), ok, html, {
      label,
      onClick: () => {
        idx++;
        if (idx < items.length) askPredict();
        else { ri++; startRound(); }
      },
    });
  }

  function finish() {
    items = [];
    render();
    finishGame(gbox, {
      slug,
      mistakes: mist,
      title: L('Бардык буюмдар сыналды!'),
      perfectMsg: L('Мыкты! Сен тыгыздыкты суунуку менен так салыштырасың.'),
      onAgain: () => { ri = 0; mist = 0; startRound(); },
    });
  }

  startRound();
}
