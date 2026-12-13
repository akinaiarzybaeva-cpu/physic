/* Кирүү (#login), катталуу (#register) жана паролду унутуу (#forgot).
   Баары backend аркылуу (POST /api/auth/register, /api/auth/login): пароль серверде bcrypt менен хештелет, кирүү JWT менен.
   Талаалар адегенде браузерде текшерилет, анан сервердин жообу (мис. «email бош эмес») ошол эле жерде көрсөтүлөт.
   Паролду унутса: администратор убактылуу пароль берет (email кызматы туташкан эмес).
   Каттоодон кийин колдонуучу кирбейт: өтүнүч администраторго кетет, ал кабыл алгандан кийин гана кирүүгө болот
   (сервер кирүүдө жана ар бир API суроосунда статусту текшерет). Ага чейин окуучу төлөм баракчасына (#payment) өтөт:
   сервер каттоодо жана кирүүгө аракет кылганда «төлөм токенин» берет — ал төлөм баракчасында гана иштейт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import * as account from '../core/account.js';
import { tariffCard } from '../core/tariffs.js';
import * as payApi from '../services/paymentService.js';
import '../styles/payment.css';

const NEW_FLAG = 'fizoyun-pay-new'; // pages/payment.js: «өтүнмөңүз кабыл алынды» билдирүүсү

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Телефон: боштук, сызыкча, кашаа эсепке алынбайт; 9–15 сан, башында + болушу мүмкүн (backend да ушундай текшерет). */
const PHONE = /^\+?[0-9]{9,15}$/;
const cleanPhone = (v = '') => v.replace(/[\s()-]/g, '');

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
      const field = { password_mismatch: 'password2', bad_email: 'email', short_password: 'password', need_terms: 'terms', bad_phone: 'phone', need_full_name: 'full_name' }[bad]
        ?? [...form.elements].find((x) => x.required && !x.value.trim())?.name ?? '';
      form.querySelector(`[name="${field}"]`)?.focus();
      return;
    }
    const btn = form.querySelector('button.btn');
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = t('Жөнөтүлүүдө…');
    form.setAttribute('aria-busy', 'true');
    fb.className = 'fb';
    try {
      const msg = await act(d);
      if (msg) say(true, msg);
    } catch (x) { say(false, AppError.from(x).message); }
    btn.disabled = false;
    btn.textContent = label;
    form.removeAttribute('aria-busy');
  };
}
const needEmail = (d) => (!d.email ? 'required' : !EMAIL.test(d.email) ? 'bad_email' : null);
const needPassword = (d) => (!d.password ? 'required' : d.password.length < 8 ? 'short_password' : d.password !== d.password2 ? 'password_mismatch' : null);

