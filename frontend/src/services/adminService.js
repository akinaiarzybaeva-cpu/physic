/* /api/admin — администратор гана (сервер текшерет). */
import { api } from './http.js';

export const stats = () => api('GET', 'admin/stats');
export const users = async () => (await api('GET', 'admin/users')).users;
export const logs = async () => (await api('GET', 'admin/logs')).logs;
export const setAccess = (id, status) => api('PATCH', `admin/users/${id}/access`, { status });
export const setRole = (id, role) => api('PATCH', `admin/users/${id}/role`, { role });
export const setAiPlan = (id, plan) => api('PATCH', `admin/users/${id}/ai-plan`, { plan });
export const ai = () => api('GET', 'admin/ai');
export const saveAi = (settings) => api('PATCH', 'admin/ai', settings);
export const payments = () => api('GET', 'admin/payments');
export const setPayment = (id, status, reason = '') => api('PATCH', `admin/payments/${id}`, { status, reason });
export const paySettings = async () => (await api('GET', 'admin/payment-settings')).settings;
export const savePaySettings = async (s) => (await api('PATCH', 'admin/payment-settings', s)).settings;
export async function uploadQr(file) {
  const f = new FormData();
  f.set('file', file);
  return (await api('POST', 'admin/payment-settings/qr', f)).settings;
}
export const deleteQr = async () => (await api('DELETE', 'admin/payment-settings/qr')).settings;
export const resetPassword = async (id) => (await api('POST', `admin/users/${id}/reset-password`)).password;
