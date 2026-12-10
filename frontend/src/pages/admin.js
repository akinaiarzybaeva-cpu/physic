/* Администратордун панели (#admin): статистика, күтүп жаткан арыздар, колдонуучуларды башкаруу, паролду калыбына келтирүү, журнал.
   Ар бир аракет backend'дин /api/admin маршруттары аркылуу: сервер адегенде ролду текшерет (middleware/auth.js),
   ошондуктан бул баракчаны админ эмес адам ачып, баскычтарды өзү жасап алса да, эч нерсе өзгөрбөйт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import { esc } from '../core/ui.js';
import * as account from '../core/account.js';
import * as adminApi from '../services/adminService.js';
import { ROLES, STATUS, badge, fullName } from './account.js';
import { showStudent } from './teacher.js';
import { when } from './me.js';

const plain = (u) => `${u.first_name} ${u.last_name}`.trim() || u.email;

export function mountAdmin(root) {
  root.innerHTML = `<h1 class="ltitle">${icon('ShieldCheck', 30)} ${t('Администратордун панели')}</h1>
<section class="sec"><h2>${t('Статистика')}</h2><div data-ref="stats"><p class="sub">${t('Жүктөлүүдө…')}</p></div></section>
<section class="sec"><h2>${t('Күтүп жаткан арыздар')}</h2><div data-ref="pending"></div></section>
<section class="sec"><h2>${t('Колдонуучулар')}</h2><div class="cfind"><input type="search" data-ref="q" aria-label="${t('Издөө')}" placeholder="${t('Аты же email боюнча издөө')}">
<select data-ref="role" aria-label="${t('Ролу боюнча')}"><option value="">${t('Бардык ролдор')}</option>${Object.entries(ROLES()).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
<select data-ref="status" aria-label="${t('Абалы боюнча')}"><option value="">${t('Бардык абалдар')}</option>${Object.entries(STATUS()).map(([k, [v]]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
<div class="fb" data-ref="fb" role="status"></div><div data-ref="users"></div><div data-ref="one"></div></section>
<section class="sec"><h2>${t('Аракеттердин журналы')}</h2><div data-ref="log"></div></section>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  let users = [];
  const me = () => account.getUser();

  async function load() {
    try {
      const [stats, list, log] = await Promise.all([adminApi.stats(), adminApi.users(), adminApi.logs()]);
      users = list;
      ref('stats').innerHTML = `<div class="stats"><div><b>${stats.total}</b><span>${t('бардык колдонуучу')}</span></div><div><b>${stats.pending}</b><span>${t('күтүп жаткан арыз')}</span></div><div><b>${stats.approved}</b><span>${t('уруксат алган окуучу')}</span></div><div><b>${stats.rejected}</b><span>${t('четке кагылган')}</span></div><div><b>${stats.suspended}</b><span>${t('токтотулган')}</span></div><div><b>${stats.teachers}</b><span>${t('мугалим')}</span></div></div>`;
      const pending = users.filter((u) => u.role === 'student' && u.status === 'pending');
      ref('pending').innerHTML = pending.length ? table(pending, (u) => `<button class="chip ok" data-act="approved" data-id="${u.id}">✓ ${t('Уруксат берүү')}</button> <button class="chip" data-act="rejected" data-id="${u.id}">✗ ${t('Четке кагуу')}</button>`) : `<p class="sub">${t('Жаңы арыз жок.')}</p>`;
      const ACT = { 'status:approved': t('уруксат берди'), 'status:rejected': t('четке какты'), 'status:suspended': t('токтотту'), 'status:pending': t('текшерүүгө кайтарды'), 'role:teacher': t('мугалим кылды'), 'role:student': t('окуучу кылды'), 'password:reset': t('убактылуу пароль берди') };
      ref('log').innerHTML = log.length ? `<ul class="log">${log.map((x) => `<li>${esc(x.admin_name || '—')} → ${esc(x.target_name || '—')}: ${ACT[x.action] ?? esc(x.action)} <time>${when(x.created_at)}</time></li>`).join('')}</ul>` : `<p class="sub">${t('Азырынча бош.')}</p>`;
      paintUsers();
    } catch (e) { ref('stats').innerHTML = `<p class="fb show b">${AppError.from(e).message}</p>`; }
  }

  function table(list, actions) {
    return `<div class="scroll"><table class="tab"><thead><tr><th>${t('Аты-жөнү')}</th><th>Email</th><th>${t('Ролу')}</th><th>${t('Абалы')}</th><th>${t('Катталган күнү')}</th><th></th></tr></thead><tbody>${list.map((u) => `<tr><td>${u.role === 'student' ? `<button class="lnk" data-open="${u.id}">${fullName(u)}</button>` : fullName(u)}</td><td>${esc(u.email)}</td><td>${ROLES()[u.role]}</td><td>${u.role === 'student' ? badge(u.status) : '—'}</td><td>${when(u.created_at)}</td><td class="acts">${actions(u)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /** Колдонуучунун абалына жараша мүмкүн болгон аракеттер. Админдин өзү жана башка админдер өзгөрбөйт. */
  function actions(u) {
    if (u.role === 'admin' || u.id === me().id) return '';
    const b = (act, label, kind = '') => `<button class="chip${kind}" data-act="${act}" data-id="${u.id}">${label}</button>`;
    const pass = b('password', t('Убактылуу пароль'));
    if (u.role === 'teacher') return `${b('role:student', t('Окуучу кылуу'))} ${pass}`;
    const s = u.status;
    return [
      s !== 'approved' && b('approved', s === 'suspended' ? t('Калыбына келтирүү') : t('Уруксат берүү'), ' ok'),
      s === 'approved' && b('pending', t('Уруксатты алуу')),
      s !== 'suspended' && s !== 'rejected' && b('suspended', t('Токтотуу')),
      s === 'pending' && b('rejected', t('Четке кагуу')),
      b('role:teacher', t('Мугалим кылуу')),
      pass,
    ].filter(Boolean).join(' ');
  }

  function paintUsers() {
    const q = ref('q').value.trim().toLowerCase();
    const role = ref('role').value;
    const status = ref('status').value;
    const shown = users.filter((u) => (!q || `${u.first_name} ${u.last_name} ${u.email}`.toLowerCase().includes(q)) && (!role || u.role === role) && (!status || (u.role === 'student' && u.status === status)));
    ref('users').innerHTML = shown.length ? `<p class="sub">${t('Табылды')}: ${shown.length}</p>${table(shown, actions)}` : `<p class="sub">${t('Табылган жок.')}</p>`;
  }
  ['q', 'role', 'status'].forEach((n) => { ref(n).oninput = paintUsers; });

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
    b.disabled = true;
    try {
      if (act === 'password') {
        const pw = await adminApi.resetPassword(u.id);
        fb.className = 'fb show g';
        fb.textContent = t('{name} үчүн убактылуу пароль: {pw}. Аны окуучуга өзүң бер; кирген соң ал паролун алмаштырсын.', { name: plain(u), pw });
        b.disabled = false;
        return;
      }
      if (act.startsWith('role:')) await adminApi.setRole(u.id, act.slice(5));
      else await adminApi.setAccess(u.id, act);
      fb.className = 'fb show g';
      fb.textContent = `${plain(u)}: ${t('сакталды')}.`;
      await load();
    } catch (x) {
      fb.className = 'fb show b';
      fb.textContent = AppError.from(x).message;
      b.disabled = false;
    }
  });

  load();
  return load;
}
