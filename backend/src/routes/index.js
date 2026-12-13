/* Бардык API маршруттары: /api/... */
import { Router } from 'express';
import { authRoutes } from './authRoutes.js';
import { lessonRoutes } from './lessonRoutes.js';
import { progressRoutes } from './progressRoutes.js';
import { userRoutes } from './userRoutes.js';
import { teacherRoutes } from './teacherRoutes.js';
import { adminRoutes } from './adminRoutes.js';
import { aiRoutes } from './aiRoutes.js';
import { paymentRoutes } from './paymentRoutes.js';

export function apiRoutes(ctx) {
  const r = Router();
  r.get('/health', async (req, res) => {
    const db = await ctx.db.query('select 1').then(() => true, () => false);
    res.status(db ? 200 : 503).json({ ok: db, db, ai: ctx.ai.ready });
  });
  r.use(ctx.auth.authenticate);
  r.use('/auth', authRoutes(ctx));
  r.use(lessonRoutes(ctx));
  r.use(progressRoutes(ctx));
  r.use(userRoutes(ctx));
  r.use(teacherRoutes(ctx));
  r.use('/admin', adminRoutes(ctx));
  r.use('/ai', aiRoutes(ctx));
  r.use('/payment', paymentRoutes(ctx));
  return r;
}
