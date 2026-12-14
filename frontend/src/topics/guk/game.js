/* Оюн: «Пружина мастери». 5 раунд:
   1) божомол: жүк 2 эсе оор — узаруу канча?   2) тандоо: кайсы пружина катуураак?
   3) эсептөө: F = k·x                          4) эсептөө: k = F/x
   5) слайдер: жүктү тандап, пружинаны так 4 см белгисине чейин соз (g = 10 Н/кг). */
import * as progress from '../../core/progress.js';
import { fmt, feedback, slider } from '../../core/ui.js';
import { finishGame, XP_PER_CORRECT } from '../../core/topic.js';
import { L } from './text.js';

const G = 10;              // оюнда эсептөө жеңил болсун деп g = 10 Н/кг (тапшырмада ачык жазылган)
const TOP = 26;            // шыптын бийиктиги (viewBox 0 0 900 300)
const L0 = 70;             // созулбаган пружинанын узундугу, px
const S = 14;              // 1 см = 14 px
const ZERO = TOP + L0;     // узаруунун нөлү (сызгычтагы 0)
const ROUNDS = 5;

/** Зигзаг пружина: cx — борбору, len — узундугу (px). */
function springPath(cx, len, w = 18, n = 8) {
  const y1 = TOP + 6;
  const y2 = TOP + len - 6;
  const h = (y2 - y1) / (2 * n);
  let d = `M${cx} ${TOP} V${y1}`;
  for (let j = 1; j < 2 * n; j++) d += ` L${cx + (j % 2 ? w : -w)} ${y1 + j * h}`;
  return d + ` L${cx} ${y2} V${TOP + len}`;
}

