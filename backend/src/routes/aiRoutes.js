import { Router } from 'express';
import { aiController } from '../controllers/aiController.js';
import { validate } from '../middleware/validate.js';
import { aiSchema } from '../utils/schemas.js';

export function aiRoutes(ctx) {
  const c = aiController(ctx);
  const r = Router();
  r.get('/', c.status);
  r.post('/', ctx.auth.requireAccess, validate(aiSchema), c.ask);
  return r;
}
