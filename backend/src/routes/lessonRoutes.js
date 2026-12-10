import { Router } from 'express';
import { lessonController } from '../controllers/lessonController.js';
import { validate } from '../middleware/validate.js';
import { lessonParam, lessonsQuery } from '../utils/schemas.js';

/** /api/topics, /api/lessons — баарына ачык (кирген колдонуучуга өз абалы кошо). */
export function lessonRoutes(ctx) {
  const c = lessonController(ctx);
  const r = Router();
  r.get('/topics', c.topics);
  r.get('/lessons', validate(lessonsQuery, 'query'), c.list);
  r.get('/lessons/:id', validate(lessonParam, 'params'), c.one);
  return r;
}
