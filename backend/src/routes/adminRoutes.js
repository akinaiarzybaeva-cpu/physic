import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { validate } from '../middleware/validate.js';
import { accessSchema, aiPlanSchema, aiSettingsSchema, idParam, paymentSettingsSchema, paymentStatusSchema, roleSchema } from '../utils/schemas.js';
import { upload } from '../services/fileService.js';

/** /api/admin/* — администратор гана. */
export function adminRoutes(ctx) {
  const c = adminController(ctx);
  const r = Router();
  r.use(ctx.auth.requireRole('admin'));
  const id = validate(idParam, 'params');
  r.get('/stats', c.stats);
  r.get('/users', c.users);
  r.get('/logs', c.logs);
  r.patch('/users/:id/access', id, validate(accessSchema), c.setAccess);
  r.patch('/users/:id/role', id, validate(roleSchema), c.setRole);
  r.post('/users/:id/reset-password', id, c.resetPassword);
  r.get('/ai', c.ai);
  r.patch('/ai', validate(aiSettingsSchema), c.saveAi);
  r.patch('/users/:id/ai-plan', id, validate(aiPlanSchema), c.setAiPlan);
  r.get('/payments', c.payments);
  r.patch('/payments/:id', id, validate(paymentStatusSchema), c.setPayment);
  r.get('/payment-settings', c.paymentSettings);
  r.patch('/payment-settings', validate(paymentSettingsSchema), c.savePaymentSettings);
  r.post('/payment-settings/qr', upload(3), c.uploadQr);
  r.delete('/payment-settings/qr', c.deleteQr);
  return r;
}
