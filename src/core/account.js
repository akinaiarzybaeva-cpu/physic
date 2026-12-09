/* Аккаунт: Supabase Auth менен кирүү, катталуу, паролду калыбына келтирүү, профиль жана прогресстин синхрону.
   Аккаунтсуз сайт мурункудай эле иштейт: 1-сабак ачык, прогресс браузерде (localStorage) сакталат.
   Колдонуучунун ролу жана статусу маалымат базасынан гана окулат (profiles), браузер аларды өзгөртө албайт.
   Админ уруксат берсе же алса, Realtime аркылуу билип, баракча жаңырат. */
import * as progress from './progress.js';
import { LESSONS } from '../data/lessons.js';
import { hasAccess } from './access.js';
import { getClient, setRemember } from './supabase.js';
import { AppError } from './api.js';

let sb = null;
let user = null; // { id, email, first_name, last_name, avatar_url, role, status, access, created_at }
let session = null;
let recovering = false;
/** Каттагы шилтемеден кийинки билдирүү: 'confirmed' же 'link_failed' (кирүү бети көрсөтөт). */
export let notice = null;
export const takeNotice = () => { const n = notice; notice = null; return n; };
const listeners = new Set();

export const getUser = () => user;
export const isConfigured = () => !!sb;
export const isRecovering = () => recovering;
export const onUser = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
/** Кирген колдонуучунун токени (AI сервери үчүн). */
export const accessToken = () => session?.access_token ?? null;
/** Supabase кардары: кирген колдонуучунун атынан суроо берет, RLS анын укугун текшерет. */
export function db() {
  if (!sb) throw new AppError('not_configured');
  return sb;
}

/* ---------- корголгон файлдар үчүн cookie ---------- */
// Сервер /assets/p/ файлдарын ушул токен менен текшерет (import() суроосуна башка жол менен токен кошууга болбойт).
function setCookie(s) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = s ? `fz_at=${s.access_token}; Path=/; SameSite=Strict; Max-Age=${Math.max(60, (s.expires_at ?? 0) - Math.floor(Date.now() / 1000))}${secure}`
    : `fz_at=; Path=/; SameSite=Strict; Max-Age=0${secure}`;
}

/* ---------- профиль ---------- */
async function loadProfile(id) {
  const { data, error } = await sb.from('profiles').select('id, email, first_name, last_name, avatar_url, role, access_status, created_at, approved_at').eq('id', id).single();
  if (error) throw AppError.from(error);
  return { ...data, status: data.access_status, access: hasAccess({ role: data.role, status: data.access_status }) };
}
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
  const { error } = await sb.rpc('sync_progress', { p });
  if (!error) sent = s; // интернет жок: прогресс браузерде, кийинки өзгөрүүдө жөнөтүлөт
}
progress.onChange(() => {
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
});
addEventListener('pagehide', () => { if (timer && user) push(); });
/** Күтүп турган прогрессти азыр жөнөтөт (кабинет жыйынтыктарды көрсөтүүдөн мурун). */
export const flush = () => push().catch(() => {});

/* ---------- абал ---------- */
let channel = null;
function watchAccess() {
  channel?.unsubscribe();
  channel = null;
  if (!user) return;
  // Админ уруксат берсе, токтотсо же ролду алмаштырса — баракча дароо жаңырат (жабык мазмун калбайт)
  channel = sb.channel(`profile-${user.id}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` }, ({ new: p }) => {
      if (!sameAccess(user, { role: p.role, status: p.access_status })) location.reload();
    })
    .subscribe();
}
// Realtime иштебесе да: баракчага кайтканда укук кайра текшерилет
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !user) return;
  try { if (!sameAccess(user, await loadProfile(user.id))) location.reload(); } catch (e) { /* интернет жок */ }
});

async function enter(s) {
  session = s;
  setCookie(s);
  if (!s) {
    user = null;
  } else if (user?.id !== s.user.id) {
    const p = await loadProfile(s.user.id);
    const { data } = await sb.from('user_state').select('data').eq('user_id', s.user.id).maybeSingle();
    user = p;
    progress.mergeFrom(data?.data ?? {}, p.id);
    await push();
  }
  watchAccess();
  listeners.forEach((fn) => fn(user));
}

