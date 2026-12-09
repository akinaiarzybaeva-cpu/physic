/* Сабактардын каталогу: издөө, бөлүм жана абал боюнча фильтр, карточкалар.
   Фильтрлер ушул бетте гана жашайт; «өтүлдү» белгилери progress.js аркылуу сакталат. */
import { LESSONS, SECTIONS, lessonsIn } from '../data/lessons.js';
import * as progress from './progress.js';
import { lang, t } from './i18n.js';
import { icon } from './icons.js';
import { can } from './access.js';
import { getUser, onUser } from './account.js';

const STATUSES = [['all', t('Баары')], ['todo', t('Өтүлө элек')], ['done', t('Өтүлгөн')]];

/** Издөө үчүн: кичине тамга; ң/ө/ү/ё тамгалары жок клавиатурада жазылса да табылсын. */
const fold = (s) => s.toLowerCase().replace(/ң/g, 'н').replace(/ө/g, 'о').replace(/ү/g, 'у').replace(/ё/g, 'е').trim();
const INDEX = new Map(LESSONS.map((l) => [l.n, fold([l.title, l.note, l.short, lang === 'ky' ? '' : t(l.title)].join(' '))]));

/** Сан жазылса — сабактын номери, болбосо бардык сөздөр кездешкен сабактар. */
export function matches(lesson, query) {
  const q = fold(query);
  if (/^\d+$/.test(q)) return lesson.n === +q;
  return q.split(/\s+/).every((w) => INDEX.get(lesson.n).includes(w));
}

function lessonCard(l) {
  if (!can(getUser(), { lesson: l.n })) {
    return `<a class="tc ls locked" href="#lesson/${l.n}" aria-label="${t('{n}-сабак', { n: l.n })}: ${t('жабык')}"><span class="n">№ ${l.n}</span><h3>${t(l.title)}</h3>${lang === 'ky' ? `<p>${l.short}</p>` : ''}<span class="st"><span>${icon('Lock', 16)} ${t('Жабык')}</span></span></a>`;
  }
  const done = progress.isLessonDone(l);
  const stars = l.topic ? '★'.repeat(progress.getStars(l.topic)) : '';
  const status = done ? `<span class="done">✓ ${t('Өтүлдү')} ${stars}</span>` : `<span>${l.topic ? `${t('Оюн бар')} ${stars}` : t('Өтүлө элек')}</span>`;
  return `<a class="tc ls${l.topic ? ' ready' : ''}${done ? ' fin' : ''}" href="#lesson/${l.n}"><span class="n">№ ${l.n}</span><h3>${t(l.title)}</h3>${lang === 'ky' ? `<p>${l.short}</p>` : ''}<span class="st">${status}${l.topic ? '<span class="play" aria-hidden="true">▶</span>' : ''}</span></a>`;
}

/** Каталогду box элементине чийет. */
export function mountCatalog(box) {
  let section = 'all';
  let status = 'all';
  box.innerHTML = `
<div class="cprog"><progress max="${LESSONS.length}" aria-label="${t('Өтүлгөн сабактар')}"></progress><span data-ref="count"></span><a class="hl" data-ref="next"></a></div>
<div class="cfind"><input type="search" id="lesson-search" aria-label="${t('Сабак издөө')}" placeholder="${t('Сабак издөө: тема же номер')}" autocomplete="off">
<div class="chips" role="group" aria-label="${t('Абалы боюнча фильтр')}">${STATUSES.map(([id, t]) => `<button class="chip" data-status="${id}">${t}</button>`).join('')}</div></div>
<div class="chips csec" role="group" aria-label="${t('Бөлүм боюнча фильтр')}"><button class="chip" data-section="all">${t('Бардык бөлүмдөр')}</button>${SECTIONS.map((s) => `<button class="chip" data-section="${s.id}">${t(s.title)}</button>`).join('')}</div>
<p class="sub cfound" role="status"></p>
<div data-ref="list"></div>`;
  const ref = (name) => box.querySelector(`[data-ref="${name}"]`);
  const search = box.querySelector('input');

  function paint() {
    const done = LESSONS.filter(progress.isLessonDone).length;
    box.querySelector('progress').value = done;
    ref('count').textContent = `${done} / ${LESSONS.length} ${t('сабак өтүлдү')}`;
    const next = LESSONS.find((l) => !progress.isLessonDone(l));
    ref('next').hidden = !next;
    if (next) {
      ref('next').href = `#lesson/${next.n}`;
      ref('next').textContent = `${done ? t('улантуу') : t('баштоо')}: ${t('{n}-сабак', { n: next.n })} →`;
    }

    box.querySelectorAll('[data-status]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.status === status));
    box.querySelectorAll('[data-section]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.section === section));

    const visible = (l) => matches(l, search.value) && (status === 'all' || progress.isLessonDone(l) === (status === 'done'));
    let found = 0;
    ref('list').innerHTML = SECTIONS.filter((s) => section === 'all' || s.id === section).map((s) => {
      const all = lessonsIn(s);
      const shown = all.filter(visible);
      found += shown.length;
      if (!shown.length) return '';
      return `<section><div class="chead"><h2>${t(s.title)}</h2><span>${all.filter(progress.isLessonDone).length} / ${all.length}</span></div><div class="topics">${shown.map(lessonCard).join('')}</div></section>`;
    }).join('') || `<p class="q">${t('Мындай сабак табылган жок.')}</p><button class="btn y" data-ref="clear">${t('Фильтрлерди тазалоо')}</button>`;

    const filtered = search.value.trim() || section !== 'all' || status !== 'all';
    box.querySelector('.cfound').textContent = filtered ? `${t('Табылды')}: ${found}` : '';
  }

  search.oninput = paint;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.status) status = b.dataset.status;
    else if (b.dataset.section) section = b.dataset.section;
    else {
      section = status = 'all';
      search.value = '';
      search.focus();
    }
    paint();
  });
  progress.onChange(paint);
  onUser(paint);
  paint();
}
