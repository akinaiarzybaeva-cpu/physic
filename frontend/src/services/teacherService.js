/* Мугалимдин кабинети: окуучулар, тапшырмалар, баалоо, материалдар. */
import { api, request } from './http.js';

export const students = async () => (await api('GET', 'teacher/students')).students;
export const tasks = () => api('GET', 'tasks');
export const task = async (id) => (await api('GET', `tasks/${id}`)).task;
export const createTask = (task) => api('POST', 'tasks', task);
export const deleteTask = (id) => api('DELETE', `tasks/${id}`);
export const submitTask = async (id, answers) => (await api('POST', `tasks/${id}/submit`, { answers })).points;
export const submissions = async (id) => (await api('GET', `tasks/${id}/submissions`)).submissions;
export const grade = (submissionId, points, comment) => api('PATCH', `submissions/${submissionId}`, { points, comment });

export const materials = async () => (await api('GET', 'materials')).materials;
export function createMaterial({ title, description, lesson, file }) {
  const form = new FormData();
  form.set('title', title);
  form.set('description', description);
  form.set('lesson', lesson ?? '');
  if (file) form.set('file', file);
  return api('POST', 'materials', form);
}
export const deleteMaterial = (id) => api('DELETE', `materials/${id}`);
/** Материалдын файлын жүктөп алат (токен менен, ошондуктан шилтеме эмес, blob). */
export async function downloadMaterial(id, name) {
  const blob = await (await request('GET', `materials/${id}/file`)).blob();
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name || 'file' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