export function mountGame(sec, { slug }) {
  sec.innerHTML = `<div class="gtop"><h2 style="margin:0">2. ${L('Оюн')}: ${L('Пружина мастери')}</h2><div class="dots"></div></div>
<div class="track"><svg viewBox="0 0 900 300" aria-label="${L('Шыпка илинген пружина, жүк жана сантиметр сызгычы')}"></svg></div>
<div class="gbox"></div>`;
  const stage = sec.querySelector('.track svg');
  const gbox = sec.querySelector('.gbox');
  const $ = (s) => gbox.querySelector(s);
  const reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  let ri = 0;
  let mist = 0;
  let busy = false;
  let raf = 0;
  let scene = { springs: [], rulerX: 470, target: null };

  /* ---------- сахна ---------- */
  function draw() {
    const { springs, rulerX, target } = scene;
    // Шып (штрихтелген)
    let s = `<path d="M200 ${TOP} H700" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`;
    for (let x = 206; x < 700; x += 16) s += `<line x1="${x}" y1="${TOP}" x2="${x + 10}" y2="${TOP - 10}" stroke="currentColor" stroke-width="2"/>`;
    // Сызгыч: 0 — созулбаган пружинанын учу
    s += `<rect x="${rulerX}" y="${ZERO - 8}" width="34" height="${10 * S + 16}" rx="3" style="fill:light-dark(#fff9d6,#2b2a1c)" stroke="currentColor" stroke-width="2"/>`;
    for (let cm = 0; cm <= 10; cm++) {
      const y = ZERO + cm * S;
      s += `<line x1="${rulerX}" y1="${y}" x2="${rulerX + (cm % 2 ? 8 : 14)}" y2="${y}" stroke="currentColor" stroke-width="1.5"/>`;
      if (cm % 2 === 0) s += `<text x="${rulerX + 30}" y="${y + 4}" text-anchor="end" font-family="Rubik" font-size="11" fill="currentColor">${cm}</text>`;
    }
    s += `<text x="${rulerX + 17}" y="${ZERO - 14}" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="20" fill="currentColor">${L('см')}</text>`;
    if (target != null) {
      const y = ZERO + target * S;
      s += `<line x1="${rulerX - 6}" y1="${y}" x2="${rulerX + 40}" y2="${y}" stroke="var(--red)" stroke-width="3"/><text x="${rulerX + 46}" y="${y + 7}" font-family="Caveat" font-weight="700" font-size="24" fill="var(--red)">🎯 ${fmt(target)} ${L('см')}</text>`;
    }
    // Пружиналар жана жүктөр
    springs.forEach((p) => {
      const end = ZERO + p.xcm * S;
      const toRuler = p.cx < rulerX ? [p.cx + 22, rulerX] : [rulerX + 34, p.cx - 22];
      s += `<line x1="${toRuler[0]}" y1="${end}" x2="${toRuler[1]}" y2="${end}" stroke="currentColor" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="4 4"/>`;
      s += `<path d="${springPath(p.cx, L0 + p.xcm * S)}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      s += `<line x1="${p.cx}" y1="${end}" x2="${p.cx}" y2="${end + 8}" stroke="currentColor" stroke-width="3"/>`;
      s += `<rect x="${p.cx - 28}" y="${end + 8}" width="56" height="40" rx="5" fill="${p.col || '#c8102e'}" stroke="#1d2b4f" stroke-width="2.5"/>`;
      s += `<text x="${p.cx}" y="${end + 34}" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="17" fill="${p.col === '#ffd84d' ? '#1d2b4f' : '#fff'}">${p.load}</text>`;
      if (p.name) s += `<text x="${p.cx - 34}" y="${ZERO - 24}" text-anchor="end" font-family="Caveat" font-weight="700" font-size="30" fill="currentColor">${p.name}</text>`;
      if (p.k) s += `<text x="${p.cx + (p.cx < rulerX ? -34 : 34)}" y="${ZERO + 4}" text-anchor="${p.cx < rulerX ? 'end' : 'start'}" font-family="Caveat" font-weight="700" font-size="22" fill="currentColor">k = ${p.k} ${L('Н/м')}</text>`;
    });
    stage.innerHTML = s;
  }

  /** Пружиналардын узаруусун жылмакай өзгөртөт (to — ар бир пружина үчүн см). */
  function stretch(to, done) {
    cancelAnimationFrame(raf);
    const from = scene.springs.map((p) => p.xcm);
    const t0 = performance.now();
    const dur = reduce() ? 0 : 900;
    const step = (now) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = 1 - Math.pow(1 - k, 3);
      scene.springs.forEach((p, i) => { p.xcm = from[i] + (to[i] - from[i]) * e; });
      draw();
      if (k < 1) raf = requestAnimationFrame(step);
      else if (done) done();
    };
    raf = requestAnimationFrame(step);
  }

  /* ---------- жалпы бөлүктөр ---------- */
  function dots() {
    sec.querySelector('.dots').innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < ri ? 'd' : i === ri ? 'c' : ''}"></i>`).join('');
  }

  /** Раунддун feedback'и. Туура болсо +10 XP. retry=true — «Кийинки» баскычы жок, кайра аракет кылат. */
  function fb(ok, html, retry) {
    const next = { label: ok && ri >= ROUNDS - 1 ? L('Жыйынтык →') : L('Кийинки раунд →'), onClick: () => { ri++; round(); } };
    feedback($('.fb'), ok, html, ok || !retry ? next : null);
    if (ok) progress.addXP(XP_PER_CORRECT);
  }

  /** Тандоо раунду: варианттар → туура/туура эмес → after(ok). */
  function choice(q, options, answer, after) {
    gbox.innerHTML = `<p class="q">${q}</p><div class="opts">${options.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div><div class="fb"></div>`;
    const opts = gbox.querySelectorAll('.opt');
    opts.forEach((b) => (b.onclick = () => {
      if (busy) return;
      busy = true;
      const ok = +b.dataset.i === answer;
      if (!ok) mist++;
      opts.forEach((o) => (o.disabled = true));
      b.classList.add(ok ? 'good' : 'bad');
      opts[answer].classList.add('good');
      after(ok);
    }));
  }

  /** Эсептөө раунду: санды жазат; check(v) → {ok, html} же {hint}. Ар бир ката — mist++. */
  function calc(q, unit, label, check) {
    gbox.innerHTML = `<p class="q">${q}</p><form class="inrow"><input class="num" type="text" inputmode="decimal" autocomplete="off" aria-label="${label}" placeholder="?"><span>${unit}</span><button class="btn y">${L('Текшерүү')}</button></form><div class="fb"></div>`;
    let tries = 0;
    $('form').onsubmit = (e) => {
      e.preventDefault();
      if (busy) return;
      const v = parseFloat($('input').value.trim().replace(',', '.'));
      if (isNaN(v)) return feedback($('.fb'), false, L('Санды жаз, мисалы: 2,5'));
      const r = check(v, tries);
      if (r.ok) {
        busy = true;
        $('input').disabled = true;
        fb(true, r.html);
      } else {
        tries++;
        mist++;
        fb(false, r.hint, true);
      }
    };
  }

  /* ---------- раунддар ---------- */
  function round() {
    cancelAnimationFrame(raf);
    busy = false;
    dots();
    if (ri >= ROUNDS) return finish();
    [round1, round2, round3, round4, round5][ri]();
  }

  // 1) Божомол: x күчкө түз пропорциялуу
  function round1() {
    scene = { springs: [{ cx: 400, xcm: 2, load: `2 ${L('Н')}`, k: 100 }], rulerX: 470, target: null };
    draw();
    choice(L('1-раунд. Катуулугу 100 Н/м пружинага 2 Н жүк илинди — ал 2 см созулду. Жүктү эки эсе оорлотсок (4 Н), пружина канча созулат?'),
      [L('2 см — ошончо эле'), L('4 см — эки эсе көп'), L('1 см — эки эсе аз')], 1, (ok) => {
        scene.springs[0].load = `4 ${L('Н')}`;
        stretch([4], () => fb(ok, `${ok ? L('Туура!') : L('Туура эмес.')} ${L('Гук закону боюнча узаруу күчкө түз пропорциялуу: күч 2 эсе көбөйсө, узаруу да 2 эсе көбөйөт. x = F / k = 4 Н : 100 Н/м = 0,04 м = <b>4 см</b>.')}`));
      });
  }

  // 2) Тандоо: бирдей күчтө аз созулганы катуураак
  function round2() {
    scene = { springs: [{ cx: 320, xcm: 0, load: `4 ${L('Н')}`, name: 'A' }, { cx: 580, xcm: 0, load: `4 ${L('Н')}`, name: 'B', col: '#ffd84d' }], rulerX: 433, target: null };
    draw();
    stretch([8, 2]);
    choice(L('2-раунд. Эки пружинага бирдей 4 Н жүк илинди. Кайсы пружина катуураак (k чоңураак)?'),
      [L('A пружина'), L('B пружина'), L('Экөө бирдей')], 1, (ok) => {
        fb(ok, `${ok ? L('Туура!') : L('Туура эмес.')} ${L('Бирдей күч менен аз созулган пружина катуураак. k = F / x: A үчүн 4 Н : 0,08 м = 50 Н/м, B үчүн 4 Н : 0,02 м = <b>200 Н/м</b>. B пружина 4 эсе катуу.')}`);
      });
  }

  // 3) Эсептөө: F = k · x
  function round3() {
    scene = { springs: [{ cx: 400, xcm: 0, load: `? ${L('Н')}`, k: 100 }], rulerX: 470, target: null };
    draw();
    stretch([5]);
    calc(L('3-раунд. Катуулугу k = 100 Н/м пружина x = 5 см созулду. Серпилгич күч канча ньютон?'), L('Н'), L('Серпилгич күч'), (v, tries) => {
      if (Math.abs(v - 5) < 0.01) {
        scene.springs[0].load = `5 ${L('Н')}`;
        draw();
        return { ok: true, html: L('Туура! F = k · x = 100 Н/м · 0,05 м = <b>5 Н</b>.') };
      }
      if (Math.abs(v - 500) < 0.01) return { hint: L('Сен x\'ти сантиметр менен алгансың: 100 · 5 = 500. Адегенде котор: 5 см = 0,05 м.') };
      return { hint: tries < 1 ? L('Азырынча туура эмес. Кеңеш: F = k · x. Узарууну метрге котор: 5 см = 0,05 м.') : L('100 · 0,05 — бул 100дүн жүздөн беш бөлүгү. Канча болот?') };
    });
  }

  // 4) Эсептөө: k = F / x
  function round4() {
    scene = { springs: [{ cx: 400, xcm: 0, load: `6 ${L('Н')}` }], rulerX: 470, target: null };
    draw();
    stretch([3]);
    calc(L('4-раунд. Пружинага 6 Н жүк илгенде ал 3 см созулду. Анын катуулугу k канча Н/м?'), L('Н/м'), L('Катуулук'), (v, tries) => {
      if (Math.abs(v - 200) < 0.01) return { ok: true, html: L('Туура! k = F / x = 6 Н : 0,03 м = <b>200 Н/м</b>.') };
      if (Math.abs(v - 2) < 0.01) return { hint: L('Сен x\'ти сантиметр менен алгансың: 6 : 3 = 2. Адегенде котор: 3 см = 0,03 м.') };
      return { hint: tries < 1 ? L('Азырынча туура эмес. Кеңеш: k = F / x. Күчтү узарууга (метр менен) бөл.') : L('6 : 0,03 = 600 : 3. Эми бөлүп көр.') };
    });
  }

  // 5) Слайдер: керектүү жүктү тандоо (g = 10 Н/кг)
  function round5() {
    const K = 200;
    const TARGET = 4; // см
    const mId = `${slug}-gm`;
    scene = { springs: [{ cx: 400, xcm: 0, load: '', k: K, col: '#ffd84d' }], rulerX: 470, target: TARGET };
    draw();
    gbox.innerHTML = `<p class="q">${L('5-раунд. Катуулугу {k} Н/м пружинаны так 🎯 {x} см белгисине чейин созуш керек. Кандай жүк илесиң? Эсептөөдө g = 10 Н/кг деп ал.', { k: K, x: TARGET })}</p>`
      + slider({ id: mId, label: L('Жүк'), min: 100, max: 1500, step: 100, value: 300 })
      + `<p class="sub" style="font-size:15px;margin:0" data-ref="f"></p><div class="row" style="margin-top:8px"><button class="btn y" data-ref="go">▶ ${L('Жүктү илүү')}</button></div><div class="fb"></div>`;
    const m = $('#' + mId);
    const show = () => {
      $(`#${mId}-out`).textContent = `${m.value} ${L('г')}`;
      $('[data-ref="f"]').textContent = L('Оордук күчү: F = m · g = {m} кг · 10 Н/кг = {F} Н', { m: fmt(m.value / 1000), F: fmt((m.value / 1000) * G) });
    };
    m.oninput = show;
    show();
    $('[data-ref="go"]').onclick = () => {
      if (busy) return;
      busy = true;
      m.disabled = true;
      const grams = +m.value;
      const F = (grams / 1000) * G;
      const xcm = (F / K) * 100;
      scene.springs[0].load = `${grams} ${L('г')}`;
      stretch([xcm], () => {
        if (grams === 800) {
          fb(true, L('Так! F = 0,8 кг · 10 Н/кг = 8 Н, x = F / k = 8 Н : 200 Н/м = 0,04 м = <b>4 см</b>.'));
        } else {
          mist++;
          busy = false;
          m.disabled = false;
          fb(false, `${L('Пружина {x} см созулду, белги — {t} см.', { x: fmt(xcm), t: TARGET })} ${xcm < TARGET ? L('Жүк жеңил — оорураак жүк ил.') : L('Жүк оор — жеңилирээк жүк ил.')} ${L('Кеңеш: адегенде керектүү күчтү тап: F = k · x.')}`, true);
        }
      });
    };
  }

  function finish() {
    scene = { springs: [], rulerX: 470, target: null };
    draw();
    finishGame(gbox, {
      slug,
      mistakes: mist,
      title: L('Пружиналар сыналды!'),
      perfectMsg: L('Мыкты! Сен Гук законун так колдоносуң.'),
      onAgain: () => { ri = 0; mist = 0; round(); },
    });
  }

  round();
}
