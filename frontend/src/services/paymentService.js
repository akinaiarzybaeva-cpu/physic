/* /api/payment — төлөм. Уруксат күткөн окуучу сайтка кире албайт, ошондуктан төлөм баракчасы үчүн сервер ага
   өзүнчө «төлөм токенин» берет (каттоодо жана кирүүгө аракет кылганда). Ал X-Payment-Token менен /api/payment/me'ге гана жөнөтүлөт:
   сабактарды, оюндарды ж.б. ачпайт. Кирген колдонуучу кадимки сессиясы менен эле колдонот. */
import { api, fileUrl, getToken } from './http.js';

const KEY = 'fizoyun-pay';
export function payToken() {
  try { return localStorage.getItem(KEY); } catch (e) { return null; }
}
export function setPayToken(token) {
  try { if (token) localStorage.setItem(KEY, token); else localStorage.removeItem(KEY); } catch (e) { /* жеке режим */ }
}

const headers = () => (!getToken() && payToken() ? { 'X-Payment-Token': payToken() } : {});
/** Ачык: WhatsApp номери, түшүндүрмө, валюта, QR дареги, ачык тарифтер жана баалары. */
export const settings = () => api('GET', 'payment/settings');
/** { payment, user, settings } */
export const me = () => api('GET', 'payment/me', null, { headers: headers() });
export const setTariff = (tariff) => api('PATCH', 'payment/me', { tariff }, { headers: headers() });
export const receiptSent = () => api('POST', 'payment/me/receipt-sent', null, { headers: headers() });
export const qrUrl = (path) => fileUrl(path);
/** Демейки QR (O!Деньги / ELQR): frontend/public/payment-qr.png. Админ панелден жаңысы жүктөлсө, ошол көрсөтүлөт. */
export const DEFAULT_QR = `${import.meta.env?.BASE_URL ?? '/'}payment-qr.png`;
export const canUse = () => !!(getToken() || payToken());