let ready;
/** Баракча ачылганда бир жолу: сессияны калыбына келтирет. Маршрутизатор муну күтөт. */
export function restore() {
  ready ??= (async () => {
    sb = await getClient();
    if (!sb) return;
    const url = new URL(location.href);
    const fromMail = url.searchParams.get('auth');
    sb.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') { recovering = true; location.hash = '#reset'; }
      if (event === 'TOKEN_REFRESHED') { session = s; setCookie(s); }
      if (event === 'SIGNED_OUT' && user) location.reload();
    });
    const { data } = await sb.auth.getSession(); // ?code= болсо, адегенде аны сессияга алмаштырат
    if (fromMail) {
      url.searchParams.delete('auth');
      url.searchParams.delete('code');
      const ok = !!data.session;
      if (fromMail === 'recovery') recovering = ok;
      notice = fromMail === 'recovery' ? (ok ? null : 'link_failed') : (ok ? null : 'confirmed');
      history.replaceState(null, '', url.pathname + url.search + (fromMail === 'recovery' ? (ok ? '#reset' : '#forgot') : ok ? '#account' : '#login'));
    }
    try { await enter(data.session); } catch (e) { console.error(e); await enter(null); }
  })();
  return ready;
}

/* ---------- аракеттер ---------- */
const redirect = (kind) => `${location.origin}/?auth=${kind}`;

/** Катталуу. Supabase ырастоо катын жөнөтөт. Email бош эмес болсо — 'email_taken'. */
export async function signUp({ first_name, last_name, email, password }) {
  const { data, error } = await db().auth.signUp({ email, password, options: { data: { first_name, last_name }, emailRedirectTo: redirect('confirm') } });
  if (error) throw AppError.from(error);
  // Ырастоо күйүк болсо, бар email үчүн Supabase ката бербейт, identities бош келет
  if (data.user && !data.user.identities?.length) throw new AppError('email_taken');
  if (data.session) await enter(data.session);
  return { confirm: !data.session };
}
export async function signIn({ email, password, remember }) {
  setRemember(remember);
  const { data, error } = await db().auth.signInWithPassword({ email, password });
  if (error) throw AppError.from(error);
  await enter(data.session);
}
export async function sendReset(email) {
  const { error } = await db().auth.resetPasswordForEmail(email, { redirectTo: redirect('recovery') });
  if (error) throw AppError.from(error);
}
export async function setNewPassword(password) {
  const { error } = await db().auth.updateUser({ password });
  if (error) throw AppError.from(error);
  recovering = false;
}
export async function updateProfile(fields) {
  const { error } = await db().from('profiles').update(fields).eq('id', user.id);
  if (error) throw AppError.from(error);
  Object.assign(user, fields);
  listeners.forEach((fn) => fn(user));
}
/** Профилдин сүрөтү: avatars/<user_id>/avatar.<ext> (RLS: өз папкасына гана). */
export async function uploadAvatar(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new AppError('bad_image');
  if (file.size > 2 * 1024 * 1024) throw new AppError('too_big');
  const path = `${user.id}/avatar.${file.type.split('/')[1]}`;
  const { error } = await db().storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw AppError.from(error);
  const url = `${sb.storage.from('avatars').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  await updateProfile({ avatar_url: url });
}
export async function signOut() {
  await push();
  // Прогресс серверге жетпесе, аны браузерден өчүрбөйбүз
  if (JSON.stringify(payload()) !== sent) throw new AppError('not_saved');
  user = null; // SIGNED_OUT окуясы экинчи жолу жаңыртпасын
  await sb.auth.signOut();
  setCookie(null);
  progress.reset(); // жалпы компьютерде кийинки окуучуга өтпөсүн; прогресс серверде сакталды
  location.hash = '#login';
  location.reload();
}
