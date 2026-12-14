/* Администратордун панели (#admin): статистика, «Колдонуучулар» (жаңы өтүнүчтөр, кабыл алынгандар, четке кагылгандар),
   паролду калыбына келтирүү, журнал.
   Ар бир аракет backend'дин /api/admin маршруттары аркылуу: сервер адегенде ролду жана аккаунттун статусун текшерет
   (middleware/auth.js), ошондуктан бул баракчаны админ эмес адам ачып, баскычтарды өзү жасап алса да, эч нерсе өзгөрбөйт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import { esc } from '../core/ui.js';
import * as account from '../core/account.js';
import * as adminApi from '../services/adminService.js';
import { ROLES, badge, fullName } from './account.js';
import { showStudent } from './teacher.js';
import { when } from './me.js';
import '../styles/ai.css';
import '../styles/payment.css';
import { fileUrl } from '../services/http.js';
import { DEFAULT_QR } from '../services/paymentService.js';
import { money, tariffName } from '../core/tariffs.js';
import { payBadge } from './payment.js';

/** Админ төлөмсүз уруксат берген окуучу (акча келген эмес). */
const WAIVED = () => `<span class="pbadge waived">${t('Төлөмсүз уруксат')}</span>`;

/** Төлөмдөрдүн бөлүмдөрү: текшерүүнү күткөндөр (чек жөнөтүлдү, текшерилүүдө), төлөм күтүлүүдө, бүткөндөр, баары. */
const PTABS = () => ({ check: t('Текшерүү керек'), awaiting: t('Төлөм күтүлүүдө'), done: t('Тастыкталган / четке кагылган'), all: t('Баары') });
const PFIT = { check: (p) => ['receipt_sent', 'reviewing'].includes(p.status), awaiting: (p) => p.status === 'awaiting', done: (p) => ['confirmed', 'rejected'].includes(p.status), all: () => true };

const plain = (u) => `${u.first_name} ${u.last_name}`.trim() || u.email;

/** Үч бөлүм: ар бири кайсы колдонуучуларды көрсөтөт. Мугалимдер жана админдер «кабыл алынгандарда». */
const TABS = {
  pending: (u) => u.role === 'user' && u.status === 'pending',
  approved: (u) => u.role !== 'user' || u.status === 'approved' || u.status === 'blocked',
  rejected: (u) => u.role === 'user' && u.status === 'rejected',
};

