import { Router } from 'express';
import { paymentController } from '../controllers/paymentController.js';
import { validate } from '../middleware/validate.js';
import { tariffSchema } from '../utils/schemas.js';

/** /api/payment/* — жөндөөлөр жана QR ачык; өз төлөмү: кирген колдонуучу же төлөм токени менен. */
export function paymentRoutes(ctx) {
  const c = paymentController(ctx);
  const r = Router();
  r.get('/settings', c.settings);
  r.get('/qr', c.qr);
  r.get('/me', c.payer, c.me);
  r.patch('/me', c.payer, validate(tariffSchema), c.setTariff);
  r.post('/me/receipt-sent', c.payer, c.receiptSent);
  return r;
}
