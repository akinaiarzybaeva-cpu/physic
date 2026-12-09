/* Колдонуучунун кабинети (#account): профиль, уруксаттын абалы, прогресс, медалдар, оюн жана лаборатория жыйынтыктары,
   мугалимдин тапшырмалары жана материалдары, жөндөөлөр. Уруксат күтүп жаткан окуучу ушул эле бетте абалын көрөт.
   Маалыматтын баары Supabase'тен колдонуучунун өз токени менен окулат: RLS башка бирөөнүкүн бербейт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import { esc } from '../core/ui.js';
import * as progress from '../core/progress.js';
import * as account from '../core/account.js';
import { PUBLIC_LESSONS, stateOf } from '../core/access.js';
import { LESSONS, lessonByN } from '../data/lessons.js';
import { GAMES } from '../data/games.js';
import { LABS, SIMS } from '../data/labs.js';
import { MEDALS } from '../core/goals.js';
import { when } from './me.js';

export const STATUS = () => ({
  pending: [t('Текшерүүдө'), 'wait'], approved: [t('Уруксат берилген'), 'ok'], rejected: [t('Четке кагылган'), 'bad'], suspended: [t('Токтотулган'), 'bad'],
});
export const ROLES = () => ({ student: t('Окуучу'), teacher: t('Мугалим'), admin: t('Администратор') });
export const badge = (status) => { const [name, kind] = STATUS()[status] ?? [status, 'wait']; return `<span class="badge ${kind}">${name}</span>`; };
export const fullName = (p) => esc(`${p.first_name ?? ''} ${p.last_name ?? ''}`.trim() || p.email || '—');
export const avatar = (p, size = 72) => (p.avatar_url
  ? `<img class="ava" src="${esc(p.avatar_url)}" alt="" width="${size}" height="${size}">`
  : `<span class="ava" style="width:${size}px;height:${size}px;font-size:${size * 0.4}px" aria-hidden="true">${esc(((p.first_name || p.email || '?')[0] + (p.last_name?.[0] ?? '')).toUpperCase())}</span>`);
/** Лабораториянын же оюндун id'си → аталышы. */
export const labName = (id) => {
  const m = /^(lab|sim)-(l?)(.+)$/.exec(id);
  if (!m) return esc(id);
  if (m[2]) return `${t('{n}-сабак', { n: m[3] })}: ${t('тажрыйба')}`;
  return esc([...LABS, ...SIMS].find((x) => x.id === m[3])?.title ?? m[3]);
};
export const gameName = (id) => (/^lesson-\d+$/.test(id) ? `${t('{n}-сабак', { n: id.slice(7) })}: ${t('оюн')}` : esc(GAMES.find((g) => g.id === id)?.title ?? id));
const say = (box, ok, text) => { box.className = `fb show ${ok ? 'g' : 'b'}`; box.textContent = text; };

