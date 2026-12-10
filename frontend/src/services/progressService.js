/* /api/progress, /api/quizzes, /api/games — прогресс, тесттердин жана оюндардын жыйынтыгы. */
import { api } from './http.js';

export const getProgress = () => api('GET', 'progress');
export const syncProgress = (snapshot) => api('POST', 'progress', snapshot);
export const submitQuiz = (lesson, correct, total) => api('POST', 'quizzes/submit', { lesson, correct, total });
export const submitGame = (game, score) => api('POST', 'games/submit', { game, score });
export const myResults = () => api('GET', 'progress/results');
export const resultsOf = async (userId) => (await api('GET', `users/${userId}/results`)).results;
export const leaderboard = () => api('GET', 'leaderboard');
