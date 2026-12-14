import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { authController } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, passwordSchema, registerSchema } from '../utils/schemas.js';

export function authRoutes(ctx) {
  const c = authController(ctx);
  const r = Router();
  // Чектер. Мектепте бүт класс бир IP аркылуу чыгат, ошондуктан:
  //  - ийгиликтүү кирүү эсептелбейт (skipSuccessfulRequests), туура эмес пароль гана эсептелет;
  //  - бир аккаунтка (IP + email) 15 мүнөттө 10 туура эмес аракет — паролду тандап табууга жол бербейт;
  //  - бир IP'ден 15 мүнөттө 100 туура эмес аракет (ар кандай email'дерге) — жалпы чабуулга каршы;
  //  - каттоо: бир IP'ден 15 мүнөттө 60 (класс бирден катталса да жетет).
  const lim = (limit, extra = {}) => rateLimit({ windowMs: 15 * 60_000, limit, standardHeaders: 'draft-8', legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: 'too_many' }), ...extra });
  const k = ctx.config.authRateLimit; // тесттерде чоң маани
  const ip = (req) => ipKeyGenerator(req.ip ?? '');
  const perAccount = lim(k ?? 10, { skipSuccessfulRequests: true, keyGenerator: (req) => `${ip(req)}|${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 254)}` });
  const perIp = lim(k ?? 100, { skipSuccessfulRequests: true });
  const register = lim(k ?? 60);
  const password = lim(k ?? 10, { keyGenerator: (req) => `pw|${req.user?.id ?? ip(req)}` });
  r.post('/register', register, validate(registerSchema), c.register);
  r.post('/login', perIp, perAccount, validate(loginSchema), c.login);
  r.post('/admin-login', perIp, perAccount, validate(loginSchema), c.adminLogin);
  r.post('/logout', c.logout);
  r.get('/me', ctx.auth.requireUser, c.me);
  r.patch('/password', ctx.auth.requireUser, password, validate(passwordSchema), c.changePassword);
  return r;
}