export function mountAdmin(root) {
  root.innerHTML = `<h1 class="ltitle">${icon('ShieldCheck', 30)} ${t('Администратордун панели')}</h1>
<section class="sec"><h2>${t('Статистика')}</h2><div data-ref="stats"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section>
<section class="sec"><h2>${icon('Users', 24)} ${t('Колдонуучулар')}</h2>
<div class="utabs" role="tablist" data-ref="tabs">
<button class="chip" role="tab" data-tab="pending">${t('Жаңы өтүнүчтөр')}<b data-count="pending">0</b></button>
<button class="chip" role="tab" data-tab="approved">${t('Кабыл алынган колдонуучулар')}<b data-count="approved">0</b></button>
<button class="chip" role="tab" data-tab="rejected">${t('Четке кагылгандар')}<b data-count="rejected">0</b></button></div>
<div class="cfind"><input type="search" data-ref="q" aria-label="${t('Издөө')}" placeholder="${t('Аты, email же телефон боюнча издөө')}"></div>
<div class="fb" data-ref="fb" role="status"></div><div data-ref="users" role="tabpanel"><p class="sub">${t('Жүктөлүүдө…')}</p></div><div data-ref="one"></div></section>
<section class="sec payadm"><h2>${icon('Wallet', 24)} ${t('Төлөмдөр')}</h2><div class="utabs" data-ref="ptabs">${['check', 'awaiting', 'done', 'all'].map((k) => `<button class="chip" data-ptab="${k}">${PTABS()[k]}<b data-pcount="${k}">0</b></button>`).join('')}</div><div class="fb" role="status" data-ref="pfb"></div><div data-ref="pays"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section>
<section class="sec payadm"><h2>${icon('QrCode', 24)} ${t('Төлөм жөндөөлөрү')}</h2><div data-ref="pset"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section>
<section class="sec aiadm"><h2>${icon('Atom', 24)} ${t('AI мугалим')}</h2><div data-ref="ai"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section>
<section class="sec"><h2>${t('Аракеттердин журналы')}</h2><div data-ref="log"></div></section>
<section class="sec"><h2>${t('Менин аккаунтум')}</h2><p class="sub">${esc(account.getUser()?.email ?? '')}</p>
<form class="frm" data-ref="pass"><label class="fld"><span>${t('Учурдагы пароль')}</span><input name="current" type="password" maxlength="200" autocomplete="current-password" required></label><label class="fld"><span>${t('Жаңы пароль (кеминде 8 белги)')}</span><input name="password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></label><div class="fb" role="alert"></div><button class="btn">${t('Паролду алмаштыруу')}</button></form>
<button class="chip" data-ref="out">${icon('LogOut', 18)} ${t('Чыгуу')}</button><div class="fb" data-ref="outfb" role="alert"></div></section>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  let users = [];
  let tab = 'pending';
  const me = () => account.getUser();

  async function load() {
    try {
      const [stats, list, log] = await Promise.all([adminApi.stats(), adminApi.users(), adminApi.logs()]);
      users = list;
      ref('stats').innerHTML = `<div class="stats"><div><b>${stats.total}</b><span>${t('бардык колдонуучу')}</span></div><div><b>${stats.pending}</b><span>${t('жаңы өтүнүч')}</span></div><div><b>${stats.approved}</b><span>${t('кабыл алынган')}</span></div><div><b>${stats.rejected}</b><span>${t('четке кагылган')}</span></div><div><b>${stats.blocked}</b><span>${t('бөгөттөлгөн')}</span></div><div><b>${stats.teachers}</b><span>${t('мугалим')}</span></div></div>`;
      const ACT = { 'status:approved': t('кабыл алды'), 'status:rejected': t('четке какты'), 'status:blocked': t('бөгөттөдү'), 'status:pending': t('текшерүүгө кайтарды'), 'role:teacher': t('мугалим кылды'), 'role:user': t('окуучу кылды'), 'password:reset': t('убактылуу пароль берди'), 'ai_plan:pro': t('AI Pro берди'), 'ai_plan:free': t('AI Free кылды'), 'ai:settings on': t('AI жөндөөлөрүн өзгөрттү'), 'ai:settings off': t('AI мугалимди өчүрдү'), 'payment:reviewing': t('төлөмдү текшерүүгө алды'), 'payment:confirmed': t('төлөмдү тастыктады'), 'payment:rejected': t('төлөмдү четке какты'), 'payment:settings': t('төлөм жөндөөлөрүн өзгөрттү'), 'payment:qr': t('QR кодду алмаштырды') };
      ref('log').innerHTML = log.length ? `<ul class="log">${log.map((x) => `<li>${esc(x.admin_name || '—')} → ${esc(x.target_name || '—')}: ${ACT[x.action] ?? esc(x.action)} <time>${when(x.created_at)}</time></li>`).join('')}</ul>` : `<p class="sub">${t('Азырынча бош.')}</p>`;
      paintUsers();
      loadPayments();
      loadPaySettings();
      loadAi();
    } catch (e) {
      const msg = `<p class="fb show b">${AppError.from(e).message}</p>`;
      ref('stats').innerHTML = msg;
      ref('users').innerHTML = msg;
    }
  }

  /* ---------- Төлөмдөр ---------- */
  let pays = [];
  let ptab = 'check';
  let currency = 'сом';
  async function loadPayments() {
    try { const r = await adminApi.payments(); pays = r.payments; currency = r.currency; paintPays(); } catch (e) { ref('pays').innerHTML = `<p class="fb show b">${AppError.from(e).message}</p>`; }
  }
  function paintPays() {
    for (const k of Object.keys(PTABS())) root.querySelector(`[data-pcount="${k}"]`).textContent = pays.filter(PFIT[k]).length;
    root.querySelectorAll('[data-ptab]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ptab === ptab));
    const list = pays.filter(PFIT[ptab]);
    const L = { email: 'Email', tariff: esc(t('Тариф')), amount: esc(t('Сумма')), date: esc(t('Катталган күнү')), status: esc(t('Абалы')) };
    ref('pays').innerHTML = list.length ? `<div class="scroll"><table class="tab ucards"><thead><tr><th>${t('Аты-жөнү')}</th><th>Email</th><th>${t('Тариф')}</th><th>${t('Сумма')}</th><th>${t('Катталган күнү')}</th><th>${t('Абалы')}</th><th></th></tr></thead><tbody>${list.map((p) => `<tr>
<td class="uname">${esc(`${p.first_name} ${p.last_name}`.trim())}${p.phone ? `<br><a class="sub" href="tel:${esc(p.phone)}">${esc(p.phone)}</a>` : ''}</td><td>${esc(p.email)}</td><td data-l="${L.tariff}">${tariffName(p.tariff)}</td><td data-l="${L.amount}">${money(p.amount, currency)}</td>
<td data-l="${L.date}">${when(p.created_at)}</td><td data-l="${L.status}">${p.waived ? WAIVED() : payBadge(p.status)}${p.receipt_sent_at ? `<br><span class="sub small">${t('Чек')}: ${when(p.receipt_sent_at)}</span>` : ''}${p.status === 'rejected' && p.reason ? `<br><span class="sub small">${esc(p.reason)}</span>` : ''}${p.access_status !== 'approved' ? `<br><span class="sub small">${t('Аккаунт')}: ${badge(p.access_status)}</span>` : ''}</td>
<td class="acts">${payActions(p)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="sub">${t('Азырынча бош.')}</p>`;
  }
  function payActions(p) {
    const b = (act, label, kind = '') => `<button class="chip${kind}" data-pact="${act}" data-id="${p.id}">${label}</button>`;
    const out = [];
    if (['awaiting', 'receipt_sent'].includes(p.status)) out.push(b('reviewing', t('Текшерүүгө алуу')));
    if (p.status !== 'confirmed') out.push(b('confirmed', `✓ ${t('Төлөмдү тастыктоо')}`, ' ok'));
    if (p.status !== 'rejected' && p.status !== 'confirmed') out.push(b('rejected', `✗ ${t('Төлөмдү четке кагуу')}`, ' bad'));
    if (p.access_status !== 'approved' && p.access_status !== 'blocked') out.push(b('access', t('Колдонуучуга уруксат берүү')));
    return out.join(' ');
  }
  ref('ptabs').onclick = (e) => { const b = e.target.closest('[data-ptab]'); if (b) { ptab = b.dataset.ptab; paintPays(); } };
  ref('pays').onclick = async (e) => {
    const b = e.target.closest('[data-pact]');
    if (!b) return;
    const p = pays.find((x) => x.id === b.dataset.id);
    const name = `${p.first_name} ${p.last_name}`.trim();
    const act = b.dataset.pact;
    let reason = '';
    if (act === 'confirmed' && !confirm(t('{name}: төлөм тастыкталат, аккаунт ачылат жана «{tariff}» тарифи берилет. Улантайынбы?', { name, tariff: tariffName(p.tariff) }))) return;
    if (act === 'rejected') { reason = prompt(t('Четке кагуунун себеби (окуучуга көрүнөт):'), ''); if (reason === null) return; }
    if (act === 'access' && !confirm(t('{name} төлөмсүз эле сайтка кирүү уруксатын алат. Улантайынбы?', { name }))) return;
    const fb = ref('pfb');
    b.disabled = true;
    try {
      if (act === 'access') await adminApi.setAccess(p.id, 'approved');
      else await adminApi.setPayment(p.id, act, reason.slice(0, 300));
      fb.className = 'fb show g';
      fb.textContent = `${name}: ${{ reviewing: t('текшерүүгө алынды'), confirmed: t('төлөм тастыкталды, аккаунт ачылды'), rejected: t('төлөм четке кагылды'), access: t('кабыл алынды') }[act]}.`;
      await load();
    } catch (x) { fb.className = 'fb show b'; fb.textContent = AppError.from(x).message; b.disabled = false; }
  };

  /* ---------- Төлөм жөндөөлөрү: QR, WhatsApp, түшүндүрмө, тарифтердин баасы ---------- */
  async function loadPaySettings() {
    const box = ref('pset');
    let s;
    try { s = await adminApi.paySettings(); } catch (e) { box.innerHTML = `<p class="fb show b">${AppError.from(e).message}</p>`; return; }
    const qr = s.qr ? fileUrl(`payment/qr?v=${s.qr}`) : null;
    const shown = qr ?? DEFAULT_QR;
    box.innerHTML = `<div class="aiset"><div><img class="qrprev" src="${esc(shown)}" alt="QR">${qr ? '' : `<p class="sub small">${t('Демейки QR (сайттын ичинде). Жаңысын жүктөсөңүз, ошол көрсөтүлөт.')}</p>`}</div>
<div><label class="btn">${icon('Upload', 18)} ${qr ? t('QR сүрөтүн алмаштыруу') : t('QR сүрөтүн жүктөө')}<input type="file" accept="image/png,image/jpeg,image/webp" data-ref="qrfile" hidden></label>${qr ? ` <button class="chip bad" data-ref="qrdel">${t('Өчүрүү')}</button>` : ''}<p class="sub small">${t('PNG, JPEG же WebP, 3 МБ чейин.')}</p></div></div>
<form data-ref="psform"><div class="aiset"><label>WhatsApp <input class="txt" name="whatsapp" inputmode="tel" maxlength="20" placeholder="996700123456" value="${esc(s.whatsapp)}"></label><label>${t('Валюта')} <input class="txt" name="currency" maxlength="10" style="width:80px" value="${esc(s.currency)}"></label></div>
<div class="aiset"><label><b>${tariffName()}</b> — ${t('Баасы')} <input type="number" name="price_standard" min="0" max="10000000" value="${s.tariffs.standard.price}"></label></div>
<label class="fld" style="display:block"><span>${t('Төлөм тууралуу билдирүү (QR терезесинде көрүнөт)')}</span><textarea name="message" maxlength="1000">${esc(s.message)}</textarea></label>
<div class="fb" role="status"></div><button class="btn">${t('Сактоо')}</button></form>`;
    const f = ref('psform');
    const fb = f.querySelector('.fb');
    const say = (ok, text) => { fb.className = `fb show ${ok ? 'g' : 'b'}`; fb.textContent = text; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button');
      btn.disabled = true;
      const num = (n) => Math.max(0, Math.min(10_000_000, Math.round(+n || 0)));
      try {
        await adminApi.savePaySettings({
          whatsapp: f.whatsapp.value, currency: f.currency.value.trim() || 'сом', message: f.message.value,
          tariffs: { standard: { price: num(f.price_standard.value) } },
        });
        say(true, t('Сакталды.'));
        loadPayments();
      } catch (x) { say(false, AppError.from(x).message); }
      btn.disabled = false;
    };
    ref('qrfile').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try { await adminApi.uploadQr(file); await loadPaySettings(); } catch (x) { say(false, AppError.from(x).message); }
    };
    const del = ref('qrdel');
    if (del) del.onclick = async () => { if (confirm(t('QR код өчүрүлөт. Улантайынбы?'))) { try { await adminApi.deleteQr(); await loadPaySettings(); } catch (x) { say(false, AppError.from(x).message); } } };
  }

  /** AI мугалим: туташуусу, күйгүзүү/өчүрүү, Free тарифтин режимдери жана чектери, колдонуу статистикасы,
      акыркы 7 күндөгү активдүү колдонуучулар (суроолордун тексти сакталбайт — саны гана). */
  async function loadAi() {
    const box = ref('ai');
    let d;
    try { d = await adminApi.ai(); } catch (e) { box.innerHTML = `<p class="fb show b">${AppError.from(e).message}</p>`; return; }
    const MODE = { chat: t('Түшүндүрүү'), solver: t('Маселе чыгаруу'), quiz: t('Тест'), experiment: t('Эксперимент') };
    const st = d.stats;
    const fs = d.settings.freeModes;
    box.innerHTML = `<p class="sub">${d.ready ? `${t('Туташкан')}: <b>${esc(d.provider)}</b> (${esc(d.model)})` : `<b>${t('AI туташкан эмес')}</b> — ${t('серверге GEMINI_API_KEY кошулушу керек.')}`}</p>
<div class="stats"><div><b>${st.today}</b><span>${t('бүгүнкү суроо')}</span></div><div><b>${st.week}</b><span>${t('7 күндө')}</span></div><div><b>${st.users_week}</b><span>${t('колдонуучу (7 күн)')}</span></div><div><b>${st.failed_week}</b><span>${t('ката (7 күн)')}</span></div><div><b>${st.total}</b><span>${t('бардыгы')}</span></div></div>
${st.byMode.length ? `<p class="sub">${st.byMode.map((m) => `${MODE[m.mode] ?? esc(m.mode)}: <b>${m.n}</b>`).join(' · ')}</p>` : ''}
<form data-ref="aiform"><div class="aiset"><label><input type="checkbox" name="enabled"${d.settings.enabled ? ' checked' : ''}> <b>${t('AI мугалим күйүк')}</b></label></div>
<div class="aiset"><span>${t('Free тарифте ачык режимдер:')}</span>${Object.entries(MODE).map(([k, v]) => `<label><input type="checkbox" name="free" value="${k}"${fs.includes(k) ? ' checked' : ''}> ${v}</label>`).join('')}</div>
<div class="aiset"><label>${t('Free: күнүнө суроо')} <input type="number" name="freeLimit" min="0" max="1000" value="${d.settings.freeLimit}"></label><label>${t('Pro: күнүнө суроо')} <input type="number" name="proLimit" min="0" max="5000" value="${d.settings.proLimit}"></label></div>
<div class="fb" role="status"></div><button class="btn">${t('Сактоо')}</button></form>
<p class="sub">${t('Мугалимдер жана админдер ар дайым Pro. Окуучуга Pro берүү үчүн «Колдонуучулар» бөлүмүндөгү «AI Pro берүү» баскычын бас.')}</p>
<h3>${t('Акыркы 7 күндөгү активдүүлүк')}</h3>${d.users.length ? `<div class="scroll"><table class="tab"><thead><tr><th>${t('Аты-жөнү')}</th><th>Email</th><th>${t('Тариф')}</th><th>${t('7 күндө')}</th><th>${t('Бүгүн')}</th><th>${t('Акыркы жолу')}</th></tr></thead><tbody>${d.users.map((u) => `<tr><td>${esc(u.name || '—')}</td><td>${esc(u.email)}</td><td>${u.role !== 'user' || u.ai_plan === 'pro' ? 'Pro' : 'Free'}</td><td>${u.week}</td><td>${u.today}</td><td>${when(u.last_at)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="sub">${t('Азырынча бош.')}</p>`}`;
    const f = ref('aiform');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const fb = f.querySelector('.fb');
      const btn = f.querySelector('button');
      btn.disabled = true;
      try {
        await adminApi.saveAi({
          enabled: f.enabled.checked,
          freeModes: [...f.querySelectorAll('[name=free]:checked')].map((x) => x.value),
          freeLimit: Math.max(0, Math.min(1000, Math.round(+f.freeLimit.value || 0))),
          proLimit: Math.max(0, Math.min(5000, Math.round(+f.proLimit.value || 0))),
        });
        fb.className = 'fb show g';
        fb.textContent = t('Сакталды.');
      } catch (x) { fb.className = 'fb show b'; fb.textContent = AppError.from(x).message; }
      btn.disabled = false;
    };
  }

  /** Таблица: аты-жөнү, email, телефон, (кабыл алынгандарда ролу жана абалы), катталган күнү, аракеттер. */
  function table(list) {
    const full = tab === 'approved';
    // data-l: телефондо таблица карточкаларга айланганда талаанын аталышы (components.css, .ucards)
    const L = { phone: esc(t('Телефон')), role: esc(t('Ролу')), status: esc(t('Абалы')), date: esc(t('Катталган күнү')), pay: esc(t('Тариф / төлөм')) };
    return `<div class="scroll"><table class="tab ucards"><thead><tr><th>${t('Аты-жөнү')}</th><th>Email</th><th>${t('Телефон')}</th><th>${t('Тариф / төлөм')}</th>${full ? `<th>${t('Ролу')}</th><th>${t('Абалы')}</th>` : ''}<th>${t('Катталган күнү')}</th><th></th></tr></thead><tbody>${list.map((u) => `<tr><td class="uname">${u.role === 'user' && u.status === 'approved' ? `<button class="lnk" data-open="${u.id}">${fullName(u)}</button>` : fullName(u)}</td><td>${esc(u.email)}</td><td data-l="${L.phone}">${u.phone ? `<a href="tel:${esc(u.phone)}">${esc(u.phone)}</a>` : '—'}</td><td data-l="${L.pay}">${u.tariff ? `<b>${tariffName(u.tariff)}</b> ${u.payment_waived ? WAIVED() : payBadge(u.payment_status)}` : '—'}</td>${full ? `<td data-l="${L.role}">${ROLES()[u.role] ?? esc(u.role)}</td><td data-l="${L.status}">${u.role === 'user' ? badge(u.status) : '—'}</td>` : ''}<td data-l="${L.date}">${when(u.created_at)}</td><td class="acts">${actions(u)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /** Колдонуучунун абалына жараша мүмкүн болгон аракеттер. Админдин өзү жана башка админдер өзгөрбөйт (сервер да текшерет). */
  function actions(u) {
    if (u.role === 'admin' || u.id === me().id) return '';
    const b = (act, label, kind = '') => `<button class="chip${kind}" data-act="${act}" data-id="${u.id}">${label}</button>`;
    const pass = b('password', t('Убактылуу пароль'));
    if (u.role === 'teacher') return `${b('role:user', t('Окуучу кылуу'))} ${pass}`;
    if (u.status === 'pending') return `${b('approved', `✓ ${t('Кабыл алуу')}`, ' ok')} ${b('rejected', `✗ ${t('Четке кагуу')}`, ' bad')}`;
    if (u.status === 'rejected') return b('approved', `✓ ${t('Кайра кабыл алуу')}`, ' ok');
    if (u.status === 'blocked') return `${b('approved', t('Кайра уруксат берүү'), ' ok')} ${pass}`;
    return `${b(u.ai_plan === 'pro' ? 'ai:free' : 'ai:pro', u.ai_plan === 'pro' ? t('AI Pro алуу') : t('AI Pro берүү'))} ${b('blocked', t('Бөгөттөө'), ' bad')} ${b('role:teacher', t('Мугалим кылуу'))} ${pass}`;
  }

  function paintUsers() {
    for (const [k, fits] of Object.entries(TABS)) root.querySelector(`[data-count="${k}"]`).textContent = users.filter(fits).length;
    root.querySelectorAll('[data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute('aria-pressed', on); b.setAttribute('aria-selected', on); });
    const q = ref('q').value.trim().toLowerCase();
    const shown = users.filter(TABS[tab]).filter((u) => !q || `${u.first_name} ${u.last_name} ${u.email} ${u.phone ?? ''}`.toLowerCase().includes(q));
    const empty = { pending: t('Жаңы өтүнүч жок.'), approved: t('Табылган жок.'), rejected: t('Четке кагылган өтүнүч жок.') }[tab];
    ref('users').innerHTML = shown.length ? table(shown) : `<p class="sub">${q ? t('Табылган жок.') : empty}</p>`;
  }
  ref('q').oninput = paintUsers;
  ref('tabs').onclick = (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    ref('one').innerHTML = '';
    paintUsers();
  };

  // Админдин өз паролу: сервер учурдагы паролду текшерет, башка түзмөктөрдөгү сессиялар жабылат
  ref('pass').onsubmit = async (e) => {
    e.preventDefault();
    const f = ref('pass');
    const box = f.querySelector('.fb');
    const btn = f.querySelector('button');
    const d = Object.fromEntries(new FormData(f));
    const show = (ok, text) => { box.className = `fb show ${ok ? 'g' : 'b'}`; box.textContent = text; };
    if (!d.current || !d.password) return show(false, new AppError('required').message);
    if (d.password.length < 8) return show(false, new AppError('short_password').message);
    btn.disabled = true;
    try { await account.changePassword(d.current, d.password); f.reset(); show(true, t('Пароль сакталды.')); } catch (x) { show(false, AppError.from(x).message); }
    btn.disabled = false;
  };
  ref('out').onclick = async () => {
    try { await account.signOut(); } catch (x) { const b = ref('outfb'); b.className = 'fb show b'; b.textContent = AppError.from(x).message; }
  };

  root.addEventListener('click', async (e) => {
    const open = e.target.closest('[data-open]');
    if (open) { showStudent(ref('one'), users.find((u) => u.id === open.dataset.open)); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const u = users.find((x) => x.id === b.dataset.id);
    const act = b.dataset.act;
    const fb = ref('fb');
    if (act === 'role:teacher' && !confirm(t('{name} мугалим болот: окуучулардын жыйынтыктарын көрүп, тапшырма бере алат. Улантайынбы?', { name: plain(u) }))) return;
    if (act === 'password' && !confirm(t('{name} үчүн жаңы убактылуу пароль түзүлөт, эски паролу иштебей калат. Улантайынбы?', { name: plain(u) }))) return;
    if (act === 'blocked' && !confirm(t('{name} бөгөттөлөт: сайттан дароо чыгат жана кире албайт. Улантайынбы?', { name: plain(u) }))) return;
    if (act === 'rejected' && !confirm(t('{name} өтүнүчү четке кагылат. Улантайынбы?', { name: plain(u) }))) return;
    b.disabled = true;
    const label = b.innerHTML;
    b.textContent = t('Сакталууда…');
    try {
      if (act === 'password') {
        const pw = await adminApi.resetPassword(u.id);
        fb.className = 'fb show g';
        fb.textContent = t('{name} үчүн убактылуу пароль: {pw}. Аны окуучуга өзүң бер; кирген соң ал паролун алмаштырсын.', { name: plain(u), pw });
        b.disabled = false;
        b.innerHTML = label;
        return;
      }
      if (act.startsWith('ai:')) await adminApi.setAiPlan(u.id, act.slice(3));
      else if (act.startsWith('role:')) await adminApi.setRole(u.id, act.slice(5));
      else await adminApi.setAccess(u.id, act);
      fb.className = 'fb show g';
      fb.textContent = `${plain(u)}: ${{ approved: t('кабыл алынды'), rejected: t('четке кагылды'), blocked: t('бөгөттөлдү'), 'ai:pro': t('AI Pro берилди'), 'ai:free': t('AI Free тарифине которулду') }[act] ?? t('сакталды')}.`;
      await load();
    } catch (x) {
      fb.className = 'fb show b';
      fb.textContent = AppError.from(x).message;
      b.disabled = false;
      b.innerHTML = label;
    }
  });

  load();
  return load;
}
