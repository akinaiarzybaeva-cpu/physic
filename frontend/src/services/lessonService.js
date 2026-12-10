/* /api/topics, /api/lessons — окуу планы серверден (ар бир сабакта ушул колдонуучу үчүн locked белгиси). */
import { api } from './http.js';

export const topics = async () => (await api('GET', 'topics')).topics;
export const lessons = async (topic) => (await api('GET', topic ? `lessons?topic=${topic}` : 'lessons')).lessons;
export const lesson = async (id) => (await api('GET', `lessons/${id}`)).lesson;
