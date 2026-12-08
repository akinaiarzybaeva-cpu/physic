/* ШАБЛОН: 2. Оюн.
   Эрежелер (бардык темаларда бирдей):
   - Оюн бир нече раунддан турат; теманы түшүнбөй туруп утуу мүмкүн болбосун.
   - Ар бир туура раунд: +XP_PER_CORRECT (10) XP.
   - Ар бир ката `mist` эсебин көбөйтөт. Акырында finishGame() жылдыз берет:
     0 ката → ★★★, 1–2 ката → ★★☆, көп ката → ★☆☆ (жана жылдыз × 10 XP).
   - Сахна (.track ичиндеги SVG) — кол менен чийилген стилде: сызыгы #1d2b4f, 2–3px.
   - Анимация prefers-reduced-motion'ду сыйласын (төмөнкү `reduce` караңыз).
   - Бул мисалда раунддар — жөнөкөй тандоо суроолору. Өз темаңа ылайык алмаштыр:
     сүйрөп таштоо, слайдер менен тууралоо, санды эсептөө ж.б. */
import * as progress from '../../core/progress.js';
import { feedback } from '../../core/ui.js';
import { finishGame, XP_PER_CORRECT } from '../../core/topic.js';

// TODO: раунддар. Ар бир раунд: суроо, варианттар, туура жооп, түшүндүрмө.
const ROUNDS = [
  { q: 'TODO: 1-раунддун суроосу?', options: ['A', 'B', 'C'], answer: 0, explain: 'TODO: эмне үчүн A туура.' },
  { q: 'TODO: 2-раунддун суроосу?', options: ['A', 'B', 'C'], answer: 1, explain: 'TODO: эмне үчүн B туура.' },
  { q: 'TODO: 3-раунддун суроосу?', options: ['A', 'B', 'C'], answer: 2, explain: 'TODO: эмне үчүн C туура.' },
];

export function mountGame(sec, { slug }) {
  sec.innerHTML = `<div class="gtop"><h2 style="margin:0">2. Оюн: TODO аты</h2><div class="dots"></div></div>
<div class="track"><svg viewBox="0 0 900 300"></svg></div>
<div class="gbox"></div>`;
  const stage = sec.querySelector('.track svg');
  const gbox = sec.querySelector('.gbox');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches; // анимацияны өчүрүү үчүн

  let ri = 0;   // учурдагы раунд
  let mist = 0; // каталар

  /** TODO: сахнаны чий (буюмдар, идиш, машина…). */
  function drawStage() {
    stage.innerHTML = `<text x="450" y="160" text-anchor="middle" font-family="Caveat" font-size="40" fill="currentColor">TODO: сахна (${ri + 1}-раунд)</text>`;
  }

  function dots() {
    sec.querySelector('.dots').innerHTML = ROUNDS.map((_, i) => `<i class="${i < ri ? 'd' : i === ri ? 'c' : ''}"></i>`).join('');
  }

  function round() {
    dots();
    if (ri >= ROUNDS.length) {
      return finishGame(gbox, {
        slug,
        mistakes: mist,
        title: 'TODO: Оюн бүттү!',
        perfectMsg: 'TODO: Мыкты! …',
        onAgain: () => { ri = 0; mist = 0; round(); },
      });
    }
    const r = ROUNDS[ri];
    drawStage();
    gbox.innerHTML = `<p class="q">${ri + 1}-раунд. ${r.q}</p><div class="opts">${r.options.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div><div class="fb"></div>`;
    const opts = gbox.querySelectorAll('.opt');
    opts.forEach((b) => (b.onclick = () => {
      const ok = +b.dataset.i === r.answer;
      if (ok) progress.addXP(XP_PER_CORRECT);
      else mist++;
      opts.forEach((o) => (o.disabled = true));
      b.classList.add(ok ? 'good' : 'bad');
      opts[r.answer].classList.add('good');
      feedback(gbox.querySelector('.fb'), ok, `<b>${ok ? 'Туура!' : 'Туура эмес.'}</b> ${r.explain}`, {
        label: ri < ROUNDS.length - 1 ? 'Кийинки раунд →' : 'Жыйынтык →',
        onClick: () => { ri++; round(); },
      });
    }));
  }

  round();
}