/** Жыйынтыктар: сабактар, тесттер, оюндар, лабораториялар, медалдар. Мугалимдин жана админдин панели да колдонот. */
export async function resultsOf(userId) {
  const sb = account.db();
  const q = (table, cols, order) => sb.from(table).select(cols).eq('user_id', userId).order(order);
  const [p, g, l, a, s] = await Promise.all([q('user_progress', 'topic_id, completed, progress, test_ok, test_total, updated_at', 'topic_id'), q('game_results', 'game, score', 'game'),
    q('laboratory_results', 'lab, tasks_done', 'lab'), q('achievements', 'achievement, earned_at', 'earned_at'), sb.from('user_state').select('xp, updated_at').eq('user_id', userId).maybeSingle()]);
  const bad = [p, g, l, a, s].find((x) => x.error);
  if (bad) throw AppError.from(bad.error);
  return { lessons: p.data, games: g.data, labs: l.data, medals: a.data, xp: s.data?.xp ?? 0, updated: s.data?.updated_at ?? null };
}
export function resultsHtml(r) {
  const done = r.lessons.filter((x) => x.completed);
  const tests = r.lessons.filter((x) => x.test_total);
  const list = (items, empty) => (items.length ? items.join('') : `<p class="sub">${empty}</p>`);
  return `<div class="stats"><div><b>${r.xp}</b><span>XP</span></div><div><b>${done.length} / ${LESSONS.length}</b><span>${t('өтүлгөн сабак')}</span></div><div><b>${tests.length}</b><span>${t('тест')}</span></div><div><b>${r.games.length}</b><span>${t('оюн')}</span></div><div><b>${r.labs.reduce((a, x) => a + x.tasks_done, 0)}</b><span>${t('лабораториялык тапшырма')}</span></div></div>
${r.updated ? `<p class="sub">${t('Акыркы жолу')}: ${when(r.updated)}</p>` : ''}
<div class="cols"><div><h3>${t('Сабактар жана тесттер')}</h3>${list(r.lessons.map((x) => `<div class="goal"><span>${x.completed ? '<span class="done">✓</span> ' : ''}${x.topic_id}. ${t(lessonByN(x.topic_id).title)}</span><b>${x.test_total ? `${x.test_ok} / ${x.test_total}` : `${x.progress}%`}</b></div>`), t('Азырынча жок.'))}</div>
<div><h3>${t('Оюндардын жыйынтыгы')}</h3>${list(r.games.map((x) => `<div class="goal"><span>${gameName(x.game)}</span><b>${/^lesson-/.test(x.game) ? '★'.repeat(Math.min(3, x.score)) : x.score}</b></div>`), t('Азырынча жок.'))}
<h3>${t('Лабораториянын жыйынтыгы')}</h3>${list(r.labs.map((x) => `<div class="goal"><span>${labName(x.lab)}</span><b>${x.tasks_done} ${t('тапшырма')}</b></div>`), t('Азырынча жок.'))}
<h3>${t('Медалдар')}</h3>${list(r.medals.map((x) => `<div class="goal"><span>🏅 ${MEDALS.find((m) => m.id === x.achievement)?.title ?? esc(x.achievement)}</span><b>${when(x.earned_at)}</b></div>`), t('Азырынча жок.'))}</div></div>`;
}

