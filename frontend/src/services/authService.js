/* /api/auth: каттоо, кирүү, чыгуу, өзүм жөнүндө, пароль. */
import { api, setToken } from './http.js';

/** Каттоо токен бербейт: өтүнүч администраторго жөнөтүлөт. Кайтарат: { status: 'pending', user }. */
export const register = ({ first_name, last_name, email, phone, password, tariff }) => api('POST', 'auth/register', { first_name, last_name, email, phone, password, tariff });
export async function login({ email, password, remember = true }) {
  const r = await api('POST', 'auth/login', { email, password, remember });
  setToken(r.token, remember);
  return r.user;
}
/** Админдин өзүнчө кирүүсү: сервер админ эмес адамга токен бербейт (not_admin). */
export async function adminLogin({ email, password, remember = true }) {
  const r = await api('POST', 'auth/admin-login', { email, password, remember });
  setToken(r.token, remember);
  return r.user;
}
export async function logout() {
  await api('POST', 'auth/logout').catch(() => {}); // cookie өчөт; сервер жок болсо да браузерден чыгабыз
  setToken(null);
}
export const me = async () => (await api('GET', 'auth/me')).user;
export async function changePassword(current_password, password) {
  const r = await api('PATCH', 'auth/password', { current_password, password });
  setToken(r.token, true);
}
