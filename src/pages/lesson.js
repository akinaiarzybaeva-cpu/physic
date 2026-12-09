/* Сабактын бети: #lesson/<n>. Мазмуну src/lessons/<тил>/<бөлүм>.js файлынан керек болгондо жүктөлөт.
   Тапшырмалар менен тест — core/practice.js. Бир сабактын мазмуну:
   { goals: [], intro: { text, art },                          // intro — милдеттүү эмес
     theory: [], art: '<svg>', concepts: [[терм, түшүндүрмө]],
     formulas: [{ f, rows: [[белги, бирдик]], tip }],      // милдеттүү эмес
     examples: [{ q, s: [кадамдар], a }], life: [], think: { q, h, a }, summary: [] }
   Сабактын өз оюну жана ичиндеги тажрыйбасы (болсо) — src/lessons/<тил>/play/<сабак>.js: export { game, lab }. */
import { LESSONS, lessonByN, sectionOf } from '../data/lessons.js';
import { topicBySlug } from '../data/topics.js';
import * as progress from '../core/progress.js';
import { kyOnly, lang, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { LABS, SIMS } from '../data/labs.js';
import { mountLessonGame } from '../core/play.js';
import { mountLab } from '../core/model.js';
import { loadPractice, mountTasks, mountTest } from '../core/practice.js';
import { PUBLIC_LESSONS } from '../core/access.js';

const contents = import.meta.glob('../lessons/ky/*.js');
// 1-сабак баарына ачык, ошондуктан анын мазмуну бөлүмдүн жабык файлынан бөлүнгөн (core/access.js)
const openContent = () => import('../lessons/ky/open/lesson.js');
const plays = import.meta.glob('../lessons/ky/play/[0-9]*.js');
const playOf = (n) => plays[`../lessons/ky/play/${String(n).padStart(2, '0')}.js`];

const list = (items) => `<ul class="llist">${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;

const formulaCard = ({ f, rows, tip }) => `<div><div class="formula sk"><div class="f">${f}</div><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>${tip ? `<p class="sub ltip">${tip}</p>` : ''}</div>`;

/** Сабакка тиешелүү лабораториялар менен симуляторлор. */
const experiments = (l) => [...LABS.map((x) => ['lab', x]), ...SIMS.map((x) => ['sim', x])].filter(([, x]) => x.lessons.includes(l.n));
const labCards = (list) => `<div class="topics" style="margin-bottom:0">${list.map(([k, x]) => `<a class="tc ready" href="#${k}/${x.id}"><span class="n">${icon(x.icon, 28)} ${k === 'lab' ? t('Лаборатория') : t('Симулятор')}</span><h3>${x.title}</h3><p>${x.short}</p></a>`).join('')}</div>`;

/** Сабактын өз оюнунун астында: темасынын оюну (болсо) жана бөлүмдүн суроолору менен эки жалпы оюн. */
const moreGames = (l) => `${l.topic ? `<div class="ex" style="margin-top:22px"><p>${t('«{x}» темасында оюн, виртуалдык тажрыйба жана 5 суроолук текшерүү бар.', { x: topicBySlug(l.topic).title })}</p><a class="btn" href="#topic/${l.topic}">▶ ${t('Теманы ачуу')}</a></div>` : ''}<p class="sub" style="margin:22px 0 0">${t('Дагы ойногуң келсе')}: <a href="#game/race/${sectionOf(l.n).id}">${t('Убакыт менен жарыш')}</a>, <a href="#game/choice/${sectionOf(l.n).id}">${t('Туура жоопту танда')}</a></p>`;

/** Өз оюну жок сабактар: темасынын оюну (болсо) жана бөлүмдүн суроолору менен эки оюн. */
function games(l) {
  const topic = l.topic && topicBySlug(l.topic);
  const s = sectionOf(l.n);
  return `<h2>${t('Оюн')}</h2>${topic ? `<p>${t('«{x}» темасында оюн, виртуалдык тажрыйба жана 5 суроолук текшерүү бар.', { x: topic.title })}</p>` : `<p>${t('«{x}» бөлүмүнүн суроолору менен ойно.', { x: t(s.title) })}</p>`}
<div class="row" style="margin-top:14px">${topic ? `<a class="btn y" href="#topic/${topic.slug}">▶ ${t('Теманы ачуу')}</a>` : ''}<a class="btn${topic ? '' : ' y'}" href="#game/race/${s.id}">▶ ${t('Убакыт менен жарыш')}</a><a class="hl" href="#game/choice/${s.id}">${t('Туура жоопту танда')} →</a></div>`;
}

/** Сабактын бөлүктөрү: [id, аталышы, HTML]. */
function parts(l, c, play) {
  const exps = experiments(l);
  return [
    ['goal', t('Максат'), `<h2>${t('Сабактын максаты')}</h2>${list(c.goals)}`],
    c.intro && ['intro', t('Киришүү'), `<h2>${t('Кызыктуу киришүү')}</h2><div class="two"><div>${c.intro.text.map((p) => `<p>${p}</p>`).join('')}</div><div class="lart">${c.intro.art}</div></div>`],
    ['teo', t('Теория'), `<h2>${t('Теория')}</h2><div class="two"><div>${c.theory.map((p) => `<p>${p}</p>`).join('')}</div><div class="lart">${c.art}</div></div>`],
    ['defs', t('Түшүнүктөр'), `<h2>${t('Негизги түшүнүктөр')}</h2><dl class="defs">${c.concepts.map(([dt, dd]) => `<dt>${dt}</dt><dd>${dd}</dd>`).join('')}</dl>`],
    c.formulas && ['form', t('Формулалар'), `<h2>${t('Формулалар')}</h2><div class="lforms">${c.formulas.map(formulaCard).join('')}</div>`],
    ['ex', t('Мисалдар'), `<h2>${t('Мисалдарды чогуу чыгарабыз')}</h2><p class="sub">${t('Адегенде өзүң ойлон. Кыйналсаң, кадамдарды бирден ач.')}</p>${c.examples.map((e, i) => `<div class="lex" data-ex="${i}"><p class="q">${i + 1}. ${e.q}</p><ol aria-live="polite"></ol><button class="btn y"></button></div>`).join('')}`],
    ['life', t('Турмуштан'), `<h2>${t('Күндөлүк жашоодон')}</h2>${list(c.life)}`],
    ['think', t('Ойлон'), `<h2>${t('Ойлонуп көр')}</h2><p class="q">${c.think.q}</p><details class="lthink"><summary>${t('Багыт берүүчү суроо')}</summary><p>${c.think.h}</p></details><details class="lthink"><summary>${t('Жообумду текшерем')}</summary><p>${c.think.a}</p></details>`],
    (play || exps.length) && ['lab', t('Тажрыйба'), play ? '' : `<h2>${t('Виртуалдык тажрыйба')}</h2>${labCards(exps)}`],
    ['tasks', t('Тапшырмалар'), ''],
    ['game', t('Оюн'), play ? '' : games(l)],
    ['test', t('Тест'), ''],
    ['sum', t('Жыйынтык'), `<h2>${t('Сабактын жыйынтыгы')}</h2>${list(c.summary)}`],
  ].filter(Boolean);
}

/** Мисалдын кадамдары бирден ачылат, жооп эң акырында чыгат. */
function wireExample(box, { s, a }) {
  const ol = box.querySelector('ol');
  const btn = box.querySelector('button');
  let i = 0;
  const label = () => { btn.textContent = i === 0 ? t('Биринчи кадам') : i < s.length ? t('Кийинки кадам') : t('Жоопту көрүү'); };
  btn.onclick = () => {
    if (i < s.length) {
      ol.insertAdjacentHTML('beforeend', `<li>${s[i++]}</li>`);
      label();
    } else {
      btn.remove();
      ol.insertAdjacentHTML('afterend', `<div class="fb show g" role="status"><b>${t('Жооп')}:</b> ${a}</div>`);
    }
  };
  label();
}

/** Сабактын бетин root элементине чийет. */
export function mountLesson(root, n) {
  const l = lessonByN(n);
  const prev = lessonByN(n - 1);
  const next = lessonByN(n + 1);
  root.innerHTML = `
<div class="crumbs"><a href="#home" data-go="temalar">${t('Сабактар')}</a> / ${t(sectionOf(n).title)}</div>
<span class="note" style="margin-top:14px">${t('{n}-сабак', { n })} · ${t('{n} ичинен', { n: LESSONS.length })}</span>
<h1 class="ltitle">${t(l.title)}</h1>
${lang === 'ky' ? `<p class="sub">${l.short}</p>` : kyOnly()}
${l.note && lang === 'ky' ? `<div class="ex"><b>Сабакта каралат:</b> ${l.note}.</div>` : ''}
<div data-ref="content" style="margin-top:24px"><p class="sub">${t('Сабак жүктөлүүдө…')}</p></div>
<section class="sec" data-ref="mark" aria-live="polite"></section>
<div class="lnav">${prev ? `<a class="hl" href="#lesson/${prev.n}">← ${t('{n}-сабак', { n: prev.n })}</a>` : '<span></span>'}${next ? `<a class="btn" href="#lesson/${next.n}">${t('Кийинки сабак')}: ${next.n} →</a>` : `<a class="btn" href="#home">${t('Башкы бет')} →</a>`}</div>`;

  const content = root.querySelector('[data-ref="content"]');
  async function load() {
    try {
      const [mod, practice, play] = await Promise.all([PUBLIC_LESSONS.includes(n) ? openContent() : contents[`../lessons/ky/${sectionOf(n).id}.js`](), loadPractice(n), playOf(n)?.()]);
      const c = mod.default[n];
      const ps = parts(l, c, play);
      const id = (p) => `lesson-${n}-${p}`;
      content.innerHTML = `<div class="steps">${ps.map(([p, name]) => `<a href="#lesson/${n}" data-go="${id(p)}">${name}</a>`).join('')}</div>`
        + ps.map(([p, , html]) => `<section class="sec" id="${id(p)}">${html}</section>`).join('');
      content.querySelectorAll('[data-ex]').forEach((b) => wireExample(b, c.examples[b.dataset.ex]));
      if (play) {
        const exps = experiments(l);
        mountLab(content.querySelector('#' + id('lab')), n, play.lab, exps.length ? `<h3 style="margin-top:26px">${t('Дагы бир лаборатория')}</h3>${labCards(exps)}` : '');
        mountLessonGame(content.querySelector('#' + id('game')), n, play.game, moreGames(l));
      }
      mountTasks(content.querySelector('#' + id('tasks')), practice.tasks);
      mountTest(content.querySelector('#' + id('test')), n, practice.questions);
    } catch (e) {
      console.error(e);
      content.innerHTML = `<section class="sec"><p>${t('Сабак жүктөлгөн жок. Интернетти текшерип, баракчаны жаңырт.')}</p><button class="btn y">${t('Баракчаны жаңыртуу')}</button></section>`;
      content.querySelector('button').onclick = () => location.reload();
    }
  }
  load();

  const box = root.querySelector('[data-ref="mark"]');
  function paint() {
    const done = progress.isLessonDone(l);
    // Оюну өтүлгөн сабактын белгиси жылдыздардан келет, аны кол менен алып салууга болбойт.
    const byGame = progress.isLessonPassedByGame(l);
    const text = byGame ? `${t('Теманын оюнунан өттүң')}: ${'★'.repeat(progress.getStars(l.topic))}`
      : done ? t('Сабак өтүлдү деп белгиленди.') : t('Сабакты өтүп бүттүңбү? Белгилеп кой — прогрессиң сакталат.');
    box.innerHTML = `<div class="lmark"><p>${done ? '<span class="done">✓ ' + t('Өтүлдү') + '</span> ' : ''}${text}</p>${byGame ? '' : `<button class="btn${done ? '' : ' y'}">${done ? t('Белгини алып салуу') : `✓ ${t('Сабакты өттүм')}`}</button>`}</div>`;
    const b = box.querySelector('button');
    if (b) b.onclick = () => { progress.markLesson(n, !done); box.querySelector('button').focus(); };
  }
  progress.onChange(paint);
  paint();
}
