import { Router } from 'express';
import { paymentController } from '../controllers/paymentController.js';

/** /api/payment/* — жөндөөлөр жана QR ачык; өз төлөмү: кирген колдонуучу же төлөм токени менен. */
export function paymentRoutes(ctx) {
  const c = paymentController(ctx);
  const r = Router();
  r.get('/settings', c.settings);
  r.get('/qr', c.qr);
  r.get('/me', c.payer, c.me);
  r.post('/me/receipt-sent', c.payer, c.receiptSent);
  return r;
}
