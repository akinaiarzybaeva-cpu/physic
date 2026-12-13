import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { aiController } from '../controllers/aiController.js';
import { validate } from '../middleware/validate.js';
import { aiQuizSchema, aiSchema } from '../utils/schemas.js';

/** /api/ai — AI мугалим. Суроолор кирген жана кабыл алынган колдонуучулар үчүн; бир колдонуучуга мүнөтүнө 10 суроо. */
export function aiRoutes(ctx) {
  const c = aiController(ctx);
  const r = Router();
  const perUser = rateLimit({
    windowMs: 60_000, limit: ctx.config.aiRateLimit ?? 10, standardHeaders: 'draft-8', legacyHeaders: false,
    keyGenerator: (req) => `ai:${req.user.id}`,
    handler: (req, res) => res.status(429).json({ error: 'ai_slow_down' }),
  });
  r.get('/', c.status);
  r.post('/', ctx.auth.requireAccess, perUser, validate(aiSchema), c.ask);
  r.post('/quiz', ctx.auth.requireAccess, perUser, validate(aiQuizSchema), c.quiz);
  return r;
}
