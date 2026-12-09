/* Кирүү (#login), катталуу (#register), паролду унутуу (#forgot) жана жаңы пароль (#reset).
   Баары чыныгы Supabase Auth аркылуу: катталганда ырастоо каты, кирүүдө signInWithPassword, калыбына келтирүүдө кат.
   Талаалар адегенде браузерде текшерилет, анан Supabase'тин жообу (мис. «email бош эмес») ошол эле жерде көрсөтүлөт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import * as account from '../core/account.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Талаа: аталышы, киргизүү жери жана ката үчүн орун. */
const input = (name, label, attrs = '') => `<label class="fld"><span>${label}</span><input name="${name}" ${attrs}></label>`;
/** Пароль: көрсөтүү/жашыруу баскычы менен. */
const password = (name, label, auto) => `<label class="fld"><span>${label}</span><span class="pw"><input name="${name}" type="password" minlength="8" maxlength="72" autocomplete="${auto}" required><button type="button" class="pwt" aria-label="${t('Паролду көрсөтүү')}" aria-pressed="false">${icon('Eye', 20)}</button></span></label>`;

function wirePasswords(root) {
  root.querySelectorAll('.pwt').forEach((b) => {
    b.onclick = () => {
      const f = b.previousElementSibling;
      const show = f.type === 'password';
      f.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', show);
      b.setAttribute('aria-label', show ? t('Паролду жашыруу') : t('Паролду көрсөтүү'));
      b.innerHTML = icon(show ? 'EyeOff' : 'Eye', 20);
    };
  });
}

/** Форманы жөнөтүү: адегенде текшерүү, анан аракет. Ката же ийгилик форманын ичинде көрүнөт. */
function onSubmit(form, check, act) {
  const fb = form.querySelector('.fb');
  const say = (ok, text) => { fb.className = `fb show ${ok ? 'g' : 'b'}`; fb.textContent = text; fb.focus(); };
  form.noValidate = true;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    d.email &&= d.email.trim().toLowerCase();
    const bad = check(d);
    if (bad) {
      say(false, new AppError(bad).message);
      form.querySelector(`[name="${bad === 'password_mismatch' ? 'password2' : { bad_email: 'email', short_password: 'password', need_terms: 'terms' }[bad] ?? ''}"]`)?.focus();
      return;
    }
    const btn = form.querySelector('button.btn');
    btn.disabled = true;
    fb.className = 'fb';
    try {
      const msg = await act(d);
      if (msg) say(true, msg);
    } catch (x) { say(false, AppError.from(x).message); }
    btn.disabled = false;
  };
}
const needEmail = (d) => (!d.email ? 'required' : !EMAIL.test(d.email) ? 'bad_email' : null);
const needPassword = (d) => (!d.password ? 'required' : d.password.length < 8 ? 'short_password' : d.password !== d.password2 ? 'password_mismatch' : null);

