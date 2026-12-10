/* Кирүү (#login), катталуу (#register) жана паролду унутуу (#forgot).
   Баары backend аркылуу (POST /api/auth/register, /api/auth/login): пароль серверде bcrypt менен хештелет, кирүү JWT менен.
   Талаалар адегенде браузерде текшерилет, анан сервердин жообу (мис. «email бош эмес») ошол эле жерде көрсөтүлөт.
   Паролду унутса: администратор убактылуу пароль берет (email кызматы туташкан эмес). */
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

/** mode: login | register | forgot */
export function mountAuth(root, mode) {
  const card = (title, body, foot = '') => `<section class="auth sec"><h1 class="ltitle">${title}</h1>${body}${foot ? `<p class="afoot">${foot}</p>` : ''}</section>`;
  const fb = '<div class="fb" role="alert" tabindex="-1"></div>';

  function paint() {
    if (account.getUser()) { location.hash = '#account'; return; }

    if (mode === 'login') {
      root.innerHTML = card(t('Кирүү'), `<form class="frm">${input('email', 'Email', 'type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required')}${password('password', t('Пароль'), 'current-password')}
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
        await account.signUp({ first_name: d.first_name.trim(), last_name: d.last_name.trim(), email: d.email, password: d.password });
        location.hash = '#account'; // кабинет «Текшерүүдө» абалын жана эмне ачык экенин көрсөтөт
        return null;
      });
    } else if (mode === 'forgot') {
      root.innerHTML = card(t('Паролду унуттуңбу?'), `<p>${t('Мугалимиңе же мектептин администраторуна айт. Администратор панелинде сага убактылуу пароль берет.')}</p>
<ol class="llist"><li>${t('Убактылуу пароль менен кир.')}</li><li>${t('Кабинеттеги «Аккаунттун жөндөөлөрү» бөлүмүндө өз паролуңду кой.')}</li></ol><a class="btn y" href="#login">${t('Кирүү')}</a>`);
      return;
    }
    wirePasswords(root);
    root.querySelector('input')?.focus({ preventScroll: true });
  }
  paint();
  return paint; // бет кайра ачылганда (мис. кирип алгандан кийин) жаңырат
}
