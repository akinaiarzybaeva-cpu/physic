/* Уруксаттын борбордук эрежелери. Бул жерде браузердин бөлүгү гана: мазмунду жабык кылган чыныгы коргоо
   серверде (server/app.js, /assets/p/ файлдары) жана маалымат базасында (supabase/migrations, RLS).
   Эрежелер үч жерде бирдей: has_access() SQL функциясы, сервердеги access() жана ушул файл. */

/** Баарына ачык сабактар. Калгандары уруксаты барларга гана (vite.config.js да ушул тизмени колдонот). */
export const PUBLIC_LESSONS = [1];

/** Колдонуучунун абалы: guest, pending, rejected, suspended, approved, teacher, admin. */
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
