/* Бардык темалар үчүн ортоктош бөлүктөр: тема бетинин каркасы, оюндун жыйынтыгы,
   стандарттуу тест. Ар бир тема ушуларды колдонот — ошондо баары бирдей көрүнөт жана иштейт.

   ID эрежеси: беттеги id'лер теманын slug'ы менен башталат (kyimyl-game, kyimyl-lv),
   анткени бир нече теманын бети DOM'до бир убакта (жашырылып) турушу мүмкүн. */
import * as progress from './progress.js';
import { choiceQuiz, starsText } from './ui.js';
import { TOPICS, topicBySlug } from '../data/topics.js';
import { lessonByTopic } from '../data/lessons.js';
import { t } from './i18n.js';

/** Программа боюнча кийинки даяр тема (жок болсо — null). */
export function nextReadyTopic(slug) {
  const cur = topicBySlug(slug);
  return TOPICS.find((x) => x.status === 'ready' && cur && x.n > cur.n) || null;
}

/** Тесттеги жана оюндагы ар бир туура жооп үчүн XP. */
export const XP_PER_CORRECT = 10;

/** Оюндагы каталарга жараша жылдыздар: 0 ката → 3, 1–2 ката → 2, андан көп → 1. */
export const starsFromMistakes = (m) => (m === 0 ? 3 : m <= 2 ? 2 : 1);

/** Бөлүмдүн id'си: secId('kyimyl', 'lab') → 'kyimyl-lab'. */
export const secId = (slug, part) => `${slug}-${part}`;

/**
 * Тема бетинин каркасы: аталыш, 4 кадамдын шилтемелери, толук «Түшүнүк» бөлүмү
 * жана оюн/тажрыйба/текшерүү үчүн бош бөлүмдөр.
 *
 * cfg = {
 *   slug, n,                     // data/topics.js'теги slug жана тема номери
 *   title,                       // HTML, мис. 'Механикалык <u>кыймыл</u>'
 *   gameName,                    // кадамдар тилкесиндеги оюндун аты
 *   concept: {
 *     intro,                     // негизги аныктама (HTML)
 *     defs: [[терм, түшүндүрмө], ...],
 *     example,                   // турмуштан мисал (HTML)
 *     formula,                   // мис. 'v = s / t'
 *     rows: [[сол, оң], ...],    // формула карточкасынын таблицасы
 *     tip,                       // (милдеттүү эмес) карточканын астындагы эскертүү
 *   }
 * }
 */
export function renderTopicShell(root, cfg) {
  const { slug, n, title, gameName, concept: c } = cfg;
  const lesson = lessonByTopic(slug);
  const href = `#topic/${slug}`;
  const id = (p) => secId(slug, p);
  root.innerHTML = `
<div class="crumbs"><a href="#home">${t('Башкы бет')}</a> / ${lesson ? `<a href="#lesson/${lesson.n}">${t('{n}-сабак', { n: lesson.n })}</a>` : t('{n}-тема', { n })}</div>
<h1 style="margin-top:4px">${title}</h1>
<div class="steps"><a href="${href}" data-go="${id('teo')}">1. ${t('Түшүнүк')}</a><a href="${href}" data-go="${id('game')}">2. ${t('Оюн')}: ${gameName}</a><a href="${href}" data-go="${id('lab')}">3. ${t('Тажрыйба')}</a><a href="${href}" data-go="${id('test')}">${t('4. Текшерүү')}</a></div>

<section class="sec" id="${id('teo')}"><div class="two">
<div><h2>1. ${t('Түшүнүк')}</h2>
<p>${c.intro}</p>
<dl class="defs">${c.defs.map(([dt, dd]) => `<dt>${dt}</dt><dd>${dd}</dd>`).join('')}</dl>
<div class="ex"><b>${t('Турмуштан')}:</b> ${c.example}</div>
</div>
<div><div class="formula sk"><div class="note" style="color:#c8102e">${t('Формула карточкасы')}</div>
<div class="f">${c.formula}</div>
<table>${c.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>
${c.tip ? `<p class="sub" style="font-size:15px;margin-top:22px">${c.tip}</p>` : ''}</div>
</div></section>

<section class="sec" id="${id('game')}"></section>
<section class="sec" id="${id('lab')}"></section>
<section class="sec" id="${id('test')}"></section>`;

  return {
    game: root.querySelector('#' + id('game')),
    lab: root.querySelector('#' + id('lab')),
    test: root.querySelector('#' + id('test')),
  };
}

/**
 * Оюндун жыйынтыгы: жылдыздарды сактайт, жылдыз × 10 XP кошот, жыйынтык кутусун чийет.
 * opts = { slug, mistakes, title, perfectMsg, onAgain }
 * Кайтарат: алынган жылдыздар саны.
 */
export function finishGame(box, { slug, mistakes, title, perfectMsg, onAgain }) {
  const stars = starsFromMistakes(mistakes);
  progress.setStars(slug, stars);
  progress.addXP(stars * XP_PER_CORRECT);
  box.innerHTML = `<div class="win"><div class="stars">${starsText(stars)}</div><h3>${title}</h3><p class="sub" style="margin:6px auto">${t('Ката')}: ${mistakes}. ${stars === 3 ? perfectMsg : t('Жакшы! Кайра ойноп, 3 жылдыз алууга аракет кыл.')}</p><div class="row" style="justify-content:center"><button class="btn y" data-ref="again">↻ ${t('Кайра ойноо')}</button><a class="btn" href="#topic/${slug}" data-go="${secId(slug, 'lab')}">${t('Тажрыйбага өтүү')} →</a></div></div>`;
  box.querySelector('[data-ref="again"]').onclick = onAgain;
  return stars;
}

/**
 * Стандарттуу «4. Текшерүү» бөлүмү: 5 тандоо суроосу, ар биринен кийин түшүндүрмө.
 * XP (туура жооп × 10) биринчи жолу тапшырганда гана берилет.
 * questions: [{ q, options: [...], answer: индекс, explain }]
 */
export function mountStandardQuiz(sec, { slug, questions }) {
  if (questions.length !== 5) console.warn(`[${slug}] Тестте 5 суроо болушу керек, азыр: ${questions.length}`);
  sec.innerHTML = `<h2>${t('4. Текшерүү')}</h2><div class="tbox"></div>`;
  const box = sec.querySelector('.tbox');
  const next = nextReadyTopic(slug);
  const nextLink = next
    ? `<a class="btn" href="#topic/${next.slug}">${t('Кийинки тема')}: ${t(next.title)} →</a>`
    : `<a class="btn" href="#home">${t('Башка темалар')} →</a>`;

  choiceQuiz(box, questions, {
    onFinish(ok, total, restart) {
      const first = !progress.quizRewarded(slug);
      if (first) {
        progress.markQuizRewarded(slug);
        progress.addXP(ok * XP_PER_CORRECT);
      }
      const msg = ok === total ? t('Эң сонун! Тема толук өздөштүрүлдү.')
        : ok >= 3 ? t('Жакшы натыйжа. Түшүнүк бөлүмүн дагы бир карап чык.')
        : t('Түшүнүк бөлүмүн кайра окуп, оюнду дагы ойноп көр.');
      box.innerHTML = `<div class="win"><div class="stars">${ok} / ${total}</div><p class="sub" style="margin:6px auto">${msg}${first ? ' +' + ok * XP_PER_CORRECT + ' XP' : ''}</p><div class="row" style="justify-content:center"><button class="btn y" data-ref="retry">↻ ${t('Кайра өтүү')}</button>${nextLink}</div></div>`;
      box.querySelector('[data-ref="retry"]').onclick = restart;
    },
  });
}
