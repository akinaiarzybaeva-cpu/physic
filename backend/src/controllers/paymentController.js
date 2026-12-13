/* Төлөм (колдонуучунун тарабы): жөндөөлөр, QR сүрөтү, өз төлөмү, тарифти тандоо, «чекти жөнөттүм».
   Каттоодон кийин колдонуучу админ кабыл алмайынча сайтка кире албайт (кадимки сессия берилбейт). Төлөм баракчасы үчүн
   ага өзүнчө «төлөм токени» берилет (utils/jwt.js, scope: 'pay'): ал /api/payment/me маршруттарында гана иштейт.
   «Чекти жөнөттүм» статусу сайтты ачпайт — төлөмдү админ гана тастыктайт (adminController.setPayment). */
import * as users from '../models/userModel.js';
import { fail } from '../utils/httpError.js';
import { verifyToken } from '../utils/jwt.js';
import { sendFile } from '../services/fileService.js';
import { createPayment, findPayment, getPaymentSettings, OPEN, pickTariff, publicPayment, publicSettings } from '../services/paymentService.js';

export function paymentController({ db, config }) {
  /** Ким төлөйт: кадимки сессия (кирген колдонуучу) же X-Payment-Token (уруксат күткөн колдонуучу). */
  async function payer(req, res, next) {
    if (req.user) { req.payer = req.user; return next(); }
    const t = /^[\w.-]{20,4096}$/.exec(req.headers['x-payment-token'] ?? '')?.[0];
    const p = t && verifyToken(t, config);
    const u = p?.scope === 'pay' ? await users.findById(db, p.sub).catch(() => null) : null;
    if (!u || u.token_version !== p.tv) fail(401, req.headers['x-payment-token'] ? 'session_expired' : 'need_login');
    if (u.access_status === 'blocked' || u.access_status === 'rejected') fail(403, `account_${u.access_status}`);
    req.payer = u;
    next();
  }

  /** Төлөм жазуусу: уруксат күткөн окуучуда жок болсо (мурда катталган) түзүлөт. Мугалим/админ төлөбөйт. */
  async function paymentOf(u, s) {
    if (u.role !== 'user') return null;
    const p = await findPayment(db, u.id);
    if (p || u.access_status !== 'pending') return p;
    return createPayment(db, s, u.id, null);
  }

  async function reply(res, u, s) {
    const p = await paymentOf(u, s);
    res.json({
      payment: publicPayment(p, s),
      user: { first_name: u.first_name, last_name: u.last_name, email: u.email, status: u.access_status },
      settings: publicSettings(s),
    });
  }

  return {
    payer,
    async settings(req, res) {
      res.json(publicSettings(await getPaymentSettings(db)));
    },
    /** QR сүрөтү ачык: аны катталган ар бир адам көрүшү керек. ?v= сүрөт алмашканда өзгөрөт. */
    async qr(req, res) {
      const s = await getPaymentSettings(db);
      const f = s.qr ? (await db.query("select name, mime, size, data from files where id = $1 and kind = 'payment_qr'", [s.qr])).rows[0] : null;
      sendFile(res, f, { cache: 'public, max-age=300' });
    },
    async me(req, res) {
      await reply(res, req.payer, await getPaymentSettings(db));
    },
    /** Тарифти алмаштыруу: төлөм текшериле элек болсо гана. Сумма жаңы тарифтин баасына алмашат. */
    async setTariff(req, res) {
      const s = await getPaymentSettings(db);
      const p = await paymentOf(req.payer, s) ?? fail(404, 'not_found');
      if (!OPEN.includes(p.status)) fail(409, 'payment_locked');
      const tariff = pickTariff(s, req.body.tariff);
      if (tariff !== req.body.tariff) fail(400, 'bad_input');
      await db.query("update payments set tariff = $2, amount = $3, status = case when status = 'rejected' then 'awaiting' else status end, updated_at = now() where user_id = $1",
        [p.user_id, tariff, s.tariffs[tariff].price]);
      await reply(res, req.payer, s);
    },
    /** Колдонуучу WhatsApp'ты ачты — «Чек жөнөтүлдү». Сайт ачылбайт: аны админ гана тастыктайт. */
    async receiptSent(req, res) {
      const s = await getPaymentSettings(db);
      const p = await paymentOf(req.payer, s) ?? fail(404, 'not_found');
      if (!OPEN.includes(p.status)) fail(409, 'payment_locked');
      // Сумма ушул учурдагы баага жаңырат (админ бааны алмаштырган болсо)
      await db.query("update payments set status = 'receipt_sent', amount = $2, reason = '', receipt_sent_at = now(), updated_at = now() where user_id = $1",
        [p.user_id, s.tariffs[p.tariff].price]);
      await reply(res, req.payer, s);
    },
  };
}
