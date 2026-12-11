/* Уруксаттын борбордук эрежелери. Бул жерде браузердин бөлүгү гана: мазмунду жабык кылган чыныгы коргоо
   backend'де (backend/src/utils/access.js, middleware/auth.js жана /assets/p/ файлдары — middleware/static.js).
   Эрежелер эки жерде бирдей: backend/src/utils/access.js (чыныгы текшерүү) жана ушул файл (баскычтарды жашыруу үчүн). */

/** Баарына ачык сабактар. Калгандары уруксаты барларга гана (vite.config.js жана backend/src/data/curriculum.json да ушул тизмени колдонот). */
export const PUBLIC_LESSONS = [1];

/** Колдонуучунун абалы: guest, pending, rejected, blocked, approved, teacher, admin.
    (pending/rejected/blocked колдонуучуну сервер киргизбейт, ошондуктан иш жүзүндө guest, approved, teacher же admin болот.) */
export function stateOf(user) {
  if (!user) return 'guest';
  if (user.role === 'admin' || user.role === 'teacher') return user.role;
  return user.status ?? 'pending';
}

/** Иштеп чыгуу режиминде гана (npm run dev): localStorage 'fizoyun-dev-open' = '1' болсо, сабактарды текшерүү үчүн
    баары ачык. Production build'де import.meta.env.DEV = false, ошондуктан бул сап сайтка таптакыр кирбейт. */
const devOpen = () => import.meta.env?.DEV === true && globalThis.localStorage?.getItem('fizoyun-dev-open') === '1';

/** Корголгон окуу мазмунуна (сабактар, оюндар, лаборатория, AI) уруксат барбы. */
export const hasAccess = (user) => devOpen() || ['approved', 'teacher', 'admin'].includes(stateOf(user));

/**
 * Бир нерсени ачууга болобу.
 * what: { lesson: n } | 'learn' (оюндар, лабораториялар, симуляторлор, темалар, AI) | 'teacher' | 'admin' | 'account'
 */
export function can(user, what) {
  if (what?.lesson) return PUBLIC_LESSONS.includes(what.lesson) || hasAccess(user);
  if (what === 'learn') return hasAccess(user);
  if (what === 'teacher') return ['teacher', 'admin'].includes(user?.role);
  if (what === 'admin') return user?.role === 'admin';
  if (what === 'account') return !!user;
  return true;
}
