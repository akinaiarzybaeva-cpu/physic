/* Жеке прогресс: деңгээл, күндүк тапшырмалар, медалдар, бөлүмдөр, рейтинг жана тарых. */
import { lang, t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import { esc, starsText } from '../core/ui.js';
import * as progress from '../core/progress.js';
import { db, getUser, onUser, restore } from '../core/account.js';
import { DAILY_XP, MEDALS, dailyGoals } from '../core/goals.js';
import { SECTIONS, lessonsIn } from '../data/lessons.js';
import { GAMES } from '../data/games.js';

const LOG = {
  lesson: (x) => [`${t('{n}-сабак', { n: x.n })}: ${t('өтүлдү')}`, '✓'],
  test: (x) => [`${t('{n}-сабак', { n: x.n })}: ${t('тест')} ${esc(x.v)}`, '📝'],
  game: (x) => (/^lesson-\d+$/.test(x.n) ? [`${t('{n}-сабак', { n: x.n.slice(7) })}: ${t('оюн')} ${starsText(Math.min(3, Math.max(0, x.v | 0)))}`, '🎮'] : [`${GAMES.find((g) => g.id === x.n)?.title ?? ''}: ${esc(x.v)}`, '🎮']),
  medal: (x) => [`${t('Медаль')}: ${MEDALS.find((m) => m.id === x.n)?.title ?? ''}`, '🏅'],
  level: (x) => [`${t('Жаңы деңгээл')}: ${esc(x.n)}`, '⭐'],
};
/** Күн жана убакыт: 07.12.2026 14:05 (бардык браузерде бирдей). */
export function when(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return lang === 'en' ? d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
const bar = (v, max, label) => `<progress class="tbar" max="${max}" value="${v}" aria-label="${label}"></progress>`;

export function mountMe(root) {
  root.innerHTML = `<h1 class="ltitle">${t('Менин прогрессим')}</h1><div data-ref="top"></div>
<section class="sec"><h2>${t('Күндүк тапшырмалар')}</h2><p class="sub">${t('Ар бири +{n} XP. Эртең жаңылары чыгат.', { n: DAILY_XP })}</p><div data-ref="daily"></div></section>
<section class="sec"><h2>${t('Медалдар')}</h2><div class="medals" data-ref="medals"></div></section>
<section class="sec"><h2>${t('Бөлүмдөр боюнча')}</h2><div data-ref="secs"></div></section>
<section class="sec"><h2>${t('Рейтинг')}</h2><div data-ref="rank"></div></section>
<section class="sec"><h2>${t('Жетишкендиктердин тарыхы')}</h2><div data-ref="log"></div></section>
<p style="margin-bottom:40px"><button class="chip" data-ref="reset">${t('Прогрессти тазалоо')}</button></p>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);

  function paint() {
    const l = progress.getLevel();
    const c = progress.counts();
    ref('top').innerHTML = `<section class="sec"><div class="gtop"><h2 style="margin:0">${t('{n}-деңгээл', { n: l.level })}</h2><span>${t('Кийинкиге чейин')} ${l.toNext} XP</span></div>${bar(l.into, progress.XP_PER_LEVEL, t('Деңгээлдин прогресси'))}
<div class="stats"><div><b>${progress.getXP()}</b><span>XP</span></div><div><b>${progress.getStreak()}</b><span>${t('күн катары менен')}</span></div><div><b>${c.tasks}</b><span>${t('тапшырма')}</span></div><div><b>${c.tests}</b><span>${t('тест')}</span></div><div><b>${c.games} / ${GAMES.length}</b><span>${t('оюн')}</span></div></div></section>`;
    ref('daily').innerHTML = dailyGoals().map((g) => `<div class="goal"><span>${g.done ? '<span class="done">✓</span> ' : ''}<a href="${g.href}">${g.title}</a></span><b>${g.done ? g.need : g.have} / ${g.need}</b></div>`).join('');
    ref('medals').innerHTML = MEDALS.map((m) => `<div class="medal${progress.hasMedal(m.id) ? ' got' : ''}">${icon(m.icon, 30)}<b>${m.title}</b><span>${m.text}</span>${progress.hasMedal(m.id) ? `<span class="done">✓ ${t('алынды')}</span>` : ''}</div>`).join('');
    ref('secs').innerHTML = SECTIONS.map((s) => {
      const all = lessonsIn(s);
      const done = all.filter(progress.isLessonDone).length;
      return `<div class="goal"><span>${t(s.title)}</span><b>${done} / ${all.length}</b></div>${bar(done, all.length, t(s.title))}`;
    }).join('');
    const log = progress.getLog().filter((x) => LOG[x.k]).slice(0, 30);
    ref('log').innerHTML = log.length ? `<ul class="log">${log.map((x) => { const [text, e] = LOG[x.k](x); return `<li><span aria-hidden="true">${e}</span> ${text} <time>${when(x.at)}</time></li>`; }).join('')}</ul>` : `<p class="sub">${t('Азырынча бош. Биринчи сабакты өт!')}</p>`;
  }

  async function rank() {
    const box = ref('rank');
    await restore();
    const u = getUser();
    if (!u) {
      box.innerHTML = `<p class="sub">${t('Рейтинг аккаунт менен иштейт: катталып, администратор уруксат бергенден кийин башка окуучулар менен салыштыра аласың.')}</p><a class="btn y" href="#login">${t('Кирүү')}</a> <a class="btn" href="#register">${t('Катталуу')}</a>`;
      return;
    }
    try {
      const { data, error } = await db().rpc('leaderboard');
      if (error) throw AppError.from(error);
      const rows = data?.rows ?? [];
      box.innerHTML = rows.length
        ? `${data.me ? `<p>${t('Бардык окуучулардын ичинде орду')}: <b>${data.me} / ${data.total}</b></p>` : `<p class="sub">${t('Рейтингде уруксат алган окуучулар гана көрүнөт.')}</p>`}<ol class="rank">${rows.map((x) => `<li${x.me ? ' class="me-row"' : ''}><span>${esc(x.name)}</span><b>${x.xp} XP</b></li>`).join('')}</ol>`
        : `<p class="sub">${t('Рейтинг азырынча бош.')}</p>`;
    } catch (e) { box.innerHTML = `<p class="sub">${AppError.from(e).message}</p>`; }
  }

  ref('reset').onclick = () => {
    if (getUser()) return alert(t('Аккаунт менен киргенде прогресс серверде сакталат жана бул жерден тазаланбайт.'));
    if (confirm(t('XP, жылдыздар жана белгилер толугу менен өчөт. Тазалайынбы?'))) { progress.reset(); location.reload(); }
  };
  paint();
  rank();
  progress.onChange(paint);
  onUser(rank);
  return rank; // бет кайра ачылганда рейтинг жаңырат
}
