import { Router } from 'express';
import { progressController } from '../controllers/progressController.js';
import { validate } from '../middleware/validate.js';
import { gameSchema, progressSchema, quizSchema } from '../utils/schemas.js';

/** /api/progress, /api/quizzes, /api/games — кирген колдонуучу гана. */
export function progressRoutes(ctx) {
  const c = progressController(ctx);
  const r = Router();
  const { requireUser } = ctx.auth;
  r.get('/progress', requireUser, c.get);
  r.post('/progress', requireUser, validate(progressSchema), c.sync);
  r.get('/progress/results', requireUser, c.results);
  r.post('/quizzes/submit', requireUser, validate(quizSchema), c.quiz);
  r.post('/games/submit', requireUser, validate(gameSchema), c.game);
  return r;
}
