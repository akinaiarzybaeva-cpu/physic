/* Оюн: «Ылдамдык жарышы». 4 раунд:
   pick — эң ылдам машинаны тап, calc — ылдамдыкты эсепте, tune — ылдамдыкты тууралап, так убакытта жет. */
import * as progress from '../../core/progress.js';
import { fmt, feedback, slider } from '../../core/ui.js';
import { finishGame, XP_PER_CORRECT } from '../../core/topic.js';
import { L } from './text.js';

const COL = ['#e23b3b', '#2f6fd6', '#f2b705'];
const NM = [L('Кызыл'), L('Көк'), L('Сары')];
const ROUNDS = [
  { k: 'pick', q: L('Кайсы машина эң ылдам? Ар биринин жолун жана убактысын салыштыр.'), cars: [[100, 10], [150, 20], [90, 6]] },
  { k: 'pick', q: L('Дагы бир жарыш! Эми кимиси ылдам?'), cars: [[200, 25], [120, 10], [300, 30]] },
  { k: 'calc', q: L('Көк машина 180 м жолду 12 секундда өттү. Анын ылдамдыгы канча м/с?'), cars: [[180, 12]], ans: 15 },
  { k: 'tune', q: L('Сенин машинаң 120 м аралыкты так 8 секундда өтүшү керек — коңгуроо ошондо шыңгырайт. Ылдамдыкты тууралап, жарышты баштагын.'), s: 120, t: 8, ans: 15 },
];
const X0 = 70;
const X1 = 840;

const carSvg = (y, c, x) => `<g transform="translate(${x} ${y})"><path d="M0 18 q4 -14 22 -14 h20 q12 0 18 12 l10 2 q4 1 4 6 v6 h-74z" fill="${c}" stroke="#1d2b4f" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 8 h16 q8 0 11 8 h-27z" fill="#dff1ff" stroke="#1d2b4f" stroke-width="2"/><circle cx="16" cy="30" r="7" fill="#1d2b4f"/><circle cx="58" cy="30" r="7" fill="#1d2b4f"/></g>`;

const toCars = (r) => r.cars.map((c, i) => ({ s: c[0], t: c[1], v: c[0] / c[1], col: COL[i % 3], nm: NM[i % 3] }));

