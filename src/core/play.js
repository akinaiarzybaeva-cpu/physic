/* Сабактын өз оюнунун жалпы кабыгы: упай, каталар, кадамдар, түшүндүрмө, жылдыздар жана XP.
   Ар бир оюндун механикасы lessons/<тил>/play/<сабак>.js ичинде:
   game = {
     title, rule,
     rounds: [...] же () => [...],        // кадамдар; функция болсо, ар бир оюнда кайра түзүлөт
     play(ctx, round, i) {},              // бир кадамды ctx.stage ичине чийет
   }
   ctx = {
     stage, mem,                          // mem — бир оюндун бардык кадамдарына жалпы объект
     say(html),                           // аралык ийгилик: жашыл билдирүү, кадам бүтпөйт
     miss(html),                          // ката: түшүндүрмө, окуучу кайра аракет кылат
     win(html),                           // кадам туура бүттү
     fail(html),                          // ката, бирок кадам бүтөт (туура/жалган суроолору үчүн)
   } */
import { t } from './i18n.js';
import * as progress from './progress.js';
import { feedback, starsText } from './ui.js';
import { starsFromMistakes } from './topic.js';

const FIRST_TRY = 10;
const LATER_TRY = 5;

/** SVG же HTML элементтерин басуу: чычкан, манжа, Enter жана боштук. */
export function onPick(root, selector, fn) {
  root.querySelectorAll(selector).forEach((el) => {
    el.onclick = () => fn(el);
    if (el instanceof SVGElement) {
      el.onkeydown = (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        fn(el);
      };
    }
  });
}

/** Кыска анимация классы: кайра чакырылса, башынан ойнойт. */
export function animate(el, cls) {
  el.classList.remove('shake', 'pop');
  void el.getBoundingClientRect();
  el.classList.add(cls);
}

export function mountLessonGame(sec, n, game, links) {
  sec.innerHTML = `<h2>${t('Оюн')}: ${game.title}</h2><p>${game.rule}</p><p class="sub" data-ref="best"></p><div class="gbox"></div>${links}`;
  const box = sec.querySelector('.gbox');
  const best = () => {
    const b = progress.getLessonGame(n);
    sec.querySelector('[data-ref="best"]').innerHTML = b ? `${t('Эң жакшы жыйынтыгың')}: <span class="done">${starsText(b)}</span>`
      : t('Катасыз өтсөң — 3 жылдыз. Ар бир жаңы жылдыз — +{n} XP.', { n: progress.XP_PER_STAR });
  };

  function run() {
    const rounds = typeof game.rounds === 'function' ? game.rounds() : game.rounds;
    let i = 0;
    let points = 0;
    let mistakes = 0;
    let clean = true;
    box.innerHTML = `<div class="gtop"><div class="dots" role="img">${rounds.map(() => '<i></i>').join('')}</div><span aria-live="polite">${t('Упай')}: <b data-ref="pts">0</b> · ${t('Ката')}: <b data-ref="bad">0</b></span></div><div class="gstage"></div><div class="fb" role="status"></div>`;
    const ref = (k) => box.querySelector(`[data-ref="${k}"]`);
    const stage = box.querySelector('.gstage');
    const fb = box.querySelector('.fb');
    const bar = () => {
      box.querySelector('.dots').setAttribute('aria-label', `${i + 1} / ${rounds.length}`);
      box.querySelectorAll('.dots i').forEach((d, k) => { d.className = k < i ? 'd' : k === i ? 'c' : ''; });
      ref('pts').textContent = points;
      ref('bad').textContent = mistakes;
    };
    const next = () => { i++; if (i < rounds.length) show(true); else finish(points, mistakes); };
    /** Кадам бүткөндө анын баскычтары өчөт: бир кадам эки жолу эсептелбейт. */
    const close = (ok, html) => {
      stage.querySelectorAll('button, input, select').forEach((x) => { x.disabled = true; });
      stage.querySelectorAll('[tabindex]').forEach((x) => { x.onclick = x.onkeydown = null; x.setAttribute('tabindex', '-1'); });
      bar();
      animate(stage, ok ? 'pop' : 'shake');
      feedback(fb, ok, html, { label: `${i < rounds.length - 1 ? t('Кийинки кадам') : t('Жыйынтык')} →`, onClick: next });
      fb.querySelector('button').focus({ preventScroll: true });
    };
    const ctx = {
      stage, mem: {},
      say(html) { feedback(fb, true, html); },
      miss(html) {
        mistakes++;
        clean = false;
        bar();
        animate(stage, 'shake');
        feedback(fb, false, `<b>${t('Дагы ойлон.')}</b> ${html}`);
      },
      win(html) {
        points += clean ? FIRST_TRY : LATER_TRY;
        close(true, `<b>${t('Туура!')} +${clean ? FIRST_TRY : LATER_TRY}</b> ${html}`);
      },
      fail(html) {
        mistakes++;
        close(false, `<b>${t('Туура эмес.')}</b> ${html}`);
      },
    };
    function show(focus) {
      clean = true;
      fb.className = 'fb';
      fb.innerHTML = '';
      stage.classList.remove('shake', 'pop');
      stage.innerHTML = '';
      bar();
      game.play(ctx, rounds[i], i);
      if (focus) stage.querySelector('button, [tabindex="0"], input')?.focus({ preventScroll: true });
    }
    show(true);
  }

  function finish(points, mistakes) {
    const stars = starsFromMistakes(mistakes);
    const gain = progress.saveLessonGame(n, stars);
    best();
    box.innerHTML = `<div class="win pop"><div class="stars" role="img" aria-label="${stars} / 3">${starsText(stars)}</div><h3>${t('Упай')}: ${points}</h3><p class="sub" style="margin:6px auto">${t('Ката')}: ${mistakes}. ${stars === 3 ? t('Мыкты! Бир да ката жок.') : t('Жакшы! Кайра ойноп, 3 жылдыз алууга аракет кыл.')}${gain ? ` <b>+${gain} XP</b>` : ''}</p><button class="btn y">↻ ${t('Кайра ойноо')}</button></div>`;
    box.querySelector('button').onclick = run;
    box.querySelector('button').focus({ preventScroll: true });
  }

  best();
  box.innerHTML = `<button class="btn y">▶ ${t('Оюнду баштоо')}</button>`;
  box.querySelector('button').onclick = run;
}
