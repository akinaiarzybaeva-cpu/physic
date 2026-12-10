/* Жабык беттин ордуна көрсөтүлүүчү экран: эмне үчүн жабык экенин жана эмне кылуу керектигин айтат.
   Бул браузердеги жардам гана: мазмундун файлдарын backend өзү бербейт (backend/src/middleware/static.js), маалыматты backend коргойт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { getUser } from '../core/account.js';
import { stateOf } from '../core/access.js';
import { badge } from './account.js';

/** need: 'learn' | 'teacher' | 'admin' */
export function mountLocked(root, need) {
  const u = getUser();
  const st = stateOf(u);
  let body;
  if (need === 'teacher' || need === 'admin') {
    body = `<p>${need === 'admin' ? t('Бул панель администраторлор үчүн гана.') : t('Бул кабинет мугалимдер жана администраторлор үчүн гана.')}</p>${u ? '' : `<a class="btn y" href="#login">${t('Кирүү')}</a>`}`;
  } else if (st === 'guest') {
    body = `<p>${t('1-сабак баарына ачык. Калган сабактар, оюндар, лаборатория жана AI жардамчы катталып, администратордон уруксат алгандан кийин ачылат.')}</p><div class="row"><a class="btn y" href="#register">${t('Катталуу')}</a><a class="btn" href="#login">${t('Кирүү')}</a><a class="hl" href="#lesson/1">${t('1-сабакты ачуу')} →</a></div>`;
  } else {
    body = `<p>${t('Аккаунтуңдун абалы')}: ${badge(st)}</p><p>${st === 'pending' ? t('Администратор аккаунтуңду текшерип, уруксат бергенден кийин бул бет ачылат.') : t('Бул бөлүм азыр сен үчүн жабык. Мугалимиңе же администраторго кайрыл.')}</p><div class="row"><a class="btn y" href="#account">${t('Менин кабинетим')}</a><a class="hl" href="#lesson/1">${t('1-сабакты ачуу')} →</a></div>`;
  }
  root.innerHTML = `<section class="sec locked"><h1 class="ltitle">${icon('Lock', 30)} ${t('Бул бөлүм жабык')}</h1>${body}</section>`;
}