/** mode: login | register | forgot | reset */
export function mountAuth(root, mode) {
  const card = (title, body, foot = '') => `<section class="auth sec"><h1 class="ltitle">${title}</h1>${body}${foot ? `<p class="afoot">${foot}</p>` : ''}</section>`;
  const fb = '<div class="fb" role="alert" tabindex="-1"></div>';

  function paint() {
    if (!account.isConfigured()) {
      root.innerHTML = card(t('Аккаунт'), `<div class="fb show b">${new AppError('not_configured').message}</div><p class="sub">${t('Аккаунтсуз 1-сабакты окуй бересиң.')}</p><a class="btn y" href="#lesson/1">${t('1-сабакты ачуу')}</a>`);
      return;
    }
    const u = account.getUser();
    if (u && mode !== 'reset') { location.hash = '#account'; return; }

    if (mode === 'login') {
      const notice = account.takeNotice();
      root.innerHTML = card(t('Кирүү'), `${notice ? `<div class="fb show ${notice === 'confirmed' ? 'g' : 'b'}">${notice === 'confirmed' ? t('Email ырасталды. Эми аккаунтуңа кир.') : new AppError(notice).message}</div>` : ''}
<form class="frm">${input('email', 'Email', 'type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required')}${password('password', t('Пароль'), 'current-password')}
<label class="check"><input type="checkbox" name="remember" checked> ${t('Мени эстеп кал')}</label>${fb}<button class="btn y">${t('Кирүү')}</button></form>`,
      `<a href="#forgot">${t('Паролду унуттуңбу?')}</a> · ${t('Аккаунтуң жокпу?')} <a href="#register">${t('Катталуу')}</a>`);
      onSubmit(root.querySelector('form'), (d) => needEmail(d) ?? (d.password ? null : 'required'), async (d) => {
        await account.signIn({ email: d.email, password: d.password, remember: !!d.remember });
        location.hash = '#account';
      });
    } else if (mode === 'register') {
      root.innerHTML = card(t('Катталуу'), `<p class="sub">${t('Катталгандан кийин администратор аккаунтуңду текшерет. Уруксат бергенде бардык сабактар ачылат.')}</p>
<form class="frm"><div class="two2">${input('first_name', t('Аты'), 'maxlength="60" autocomplete="given-name" required')}${input('last_name', t('Фамилиясы'), 'maxlength="60" autocomplete="family-name" required')}</div>
${input('email', 'Email', 'type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required')}
${password('password', t('Пароль (кеминде 8 белги)'), 'new-password')}${password('password2', t('Паролду кайталоо'), 'new-password')}
<label class="check"><input type="checkbox" name="terms" required> ${t('Сайттын эрежелерине макулмун: аккаунтту өзүм гана колдоном, атымды туура жазам, башкалардын маалыматын издебейм.')}</label>${fb}
<button class="btn y">${t('Катталуу')}</button></form>`, `${t('Аккаунтуң барбы?')} <a href="#login">${t('Кирүү')}</a>`);
      const form = root.querySelector('form');
      onSubmit(form, (d) => (!d.first_name?.trim() || !d.last_name?.trim() ? 'required' : needEmail(d) ?? needPassword(d) ?? (d.terms ? null : 'need_terms')), async (d) => {
        const r = await account.signUp({ first_name: d.first_name.trim(), last_name: d.last_name.trim(), email: d.email, password: d.password });
        if (!r.confirm) { location.hash = '#account'; return null; }
        form.querySelectorAll('input, button').forEach((x) => { x.disabled = true; });
        return `${t('Регистрация ийгиликтүү! Администратор сиздин аккаунтуңузду текшерип, уруксат бергенден кийин калган сабактар ачылат.')} ${t('{email} дарегине ырастоо каты жөнөтүлдү: андагы шилтемени бас, анан кир.', { email: d.email })}`;
      });
    } else if (mode === 'forgot') {
      const notice = account.takeNotice();
      root.innerHTML = card(t('Паролду калыбына келтирүү'), `${notice ? `<div class="fb show b">${new AppError(notice).message}</div>` : ''}<p class="sub">${t('Email\'иңди жаз. Жаңы пароль коюу үчүн шилтеме жөнөтөбүз. Шилтемени ушул браузерде ач.')}</p>
<form class="frm">${input('email', 'Email', 'type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required')}${fb}<button class="btn y">${t('Шилтеме жөнөтүү')}</button></form>`, `<a href="#login">← ${t('Кирүү')}</a>`);
      onSubmit(root.querySelector('form'), needEmail, async (d) => {
        await account.sendReset(d.email);
        // Мындай email бар-жогун айтпайбыз: башка бирөөнүн аккаунтун текшерүүгө болбосун
        return t('Эгер {email} менен аккаунт болсо, ага кат жөнөтүлдү. Почтаңды (жана «Спам» папкасын) текшер.', { email: d.email });
      });
    } else if (mode === 'reset') {
      if (!u || !account.isRecovering()) {
        root.innerHTML = card(t('Жаңы пароль'), `<p>${t('Бул бет каттагы шилтеме аркылуу гана ачылат.')}</p><a class="btn y" href="#forgot">${t('Шилтеме суроо')}</a>`);
        return;
      }
      root.innerHTML = card(t('Жаңы пароль'), `<p class="sub">${u.email}</p><form class="frm">${password('password', t('Жаңы пароль (кеминде 8 белги)'), 'new-password')}${password('password2', t('Паролду кайталоо'), 'new-password')}${fb}<button class="btn y">${t('Паролду сактоо')}</button></form>`);
      const form = root.querySelector('form');
      onSubmit(form, needPassword, async (d) => {
        await account.setNewPassword(d.password);
        form.querySelectorAll('input, button').forEach((x) => { x.disabled = true; });
        form.insertAdjacentHTML('beforeend', `<a class="btn" href="#account" style="margin-top:14px">${t('Кабинетке өтүү')} →</a>`);
        return t('Пароль сакталды.');
      });
    }
    wirePasswords(root);
    root.querySelector('input')?.focus({ preventScroll: true });
  }
  paint();
  return paint; // бет кайра ачылганда (мис. кирип алгандан кийин) жаңырат
}
