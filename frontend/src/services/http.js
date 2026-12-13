/* Backend менен байланыш (REST API). Дареги .env'деги VITE_API_URL'ден; бош болсо — ушул эле домендеги /api
   (production'до backend сайтты өзү берет, иштеп чыгууда vite.config.js /api'ни localhost:5000'ге багыттайт).
   Кирген колдонуучунун JWT токени ар бир суроого Authorization: Bearer болуп кошулат. */
import { AppError } from '../core/api.js';

export const API_URL = (import.meta.env?.VITE_API_URL || '/api').replace(/\/+$/, '');

/* ---------- токен ---------- */
// «Мени эстеп кал» белгиленсе localStorage (браузер жабылса да калат), болбосо sessionStorage (ушул өтмөк жабылганча)
const KEY = 'fizoyun-token';
export function getToken() {
  try { return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY); } catch (e) { return null; }
}
export function setToken(token, remember = true) {
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(KEY, token);
  } catch (e) { /* жеке режим: токен ушул баракта гана */ }
}

/** API'деги файлдын толук дареги (мис. профилдин сүрөтү: 'files/<id>'). */
export const fileUrl = (path) => (path ? `${API_URL}/${path}` : null);

/**
 * Суроо. body: объект (JSON) же FormData (файл). Ката болсо AppError (коду серверден, тексти core/api.js'те).
 * Кайтарат: Response (агым үчүн) — json() үчүн api() колдон.
 */
export async function request(method, path, body, { signal, headers = {} } = {}) {
  const token = getToken();
  const form = typeof FormData !== 'undefined' && body instanceof FormData;
  let res;
  try {
    res = await fetch(`${API_URL}/${path.replace(/^\/+/, '')}`, {
      method,
      headers: { ...(body && !form ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: form ? body : body ? JSON.stringify(body) : undefined,
      credentials: 'include', // корголгон сабак файлдары үчүн httpOnly cookie
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new AppError('offline');
  }
  const json = (res.headers.get('content-type') ?? '').startsWith('application/json');
  if (!res.ok) {
    const err = json ? await res.json().catch(() => ({})) : {};
    // Сессиянын мөөнөтү бүттү же пароль башка жерде алмашты: токенди өчүрүп, кайра кирүүнү сурайбыз
    // Админ аккаунтту бөгөттөсө же уруксатты алса (account_*), себеби кирүү бетинде көрсөтүлөт
    if (res.status === 401 && token && /^(session_expired|account_(pending|rejected|blocked))$/.test(err.error)) {
      setToken(null);
      try { sessionStorage.setItem('fizoyun-logout-reason', err.error); } catch (e) { /* жеке режим */ }
      dispatchEvent(new Event('fizoyun:logout'));
    }
    throw new AppError(err.error ?? (res.status >= 500 || !json ? 'offline' : 'unknown'), err);
  }
  return res;
}
export async function api(method, path, body, opts) {
  const res = await request(method, path, body, opts);
  return res.status === 204 ? null : res.json();
}
