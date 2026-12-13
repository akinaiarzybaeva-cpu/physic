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
      const ACT = { 'status:approved': t('кабыл алды'), 'status:rejected': t('четке какты'), 'status:blocked': t('бөгөттөдү'), 'status:pending': t('текшерүүгө кайтарды'), 'role:teacher': t('мугалим кылды'), 'role:user': t('окуучу кылды'), 'password:reset': t('убактылуу пароль берди') };
      ref('log').innerHTML = log.length ? `<ul class="log">${log.map((x) => `<li>${esc(x.admin_name || '—')} → ${esc(x.target_name || '—')}: ${ACT[x.action] ?? esc(x.action)} <time>${when(x.created_at)}</time></li>`).join('')}</ul>` : `<p class="sub">${t('Азырынча бош.')}</p>`;
      paintUsers();
    } catch (e) {
      const msg = `<p class="fb show b">${AppError.from(e).message}</p>`;
      ref('stats').innerHTML = msg;
      ref('users').innerHTML = msg;
    }
  }

  /** Таблица: аты-жөнү, email, телефон, (кабыл алынгандарда ролу жана абалы), катталган күнү, аракеттер. */
  function table(list) {
    const full = tab === 'approved';
    // data-l: телефондо таблица карточкаларга айланганда талаанын аталышы (components.css, .ucards)
    const L = { phone: esc(t('Телефон')), role: esc(t('Ролу')), status: esc(t('Абалы')), date: esc(t('Катталган күнү')) };
    return `<div class="scroll"><table class="tab ucards"><thead><tr><th>${t('Аты-жөнү')}</th><th>Email</th><th>${t('Телефон')}</th>${full ? `<th>${t('Ролу')}</th><th>${t('Абалы')}</th>` : ''}<th>${t('Катталган күнү')}</th><th></th></tr></thead><tbody>${list.map((u) => `<tr><td class="uname">${u.role === 'user' && u.status === 'approved' ? `<button class="lnk" data-open="${u.id}">${fullName(u)}</button>` : fullName(u)}</td><td>${esc(u.email)}</td><td data-l="${L.phone}">${u.phone ? `<a href="tel:${esc(u.phone)}">${esc(u.phone)}</a>` : '—'}</td>${full ? `<td data-l="${L.role}">${ROLES()[u.role] ?? esc(u.role)}</td><td data-l="${L.status}">${u.role === 'user' ? badge(u.status) : '—'}</td>` : ''}<td data-l="${L.date}">${when(u.created_at)}</td><td class="acts">${actions(u)}</td></tr>`).join('')}</tbody></table></div>`;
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
    return `${b('blocked', t('Бөгөттөө'), ' bad')} ${b('role:teacher', t('Мугалим кылуу'))} ${pass}`;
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
      if (act.startsWith('role:')) await adminApi.setRole(u.id, act.slice(5));
      else await adminApi.setAccess(u.id, act);
      fb.className = 'fb show g';
      fb.textContent = `${plain(u)}: ${{ approved: t('кабыл алынды'), rejected: t('четке кагылды'), blocked: t('бөгөттөлдү') }[act] ?? t('сакталды')}.`;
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
