/* /api/admin — администратор гана (сервер текшерет). */
import { api } from './http.js';

export const stats = () => api('GET', 'admin/stats');
export const users = async () => (await api('GET', 'admin/users')).users;
export const logs = async () => (await api('GET', 'admin/logs')).logs;
export const setAccess = (id, status) => api('PATCH', `admin/users/${id}/access`, { status });
export const setRole = (id, role) => api('PATCH', `admin/users/${id}/role`, { role });
export const resetPassword = async (id) => (await api('POST', `admin/users/${id}/reset-password`)).password;
