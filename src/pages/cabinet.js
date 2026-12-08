/* Кабинет: кирүү/катталуу, окуучунун тапшырмалары, мугалимдин башкаруу панели (pages/teacher.js). */
import { t } from '../core/i18n.js';
import { api } from '../core/api.js';
import { esc } from '../core/ui.js';
import { getUser, onUser, signIn, signOut } from '../core/account.js';
import { lessonByN } from '../data/lessons.js';

/** Форманын каталарын көрсөтүп, асинхрондук аракетти аткарат. */
export function onSubmit(form, fn) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button:not([type=button])');
    const err = form.querySelector('.fb');
    err.className = 'fb';
    btn.disabled = true;
    try { await fn(Object.fromEntries(new FormData(form))); } catch (x) {
      err.className = 'fb show b';
      err.textContent = x.message;
    }
    btn.disabled = false;
  };
}
export const field = (name, label, attrs = '') => `<label class="fld"><span>${label}</span><input name="${name}" required ${attrs}></label>`;

export function mountCabinet(root) {
  async function open() {
    const u = getUser();
    if (!u) return guest();
    root.innerHTML = `<div class="gtop" style="margin-top:10px"><h1 class="ltitle" style="margin:0">${esc(u.name)}</h1><button class="chip" data-ref="out">${t('Чыгуу')}</button></div><p class="sub">${u.role === 'teacher' ? t('Мугалимдин кабинети') : `${t('Окуучу')}${u.className ? ` · ${esc(u.className)}` : ''}`} · ${esc(u.login)}</p><div data-ref="body" style="margin-top:20px"></div>`;
    root.querySelector('[data-ref="out"]').onclick = async () => { try { await signOut(); } catch (e) { alert(e.message); } };
    const body = root.querySelector('[data-ref="body"]');
    if (u.role === 'teacher') (await import('./teacher.js')).mountTeacher(body);
    else student(body);
  }

  function guest() {
    let mode = 'login';
    const paint = () => {
      const reg = mode !== 'login';
      root.innerHTML = `<h1 class="ltitle">${t('Кабинет')}</h1><p class="sub">${t('Аккаунт милдеттүү эмес. Ал прогрессти ар кайсы түзмөктө сактоо, мугалимдин тапшырмалары жана рейтинг үчүн керек.')}</p>
<section class="sec" style="margin-top:20px;max-width:560px"><div class="chips">${[['login', t('Кирүү')], ['student', t('Окуучу болуп катталуу')], ['teacher', t('Мугалим болуп катталуу')]].map(([m, n]) => `<button class="chip" data-m="${m}" aria-pressed="${m === mode}">${n}</button>`).join('')}</div>
<form class="frm">${reg ? field('name', t('Аты-жөнү'), 'maxlength="60" autocomplete="name"') : ''}${field('login', t('Логин'), 'maxlength="30" autocomplete="username" autocapitalize="none" spellcheck="false"')}${field('password', t('Пароль'), `type="password" maxlength="200" ${reg ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'}`)}${mode === 'student' ? field('code', t('Класстын коду (мугалим берет)'), 'maxlength="12" autocomplete="off" autocapitalize="characters"') : mode === 'teacher' ? field('code', t('Мугалимдин коду (администратор берет)'), 'type="password" maxlength="100" autocomplete="off"') : ''}<div class="fb" role="alert"></div><button class="btn y">${reg ? t('Катталуу') : t('Кирүү')}</button></form></section>`;
      root.querySelector('.chips').onclick = (e) => {
        const m = e.target.dataset.m;
        if (!m) return;
        mode = m;
        paint();
        root.querySelector(`[data-m="${m}"]`).focus();
      };
      onSubmit(root.querySelector('form'), (d) => signIn(reg ? 'register' : 'login', reg ? { ...d, role: mode } : d));
    };
    paint();
  }

  async function student(body) {
    body.innerHTML = `<section class="sec"><h2>${t('Мугалимдин тапшырмалары')}</h2><div data-ref="list"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section><section data-ref="test"></section><div class="row" style="margin:0 0 40px"><a class="btn y" href="#me">${t('Прогресс жана рейтинг')}</a></div>`;
    const list = body.querySelector('[data-ref="list"]');
    try {
      const { list: items } = await api('GET', 'my/assignments');
      list.innerHTML = items.length ? items.map((a) => {
        const name = a.lesson ? `${a.lesson}. ${t(lessonByN(a.lesson).title)}` : `${t('Тест')}: ${esc(a.title)}`;
        const s = a.score;
        const state = s ? (s.pending ? t('текшерилүүдө') : `${s.ok} / ${s.total}`) : a.done ? t('аткарылды') : a.due ? `${t('мөөнөтү')}: ${a.due.split('-').reverse().join('.')}` : t('аткарыла элек');
        return `<div class="goal"><span>${a.done ? '<span class="done">✓</span> ' : ''}${a.lesson ? `<a href="#lesson/${a.lesson}">${name}</a>` : `<button class="lnk" data-id="${a.id}">${name}</button>`}${a.comment ? `<br><small>${t('Мугалим')}: ${esc(a.comment)}</small>` : ''}</span><b>${state}</b></div>`;
      }).join('') : `<p class="sub">${t('Азырынча тапшырма жок.')}</p>`;
    } catch (e) { list.innerHTML = `<p class="sub">${e.message}</p>`; }
    list.onclick = (e) => { if (e.target.dataset.id) takeTest(body, +e.target.dataset.id); };
  }

  async function takeTest(body, id) {
    const box = body.querySelector('[data-ref="test"]');
    let x;
    try { x = await api('GET', `my/assignments/${id}`); } catch (e) { alert(e.message); return; }
    const sent = !!x.answers;
    box.innerHTML = `<form class="sec frm"><h2>${esc(x.title)}</h2>${x.questions.map((q, i) => `<fieldset><legend class="q">${i + 1}. ${esc(q.q)}${sent ? ` <span class="${x.points[i] ? 'done' : ''}">${x.points[i] === null ? `(${t('текшерилүүдө')})` : x.points[i] ? '✓' : '✗'}</span>` : ''}</legend>${q.type === 'open'
      ? `<textarea name="a${i}" rows="3" maxlength="2000" aria-label="${t('Жообуң')}" ${sent ? 'readonly' : ''}>${sent ? esc(x.answers[i]) : ''}</textarea>`
      : q.options.map((o, k) => `<label class="pick${sent && k === q.answer ? ' good' : sent && k === x.answers[i] ? ' bad' : ''}"><input type="radio" name="a${i}" value="${k}" ${sent ? `disabled${k === x.answers[i] ? ' checked' : ''}` : ''}> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<div class="fb" role="alert"></div>${sent ? '' : `<button class="btn y">${t('Тапшыруу')}</button>`}</form>`;
    const form = box.querySelector('form');
    onSubmit(form, async (d) => {
      const answers = x.questions.map((q, i) => (q.type === 'open' ? d[`a${i}`] : d[`a${i}`] === undefined ? -1 : +d[`a${i}`]));
      const empty = answers.filter((a) => a === -1 || a === '').length;
      if (empty && !confirm(t('{n} суроого жооп берген жоксуң. Баары бир тапшырасыңбы?', { n: empty }))) return;
      await api('POST', `my/assignments/${id}`, { answers });
      await student(body);
      await takeTest(body, id);
    });
    box.scrollIntoView({ behavior: 'smooth' });
  }
  onUser(open);
  open();
  // Кайра ачылганда тизме жаңырат, бирок тапшырыла элек тесттин жооптору өчпөйт
  return () => { if (getUser()?.role === 'student' && !root.querySelector('form button')) open(); };
}
