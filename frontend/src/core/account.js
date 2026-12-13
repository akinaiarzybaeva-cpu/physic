/* Аккаунт: backend'деги JWT авторизациясы (src/services/authService.js), профиль жана прогресстин синхрону.
   Аккаунтсуз сайт мурункудай эле иштейт: 1-сабак ачык, прогресс браузерде (localStorage) сакталат.
   Биринчи киргенде localStorage'дагы эски прогресс сервердегиси менен бириктирилип, серверге жөнөтүлөт — эч нерсе жоголбойт.
   Колдонуучунун ролу жана статусу серверден гана келет, браузер аларды өзгөртө албайт (сервер ар бир суроодо текшерет).
   Админ уруксат берсе же алса, баракчага кайтканда (же ар 60 секундда) билип, баракча жаңырат. */
import * as progress from './progress.js';
import { LESSONS } from '../data/lessons.js';
import { AppError } from './api.js';
import { fileUrl, getToken } from '../services/http.js';
import * as auth from '../services/authService.js';
import * as progressApi from '../services/progressService.js';
import * as userApi from '../services/userService.js';

let user = null; // { id, email, first_name, last_name, avatar_url, role, status, access, created_at }
const listeners = new Set();

export const getUser = () => user;
export const onUser = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => fn(user));
/** Сервердин профилин браузердин түрүнө: сүрөттүн толук дареги. */
const shape = (u) => (u ? { ...u, avatar_url: fileUrl(u.avatar_url) } : null);
const sameAccess = (a, b) => a?.role === b?.role && a?.status === b?.status;

/* ---------- прогресс ---------- */
let timer = 0;
let sent = '';
function payload() {
  const data = progress.snapshot();
  // Оюну аркылуу өтүлгөн сабактар да мугалимге «өтүлдү» болуп көрүнсүн
  LESSONS.filter(progress.isLessonDone).forEach((l) => { data.lessons[l.n] = true; });
  return data;
}
async function push() {
  clearTimeout(timer);
  timer = 0;
  if (!user) return;
  const p = payload();
  const s = JSON.stringify(p);
  if (s === sent) return;
  try { await progressApi.syncProgress(p); sent = s; } catch (e) { /* интернет жок: прогресс браузерде, кийинки өзгөрүүдө жөнөтүлөт */ }
}
progress.onChange(() => {
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
});
// Тесттин жана оюндун ар бир жыйынтыгы өзүнчө да жазылат: сервер упайды эсептеп, тарыхта сактайт
progress.onResult((r) => {
  if (!user) return;
  const req = r.kind === 'test' ? progressApi.submitQuiz(r.lesson, r.ok, r.total) : progressApi.submitGame(r.id, r.score);
  req.catch(() => { /* жабык сабак же интернет жок — жалпы прогресс баары бир синхрондолот */ });
});
addEventListener('pagehide', () => { if (timer && user) push(); });
/** Күтүп турган прогрессти азыр жөнөтөт (кабинет жыйынтыктарды көрсөтүүдөн мурун). */
export const flush = () => push();

/* ---------- абал ---------- */
async function enter(u) {
  if (!u) {
    user = null;
  } else {
    const remote = await progressApi.getProgress().catch(() => null);
    user = shape(u);
    progress.mergeFrom(remote?.state ?? {}, u.id);
    await push();
  }
  emit();
}

/** Админ уруксатты өзгөртсө, барак жаңырат (жабык мазмун ачык калбасын, ачылганы көрүнсүн). */
async function recheck() {
  if (!user || document.visibilityState !== 'visible') return;
  try {
    const u = await auth.me();
    if (!sameAccess(user, u)) location.reload();
  } catch (e) {
    if (e.code === 'need_login' || e.code === 'session_expired' || e.code?.startsWith('account_')) location.reload();
  }
}
document.addEventListener('visibilitychange', recheck);
setInterval(recheck, 60_000);
// Сервер «сессия бүттү» десе (services/http.js), колдонуучу чыгат
/** AI мугалимдин маектерин ушул браузерден өчүрөт (жалпы компьютерде кийинки адамга көрүнбөсүн). */
function forgetAi() {
  try { Object.keys(localStorage).filter((k) => k.startsWith('fizoyun-ai:')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* жеке режим */ }
}
addEventListener('fizoyun:logout', () => { if (user) { user = null; forgetAi(); progress.reset(); location.hash = '#login'; location.reload(); } });

let ready;
/** Баракча ачылганда бир жолу: сакталган токен болсо, колдонуучуну калыбына келтирет. Маршрутизатор муну күтөт. */
export function restore() {
  ready ??= (async () => {
    if (!getToken()) return;
    try { await enter(await auth.me()); } catch (e) {
      // Сервер жок болсо, конок катары улантабыз (1-сабак иштей берет); токен жараксыз болсо ал өчүрүлдү
      if (e.code !== 'offline') console.warn(e.message);
    }
  })();
  return ready;
}

/* ---------- аракеттер ---------- */
/** Катталуу: өтүнүч администраторго жөнөтүлөт ('pending'). Кирүү администратор кабыл алгандан кийин гана. */
export async function signUp(fields) {
  return auth.register(fields);
}
export async function signIn({ email, password, remember }) {
  await enter(await auth.login({ email, password, remember }));
}
export async function signInAdmin({ email, password, remember }) {
  await enter(await auth.adminLogin({ email, password, remember }));
}
export async function changePassword(current, next) {
  await auth.changePassword(current, next);
}
export async function updateProfile(fields) {
  const u = await userApi.updateProfile(fields);
  user = shape(u);
  emit();
}
/** Профилдин сүрөтү: PNG, JPG, WEBP же GIF, 2 МБ чейин (сервер да текшерет). */
export async function uploadAvatar(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new AppError('bad_image');
  if (file.size > 2 * 1024 * 1024) throw new AppError('too_big');
  user = { ...user, avatar_url: fileUrl(await userApi.uploadAvatar(file)) };
  emit();
}
export async function signOut() {
  await push();
  // Прогресс серверге жетпесе, аны браузерден өчүрбөйбүз
  if (JSON.stringify(payload()) !== sent) throw new AppError('not_saved');
  await auth.logout();
  user = null;
  forgetAi();
  try { localStorage.removeItem('fizoyun-pay'); } catch (e) { /* жеке режим */ }
  progress.reset(); // жалпы компьютерде кийинки окуучуга өтпөсүн; прогресс серверде сакталды
  location.hash = '#login';
  location.reload();
}
