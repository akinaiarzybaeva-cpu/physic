import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authController } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, passwordSchema, registerSchema } from '../utils/schemas.js';

export function authRoutes(ctx) {
  const c = authController(ctx);
  const r = Router();
  // Паролду тандап табууга жол бербейт: бир IP'ден 15 мүнөттө 20 аракет
  const limiter = rateLimit({ windowMs: 15 * 60_000, limit: ctx.config.authRateLimit ?? 20, standardHeaders: 'draft-8', legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: 'too_many' }) });
  r.post('/register', limiter, validate(registerSchema), c.register);
  r.post('/login', limiter, validate(loginSchema), c.login);
  r.post('/admin-login', limiter, validate(loginSchema), c.adminLogin);
  r.post('/logout', c.logout);
  r.get('/me', ctx.auth.requireUser, c.me);
  r.patch('/password', limiter, ctx.auth.requireUser, validate(passwordSchema), c.changePassword);
  return r;
}
