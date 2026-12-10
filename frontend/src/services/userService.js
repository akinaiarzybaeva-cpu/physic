/* /api/users — профиль жана сүрөт. */
import { api } from './http.js';

export const profile = () => api('GET', 'users/profile');
export const updateProfile = async (fields) => (await api('PATCH', 'users/profile', fields)).user;
export async function uploadAvatar(file) {
  const form = new FormData();
  form.set('file', file);
  return (await api('POST', 'users/avatar', form)).avatar_url;
}