export function mountGame(sec, { slug }) {
  const tvId = `${slug}-tv`;
  sec.innerHTML = `<div class="gtop"><h2 style="margin:0">2. ${L('Оюн')}: ${L('Ылдамдык жарышы')}</h2><div class="dots"></div></div>
<div class="track"><svg viewBox="0 0 900 300"></svg></div>
<div class="gbox"></div>`;
  const trk = sec.querySelector('.track svg');
  const gbox = sec.querySelector('.gbox');
  const $ = (s) => gbox.querySelector(s);

  let ri = 0;
  let mist = 0;
  let busy = false;
  let raf = 0;

  function drawTrack(cars, pos, labels, bell) {
    const h = 300 / cars.length;
    let s = `<rect x="${X1}" y="0" width="14" height="300" fill="url(#${slug}-chk)"/><defs><pattern id="${slug}-chk" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#1d2b4f"/><rect x="7" y="7" width="7" height="7" fill="#1d2b4f"/><rect x="7" width="7" height="7" fill="#fff"/><rect y="7" width="7" height="7" fill="#fff"/></pattern></defs>`;
    s += `<line x1="${X0}" y1="0" x2="${X0}" y2="300" stroke="currentColor" stroke-width="2" stroke-dasharray="6 6"/>`;
    cars.forEach((c, i) => {
      const y = i * h;
      if (i) s += `<line x1="0" y1="${y}" x2="900" y2="${y}" stroke="currentColor" stroke-opacity=".35" stroke-width="2" stroke-dasharray="14 10"/>`;
      s += carSvg(y + h / 2 - 22, c.col, X0 - 74 + pos[i] * (X1 - X0));
      if (labels[i]) s += `<text x="12" y="${y + 20}" font-family="Caveat" font-weight="700" font-size="24" fill="currentColor">${labels[i]}</text>`;
    });
    if (bell) s += `<text x="${X1 - 150}" y="34" font-family="Rubik" font-weight="700" font-size="22" fill="currentColor">${bell}</text>`;
    trk.innerHTML = s;
  }

  function dots() {
    sec.querySelector('.dots').innerHTML = ROUNDS.map((_, i) => `<i class="${i < ri ? 'd' : i === ri ? 'c' : ''}"></i>`).join('');
  }

  /** Жарыш анимациясы. bellT берилсе — коңгуроо убактысы (tune раунду). */
  function race(cs, done, bellT, lab) {
    const T = bellT ? Math.max(bellT, Math.max(...cs.map((c) => c.t))) + 0.3 : Math.max(...cs.map((c) => c.t));
    const dur = Math.min(4200, T * 450);
    const maxS = Math.max(...cs.map((c) => c.s));
    const vmax = Math.max(...cs.map((c) => c.v));
    const Tview = bellT ? T : maxS / vmax;
    const t0 = performance.now();
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const step = (now) => {
      const k = reduce ? 1 : Math.min(1, (now - t0) / dur);
      const tim = k * Tview;
      const pos = cs.map((c) => Math.min(1, (c.v * tim) / (bellT ? c.s : maxS)));
      drawTrack(cs, pos, cs.map((c) => lab || `${c.nm || ''} ${fmt(Math.min(c.v * tim, c.s))} ${L('м')}`), bellT ? `⏱ ${fmt(Math.min(tim, T))} ${L('с')}` : '');
      if (k < 1) raf = requestAnimationFrame(step);
      else done();
    };
    raf = requestAnimationFrame(step);
  }

  /** Раунддун feedback'и. Туура болсо +10 XP. retry=true болсо «Кийинки» баскычы жок — кайра аракет кылат. */
  function fb(ok, html, retry) {
    const nextRound = { label: ok && ri >= ROUNDS.length - 1 ? L('Жыйынтык →') : L('Кийинки раунд →'), onClick: () => { ri++; round(); } };
    feedback($('.fb'), ok, html, ok || !retry ? nextRound : null);
    if (ok) progress.addXP(XP_PER_CORRECT);
  }

  function round() {
    cancelAnimationFrame(raf);
    busy = false;
    dots();
    if (ri >= ROUNDS.length) return finish();
    const r = ROUNDS[ri];

    if (r.k === 'pick') {
      const cs = toCars(r);
      drawTrack(cs, cs.map(() => 0), cs.map((c) => `${c.nm}: ${c.s} ${L('м')} · ${c.t} ${L('с')}`));
      gbox.innerHTML = `<p class="q">${L('{n}-раунд.', { n: ri + 1 })} ${r.q}</p><div class="opts">${cs.map((c, i) => `<button class="opt" data-i="${i}">${L('{c} машина', { c: c.nm })}</button>`).join('')}</div><div class="fb"></div>`;
      const opts = gbox.querySelectorAll('.opt');
      opts.forEach((b) => (b.onclick = () => {
        if (busy) return;
        busy = true;
        const best = cs.reduce((m, c, i) => (c.v > cs[m].v ? i : m), 0);
        const ok = +b.dataset.i === best;
        if (!ok) mist++;
        opts.forEach((o) => (o.disabled = true));
        b.classList.add(ok ? 'good' : 'bad');
        opts[best].classList.add('good');
        race(cs, () => fb(ok, `${cs.map((c) => `${c.nm}: ${c.s}/${c.t} = <b>${fmt(c.v)} ${L('м/с')}</b>`).join(' · ')}. ${ok ? L('Туура! Эң ылдамы — {c}.', { c: cs[best].nm }) : L('Эң ылдамы — {c}. Жолду убакытка бөлүп салыштыр.', { c: cs[best].nm })}`));
      }));
    }

    if (r.k === 'calc') {
      const cs = toCars(r);
      drawTrack(cs, [0], [`${cs[0].s} ${L('м')} · ${cs[0].t} ${L('с')}`]);
      gbox.innerHTML = `<p class="q">${L('{n}-раунд.', { n: ri + 1 })} ${r.q}</p><form class="inrow"><input class="num" type="text" inputmode="decimal" autocomplete="off" aria-label="${L('Ылдамдык')}" placeholder="?"><span>${L('м/с')}</span><button class="btn y">${L('Текшерүү')}</button></form><div class="fb"></div>`;
      let tries = 0;
      $('form').onsubmit = (e) => {
        e.preventDefault();
        if (busy) return;
        const v = parseFloat($('input').value.trim().replace(',', '.'));
        if (isNaN(v)) return feedback($('.fb'), false, L('Санды жаз, мисалы: 2,5'));
        if (Math.abs(v - r.ans) < 0.01) {
          busy = true;
          race(cs, () => fb(true, L('Туура! v = 180 м : 12 с = <b>15 м/с</b>. Бул болжол менен 54 км/саат.')));
        } else {
          tries++;
          mist++;
          fb(false, tries < 2 ? L('Азырынча туура эмес. Кеңеш: v = s / t. Жолду (м) убакытка (с) бөл.') : L('180-ди 12ге бөлүп көр: 12 × 15 = 180.'), true);
        }
      };
    }

    if (r.k === 'tune') {
      gbox.innerHTML = `<p class="q">${L('{n}-раунд.', { n: ri + 1 })} ${r.q}</p>${slider({ id: tvId, label: L('Ылдамдык'), min: 5, max: 25, step: 0.5, value: 10 })}<div class="row" style="margin-top:8px"><button class="btn y" data-ref="go">▶ ${L('Жарышты баштоо')}</button></div><div class="fb"></div>`;
      const tv = $('#' + tvId);
      const show = () => { $(`#${tvId}-out`).textContent = `${fmt(+tv.value)} ${L('м/с')}`; };
      tv.oninput = show;
      show();
      drawTrack([{ col: COL[0] }], [0], [L('Сенин машинаң · 120 м')], `🔔 ${L('8,0 с')}`);
      $('[data-ref="go"]').onclick = () => {
        if (busy) return;
        busy = true;
        const v = +tv.value;
        const tt = r.s / v;
        const ok = Math.abs(v - r.ans) < 0.01;
        tv.disabled = true;
        race([{ v, s: r.s, t: tt, col: COL[0] }], () => {
          if (ok) fb(true, L('Так 8 секундда жетти! v = 120 м : 8 с = <b>15 м/с</b>.'));
          else {
            mist++;
            busy = false;
            tv.disabled = false;
            fb(false, `${L('Машина {t} секундда жетти, коңгуроо 8 секундда.', { t: fmt(tt) })} ${tt > 8 ? L('Өтө жай — ылдамдыкты көбөйт.') : L('Өтө ылдам — ылдамдыкты азайт.')} ${L('Кайра аракет кыл!')}`, true);
          }
        }, 8, L('Сенин машинаң · 120 м'));
      };
    }
  }

  function finish() {
    drawTrack(toCars({ cars: [[1, 1], [1, 1], [1, 1]] }), [1, 1, 1], ['', '', '']);
    finishGame(gbox, {
      slug,
      mistakes: mist,
      title: L('Жарыш бүттү!'),
      perfectMsg: L('Мыкты! Сен ылдамдыкты так эсептейсиң.'),
      onAgain: () => { ri = 0; mist = 0; round(); },
    });
  }

  round();
}