export function mountAccount(root) {
  async function paint() {
    const u = account.getUser();
    if (!u) { location.hash = '#login'; return; }
    const st = stateOf(u);
    const R = ROLES();
    root.innerHTML = `<section class="sec ptop">${avatar(u)}<div class="pinfo"><h1 class="ltitle" style="margin:0">${fullName(u)}</h1><p class="sub" style="margin:4px 0">${esc(u.email)}</p><p style="margin:0"><span class="badge role">${R[u.role]}</span> ${u.role === 'student' ? badge(u.status) : ''}</p></div><button class="chip" data-ref="out">${icon('LogOut', 18)} ${t('Чыгуу')}</button><div class="fb" data-ref="outfb" role="alert"></div></section>
${st === 'teacher' || st === 'admin' ? `<section class="sec"><h2>${t('Панелдер')}</h2><div class="row"><a class="btn y" href="#teacher">${icon('GraduationCap', 20)} ${t('Мугалимдин кабинети')}</a>${st === 'admin' ? `<a class="btn" href="#admin">${icon('ShieldCheck', 20)} ${t('Администратордун панели')}</a>` : ''}</div></section>` : ''}
${u.role === 'student' && st !== 'approved' ? waiting(st) : ''}
<section class="sec"><h2>${t('Менин прогрессим')}</h2><div data-ref="res"><p class="sub">${t('Жүктөлүүдө…')}</p></div><a class="hl" href="#me">${t('Деңгээл, күндүк тапшырмалар жана рейтинг')} →</a></section>
${u.access ? `<section class="sec"><h2>${t('Мугалимдин тапшырмалары')}</h2><div data-ref="tasks"><p class="sub">${t('Жүктөлүүдө…')}</p></div><div data-ref="test"></div></section>
<section class="sec"><h2>${t('Окуу материалдары')}</h2><div data-ref="mats"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section>` : ''}
<section class="sec"><h2>${t('Аккаунттун жөндөөлөрү')}</h2>
<form class="frm" data-ref="prof"><div class="two2"><label class="fld"><span>${t('Аты')}</span><input name="first_name" maxlength="60" required value="${esc(u.first_name)}"></label><label class="fld"><span>${t('Фамилиясы')}</span><input name="last_name" maxlength="60" required value="${esc(u.last_name)}"></label></div><div class="fb" role="alert"></div><button class="btn y">${t('Сактоо')}</button></form>
<form class="frm" data-ref="ava"><label class="fld"><span>${t('Профилдин сүрөтү (PNG, JPG, WEBP, 2 МБ чейин)')}</span><input type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif" required></label><div class="fb" role="alert"></div><button class="btn">${icon('Upload', 18)} ${t('Сүрөттү жүктөө')}</button></form>
<form class="frm" data-ref="pass"><label class="fld"><span>${t('Жаңы пароль (кеминде 8 белги)')}</span><input name="password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></label><div class="fb" role="alert"></div><button class="btn">${t('Паролду алмаштыруу')}</button></form>
<p class="sub">${t('Катталган күнү')}: ${when(u.created_at)}</p></section>`;
    const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
    ref('out').onclick = async () => { try { await account.signOut(); } catch (e) { say(ref('outfb'), false, AppError.from(e).message); } };
    const form = (name, fn) => {
      const f = ref(name);
      f.onsubmit = async (e) => {
        e.preventDefault();
        const fb = f.querySelector('.fb');
        f.querySelector('button').disabled = true;
        try { say(fb, true, await fn(Object.fromEntries(new FormData(f)), f)); } catch (x) { say(fb, false, AppError.from(x).message); }
        f.querySelector('button').disabled = false;
      };
    };
    form('prof', async (d) => {
      if (!d.first_name.trim() || !d.last_name.trim()) throw new AppError('required');
      await account.updateProfile({ first_name: d.first_name.trim(), last_name: d.last_name.trim() });
      root.querySelector('.pinfo h1').innerHTML = fullName(account.getUser());
      return t('Сакталды.');
    });
    form('ava', async (d) => {
      await account.uploadAvatar(d.file);
      root.querySelector('.ptop .ava').outerHTML = avatar(account.getUser());
      return t('Сүрөт жүктөлдү.');
    });
    form('pass', async (d, f) => {
      if (d.password.length < 8) throw new AppError('short_password');
      await account.setNewPassword(d.password);
      f.reset();
      return t('Пароль сакталды.');
    });
    try { await account.flush(); ref('res').innerHTML = resultsHtml(await resultsOf(u.id)); } catch (e) { ref('res').innerHTML = `<p class="sub">${AppError.from(e).message}</p>`; }
    if (u.access) { tasks(ref('tasks'), ref('test')); materials(ref('mats')); }
  }

  function waiting(st) {
    const text = {
      pending: t('Регистрация ийгиликтүү! Администратор сиздин аккаунтуңузду текшерип, уруксат бергенден кийин калган сабактар ачылат.'),
      rejected: t('Администратор катталууну четке какты. Ката кетти деп ойлосоң, мугалимиңе же мектептин администраторуна кайрыл.'),
      suspended: t('Аккаунтуң убактылуу токтотулган. Себебин мугалимиңден же администратордон сура.'),
    }[st];
    return `<section class="sec wait"><h2>${icon('Lock', 22)} ${t('Уруксаттын абалы')}: ${badge(st)}</h2><p>${text}</p>
<div class="cols"><div><h3>${t('Азыр ачык')}</h3><ul class="llist">${PUBLIC_LESSONS.map((n) => `<li><a href="#lesson/${n}">${n}. ${t(lessonByN(n).title)}</a></li>`).join('')}</ul></div>
<div><h3>${t('Уруксаттан кийин ачылат')}</h3><ul class="llist"><li>${t('{a}–{b}-сабактар', { a: 2, b: LESSONS.length })}</li><li>${t('Оюндар')}</li><li>${t('Лаборатория жана симуляторлор')}</li><li>${t('AI жардамчы')}</li><li>${t('Мугалимдин тапшырмалары жана материалдары')}</li></ul></div></div>
<p class="sub">${t('Уруксат берилгенде бул бет өзү жаңырат.')}</p></section>`;
  }

  async function tasks(box, testBox) {
    const sb = account.db();
    const [{ data: list, error }, { data: subs, error: e2 }] = await Promise.all([
      sb.from('teacher_tasks').select('id, title, description, lesson, due, created_at').order('created_at', { ascending: false }),
      sb.from('task_submissions').select('task_id, points, comment').eq('user_id', account.getUser().id),
    ]);
    if (error || e2) { box.innerHTML = `<p class="sub">${AppError.from(error ?? e2).message}</p>`; return; }
    const mine = new Map(subs.map((s) => [s.task_id, s]));
    box.innerHTML = list.length ? list.map((x) => {
      const s = mine.get(x.id);
      const pts = s?.points ?? [];
      const state = x.lesson && !s ? (progress.isLessonDone(lessonByN(x.lesson)) ? t('аткарылды') : t('аткарыла элек'))
        : s ? (pts.includes(null) ? t('текшерилүүдө') : `${pts.filter((p) => p === 1).length} / ${pts.length}`) : t('аткарыла элек');
      return `<div class="goal"><span>${x.lesson ? `<a href="#lesson/${x.lesson}">${x.lesson}. ${t(lessonByN(x.lesson).title)}</a> · ` : ''}<button class="lnk" data-task="${x.id}">${esc(x.title)}</button>${x.description ? `<br><small>${esc(x.description)}</small>` : ''}${x.due ? `<br><small>${t('мөөнөтү')}: ${x.due.split('-').reverse().join('.')}</small>` : ''}${s?.comment ? `<br><small>${t('Мугалим')}: ${esc(s.comment)}</small>` : ''}</span><b>${state}</b></div>`;
    }).join('') : `<p class="sub">${t('Азырынча тапшырма жок.')}</p>`;
    box.onclick = (e) => { if (e.target.dataset.task) takeTask(+e.target.dataset.task, testBox, () => tasks(box, testBox)); };
  }

  async function takeTask(id, box, reload) {
    const { data: x, error } = await account.db().rpc('get_task', { task: id });
    if (error) { box.innerHTML = `<p class="fb show b">${AppError.from(error).message}</p>`; return; }
    if (!x.questions) { box.innerHTML = `<div class="ex"><b>${esc(x.title)}</b><p>${esc(x.description)}</p>${x.lesson ? `<a class="btn y" href="#lesson/${x.lesson}">${t('Сабакты ачуу')}</a>` : ''}</div>`; return; }
    const sent = !!x.answers;
    box.innerHTML = `<form class="frm ex"><h3>${esc(x.title)}</h3>${x.questions.map((q, i) => `<fieldset><legend class="q">${i + 1}. ${esc(q.q)}${sent ? ` <span class="${x.points[i] ? 'done' : ''}">${x.points[i] === null ? `(${t('текшерилүүдө')})` : x.points[i] ? '✓' : '✗'}</span>` : ''}</legend>${q.type === 'open'
      ? `<textarea name="a${i}" rows="3" maxlength="2000" aria-label="${t('Жообуң')}" ${sent ? 'readonly' : ''}>${sent ? esc(x.answers[i]) : ''}</textarea>`
      : q.options.map((o, k) => `<label class="pick${sent && k === q.answer ? ' good' : sent && k === x.answers[i] ? ' bad' : ''}"><input type="radio" name="a${i}" value="${k}" ${sent ? `disabled${k === x.answers[i] ? ' checked' : ''}` : ''}> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<div class="fb" role="alert"></div>${sent ? '' : `<button class="btn y">${t('Тапшыруу')}</button>`}</form>`;
    const form = box.querySelector('form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const answers = x.questions.map((q, i) => (q.type === 'open' ? d[`a${i}`] ?? '' : d[`a${i}`] === undefined ? -1 : +d[`a${i}`]));
      const empty = answers.filter((a) => a === -1 || a === '').length;
      if (empty && !confirm(t('{n} суроого жооп берген жоксуң. Баары бир тапшырасыңбы?', { n: empty }))) return;
      const { error: err } = await account.db().rpc('submit_task', { task: id, answers });
      if (err) { say(form.querySelector('.fb'), false, AppError.from(err).message); return; }
      await reload();
      await takeTask(id, box, reload);
    };
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function materials(box) {
    const sb = account.db();
    const { data, error } = await sb.from('teacher_materials').select('id, title, description, lesson, file_path, file_name, created_at').order('created_at', { ascending: false });
    if (error) { box.innerHTML = `<p class="sub">${AppError.from(error).message}</p>`; return; }
    box.innerHTML = data.length ? data.map((m) => `<div class="goal"><span><b>${esc(m.title)}</b>${m.lesson ? ` · <a href="#lesson/${m.lesson}">${t('{n}-сабак', { n: m.lesson })}</a>` : ''}${m.description ? `<br><small>${esc(m.description)}</small>` : ''}</span>${m.file_path ? `<button class="chip" data-file="${esc(m.file_path)}">${icon('ArrowDown', 16)} ${esc(m.file_name ?? t('Файл'))}</button>` : ''}</div>`).join('') : `<p class="sub">${t('Азырынча материал жок.')}</p>`;
    box.onclick = async (e) => {
      const b = e.target.closest('[data-file]');
      if (!b) return;
      const { data: s, error: err } = await sb.storage.from('materials').createSignedUrl(b.dataset.file, 120, { download: true });
      if (err) { alert(AppError.from(err).message); return; }
      location.href = s.signedUrl;
    };
  }

  account.onUser(() => { if (!root.hidden) paint(); });
  paint();
  return paint;
}
