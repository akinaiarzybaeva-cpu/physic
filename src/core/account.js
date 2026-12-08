/* Аккаунт жана прогрессти шайкештирүү. Аккаунтсуз сайт мурункудай эле иштейт (localStorage).
   Серверге «кирген» белгиси болгондо гана кайрылабыз — серверсиз хостингде консолдо ката чыкпайт. */
import { api, ApiError } from './api.js';
import * as progress from './progress.js';
import { LESSONS } from '../data/lessons.js';

const FLAG = 'fizoyun-user';
let user = null;
let timer = 0;
let sent = '';
const listeners = new Set();

export const getUser = () => user;
export const onUser = (fn) => listeners.add(fn);
const setFlag = (on) => { try { if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch (e) { /* ignore */ } };
const hasFlag = () => { try { return !!localStorage.getItem(FLAG); } catch (e) { return false; } };

function payload() {
  const data = progress.snapshot();
  // Оюну аркылуу өтүлгөн сабактар да мугалимге «өтүлдү» болуп көрүнсүн
  LESSONS.filter(progress.isLessonDone).forEach((l) => { data.lessons[l.n] = true; });
  return { data };
}
async function push() {
  clearTimeout(timer);
  timer = 0;
  if (user?.role !== 'student') return;
  const body = payload();
  const s = JSON.stringify(body);
  if (s === sent) return;
  try {
    await api('PUT', 'progress', body);
    sent = s;
  } catch (e) { /* интернет жок: прогресс браузерде, кийинки өзгөрүүдө жөнөтүлөт */ }
}
progress.onChange(() => {
  if (user?.role !== 'student') return;
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
});
addEventListener('pagehide', () => {
  if (timer && user?.role === 'student') fetch('/api/progress', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) }).catch(() => {});
});

async function enter(u) {
  if (u?.role === 'student') {
    const { data } = await api('GET', 'progress');
    user = u;
    progress.mergeFrom(data, u.id);
    await push();
  }
  user = u;
  setFlag(!!u);
  listeners.forEach((fn) => fn(u));
}

/** Баракча ачылганда: мурун кирген болсо, сессияны калыбына келтирет. */
export async function restore() {
  if (!hasFlag()) return;
  try { await enter((await api('GET', 'me')).user); } catch (e) { /* сервер жок — коноктой иштейт */ }
}
export async function signIn(path, body) { await enter((await api('POST', path, body)).user); }
export async function signOut() {
  const student = user?.role === 'student';
  await push();
  // Прогресс серверге жетпесе, аны браузерден өчүрбөйбүз
  if (student && JSON.stringify(payload()) !== sent) throw new ApiError('not_saved');
  await api('POST', 'logout', {});
  user = null;
  setFlag(false);
  if (student) progress.reset(); // жалпы компьютерде кийинки окуучуга өтпөсүн; прогресс серверде сакталды
  location.hash = '#cabinet';
  location.reload();
}