/** mode: login | register | forgot | admin-login */
export function mountAuth(root, mode) {
  const card = (title, body, foot = '') => `<section class="auth sec"><h1 class="ltitle">${title}</h1>${body}${foot ? `<p class="afoot">${foot}</p>` : ''}</section>`;
  const fb = '<div class="fb" role="alert" tabindex="-1"></div>';

  function paint() {
    const cur = account.getUser();
    if (cur) { location.hash = mode === 'admin-login' && cur.role === 'admin' ? '#admin' : '#account'; return; }

    if (mode === 'login') {
      // Сервер сессияны жапкан болсо (мис. админ бөгөттөдү), себебин бир жолу көрсөтөбүз
      let reason = null;
      try { reason = sessionStorage.getItem('fizoyun-logout-reason'); sessionStorage.removeItem('fizoyun-logout-reason'); } catch (e) { /* жеке режим */ }
      root.innerHTML = card(t('Кирүү'), `<form class="frm">${input('email', 'Email', 'type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required')}${password('password', t('Пароль'), 'current-password')}
<label class="check"><input type="checkbox" name="remember" checked> ${t('Мени эстеп кал')}</label>${fb}<button class="btn y">${t('Кирүү')}</button></form>`,
      `<a href="#forgot">${t('Паролду унуттуңбу?')}</a> · ${t('Аккаунтуң жокпу?')} <a href="#register">${t('Катталуу')}</a>`);
      if (reason) { const f = root.querySelector('.fb'); f.className = 'fb show b'; f.textContent = new AppError(reason).message; }
      onSubmit(root.querySelector('form'), (d) => needEmail(d) ?? (d.password ? null : 'required'), async (d) => {
        try {
          await account.signIn({ email: d.email, password: d.password, remember: !!d.remember });
        } catch (x) {
          // Өтүнүч кабыл алына элек: пароль туура болсо, сервер төлөм токенин берет — төлөм баракчасына өтөбүз
          if (x?.code === 'account_pending' && x.data?.payment_token) { payApi.setPayToken(x.data.payment_token); location.hash = '#payment'; return null; }
          throw x;
        }
        payApi.setPayToken(null);
        location.hash = '#account';
      });
    } else if (mode === 'register') {
      root.innerHTML = card(t('Катталуу'), `<p class="sub">${t('Катталгандан кийин төлөм жүргүзүп, чекти WhatsApp аркылуу жөнөтөсүз. Администратор төлөмдү тастыктагандан кийин бардык сабактар ачылат.')}</p>
<div data-ref="tariffs"></div>
<form class="frm">${input('full_name', t('Аты-жөнү'), `maxlength="121" autocomplete="name" placeholder="${t('Мисалы: Айдай Асанова')}" required`)}
${input('email', 'Email', 'type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required')}
${input('phone', t('Телефон'), 'type="tel" maxlength="30" autocomplete="tel" inputmode="tel" placeholder="+996 555 123 456" required')}
${password('password', t('Пароль (кеминде 8 белги)'), 'new-password')}${password('password2', t('Паролду кайталоо'), 'new-password')}
<label class="check"><input type="checkbox" name="terms" required> ${t('Сайттын эрежелерине макулмун: аккаунтту өзүм гана колдоном, атымды туура жазам, башкалардын маалыматын издебейм.')}</label>${fb}
<button class="btn y">${t('Запрос жөнөтүү')}</button></form>`, `${t('Аккаунтуң барбы?')} <a href="#login">${t('Кирүү')}</a>`);
      const form = root.querySelector('form');
      // STANDARD тарифи, баасы серверден (админ өзгөртөт). «Сатып алуу» — каттоону жөнөтөт (андан кийин төлөм баракчасы ачылат).
      payApi.settings().then((s) => {
        const box = root.querySelector('[data-ref="tariffs"]');
        const tr = s.tariffs.find((x) => x.id === 'standard');
        if (!box || !tr) return;
        box.innerHTML = tariffCard({ price: tr.price, currency: s.currency }, { button: { label: t('Сатып алуу'), ref: 'buy' } });
        box.querySelector('[data-ref="buy"]').onclick = () => {
          const empty = [...form.querySelectorAll('input[required]')].find((i) => (i.type === 'checkbox' ? !i.checked : !i.value.trim()));
          if (empty) { empty.scrollIntoView({ behavior: 'smooth', block: 'center' }); empty.focus({ preventScroll: true }); }
          else form.requestSubmit();
        };
      }).catch(() => {});
      const names = (v = '') => v.trim().split(/\s+/).filter(Boolean);
      const checkReg = (d) => {
        if (!d.full_name?.trim() || !d.email || !d.phone?.trim() || !d.password || !d.password2) return 'required';
        const n = names(d.full_name);
        if (n.length < 2 || n[0].length > 60 || n.slice(1).join(' ').length > 60) return 'need_full_name';
        return needEmail(d) ?? (PHONE.test(cleanPhone(d.phone)) ? null : 'bad_phone') ?? needPassword(d) ?? (d.terms ? null : 'need_terms');
      };
      onSubmit(form, checkReg, async (d) => {
        const [first_name, ...rest] = names(d.full_name);
        const r = await account.signUp({ first_name, last_name: rest.join(' '), email: d.email, phone: cleanPhone(d.phone), password: d.password });
        // Кирбейбиз: өтүнүч администраторго кетти. Төлөм баракчасына өтөбүз (төлөм токени менен гана).
        if (r?.payment_token) {
          payApi.setPayToken(r.payment_token);
          try { sessionStorage.setItem(NEW_FLAG, '1'); } catch (e) { /* жеке режим */ }
          location.hash = '#payment';
          return null;
        }
        root.querySelector('.auth').innerHTML = `<h1 class="ltitle">${t('Катталуу')}</h1><div class="done-box" role="status" tabindex="-1"><p>${icon('CircleCheck', 22)} ${t('Сиздин өтүнүчүңүз администраторго жөнөтүлдү. Жоопту күтүңүз.')}</p>
<p class="sub">${t('Администратор кабыл алгандан кийин ушул email жана пароль менен кире аласыз. Ага чейин 1-сабак ачык.')}</p><div class="row"><a class="btn y" href="#lesson/1">${t('1-сабакты ачуу')} →</a> <a class="hl" href="#login">${t('Кирүү')}</a></div></div>`;
        root.querySelector('.done-box').focus();
        return null;
      });
    } else if (mode === 'admin-login') {
      // Админдин өзүнчө кирүүсү. Сервер (POST /api/auth/admin-login) админ эмес адамга токен бербейт.
      root.innerHTML = card(`${icon('ShieldCheck', 34)} ${t('Админдин кирүүсү')}`, `<form class="frm">${input('email', 'Email', 'type="email" maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false" required')}${password('password', t('Пароль'), 'current-password')}
<label class="check"><input type="checkbox" name="remember"> ${t('Мени эстеп кал')}</label>${fb}<button class="btn y">${t('Кирүү')}</button></form>`,
      `${t('Окуучусузбу?')} <a href="#login">${t('Кадимки кирүү')}</a>`);
      onSubmit(root.querySelector('form'), (d) => needEmail(d) ?? (d.password ? null : 'required'), async (d) => {
        await account.signInAdmin({ email: d.email, password: d.password, remember: !!d.remember });
        location.hash = '#admin';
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
