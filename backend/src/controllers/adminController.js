/* Администратордун панели: статистика, колдонуучулар, уруксат берүү/чектөө, ролдор, паролду калыбына келтирүү, журнал.
   Эрежелер: админ өзүн жана башка админдерди өзгөртө албайт; админ ролун API бербейт (npm run make-admin гана).
   Ар бир аракет admin_logs таблицасына жазылат. */
import * as users from '../models/userModel.js';
import { hashPassword, tempPassword } from '../utils/password.js';
import { fail } from '../utils/httpError.js';
import { getAiSettings, saveAiSettings } from '../services/aiSettings.js';
import { findPayment, getPaymentSettings, savePaymentSettings } from '../services/paymentService.js';
import { saveFile, sniffImage } from '../services/fileService.js';

export function adminController({ db, config, notify, ai }) {
  /** Өзгөртүүгө боло турган колдонуучу (өзү эмес, админ эмес). */
  async function target(req) {
    if (req.params.id === req.user.id) fail(403, 'self');
    const u = await users.findById(db, req.params.id) ?? fail(404, 'not_found');
    if (u.role === 'admin') fail(403, 'forbidden');
    return u;
  }
  const log = (q, req, action) => q.query('insert into admin_logs (admin_id, target_user_id, action) values ($1, $2, $3)', [req.user.id, req.params.id, action]);

  return {
    async stats(req, res) {
      const r = await db.query(`select count(*)::int as total,
          count(*) filter (where role = 'user' and access_status = 'pending')::int as pending,
          count(*) filter (where role = 'user' and access_status = 'approved')::int as approved,
          count(*) filter (where role = 'user' and access_status = 'rejected')::int as rejected,
          count(*) filter (where role = 'user' and access_status = 'blocked')::int as blocked,
          count(*) filter (where role = 'teacher')::int as teachers,
          count(*) filter (where role = 'admin')::int as admins
        from users`);
      res.json(r.rows[0]);
    },
    /** Колдонуучулар + алардын тарифи жана төлөмүнүн абалы (окуучуларда гана; мугалим жана админ төлөбөйт — null). */
    async users(req, res) {
      const [list, pays] = await Promise.all([users.list(db), db.query("select p.user_id, p.tariff, p.status, p.waived from payments p join users u on u.id = p.user_id where u.role = 'user'")]);
      const byId = new Map(pays.rows.map((p) => [p.user_id, p]));
      res.json({ users: list.map((u) => ({ ...u, tariff: byId.get(u.id)?.tariff ?? null, payment_status: byId.get(u.id)?.status ?? null, payment_waived: !!byId.get(u.id)?.waived })) });
    },
    async logs(req, res) {
      const r = await db.query(`select l.id, l.action, l.created_at, l.admin_id, l.target_user_id,
          trim(a.first_name || ' ' || a.last_name) as admin_name, trim(t.first_name || ' ' || t.last_name) as target_name
        from admin_logs l left join users a on a.id = l.admin_id left join users t on t.id = l.target_user_id
        order by l.created_at desc limit 50`);
      res.json({ logs: r.rows });
    },
    /** Колдонуучунун статусу: approved (кабыл алуу / кайра уруксат), rejected (четке кагуу), blocked (бөгөттөө), pending. */
    async setAccess(req, res) {
      const u = await target(req);
      const { status } = req.body;
      const out = await db.tx(async (q) => {
        // Төлөмсүз уруксат: окуучунун төлөмү «күтүлүүдө» бойдон калбасын — тастыкталган жана waived (админ өзү берген) деп белгиленет
        if (status === 'approved' && u.role === 'user') {
          await q.query(`update payments set status = 'confirmed', waived = true, reason = '', reviewed_by = $2, reviewed_at = now(), updated_at = now()
            where user_id = $1 and status <> 'confirmed'`, [u.id, req.user.id]);
        }
        const r = await q.query(`update users set access_status = $2,
            approved_at = case when $2 = 'approved' then now() else approved_at end,
            approved_by = case when $2 = 'approved' then $3::uuid else approved_by end,
            updated_at = now()
          where id = $1 returning *`, [u.id, status, req.user.id]);
        await log(q, req, `status:${status}`);
        return r.rows[0];
      });
      if (u.access_status !== status) notify?.decision(out, status);
      res.json({ user: users.publicUser(out) });
    },
    /** Мугалим дайындоо же кайра окуучу кылуу. Мугалимге уруксат автоматтык түрдө берилет. */
    async setRole(req, res) {
      const u = await target(req);
      const { role } = req.body;
      const out = await db.tx(async (q) => {
        const r = await q.query(`update users set role = $2,
            access_status = case when $2 = 'teacher' then 'approved' else access_status end,
            approved_at = case when $2 = 'teacher' and access_status <> 'approved' then now() else approved_at end,
            approved_by = case when $2 = 'teacher' and access_status <> 'approved' then $3::uuid else approved_by end,
            updated_at = now()
          where id = $1 returning *`, [u.id, role, req.user.id]);
        await log(q, req, `role:${role}`);
        return r.rows[0];
      });
      res.json({ user: users.publicUser(out) });
    },
    /** AI: жөндөөлөр, провайдер жана колдонуу статистикасы (суроолордун тексти сакталбайт — саны гана). */
    async ai(req, res) {
      const [settings, totals, byMode, top] = await Promise.all([
        getAiSettings(db, config),
        db.query(`select count(*) filter (where created_at >= current_date)::int as today,
            count(*) filter (where created_at >= now() - interval '7 days')::int as week,
            count(*)::int as total,
            count(*) filter (where not ok and created_at >= now() - interval '7 days')::int as failed_week,
            count(distinct user_id) filter (where created_at >= now() - interval '7 days')::int as users_week
          from ai_events`),
        db.query(`select mode, count(*)::int as n from ai_events where created_at >= now() - interval '7 days' group by mode order by n desc`),
        db.query(`select u.id, trim(u.first_name || ' ' || u.last_name) as name, u.email, u.role, u.ai_plan,
            count(*)::int as week, count(*) filter (where e.created_at >= current_date)::int as today, max(e.created_at) as last_at
          from ai_events e join users u on u.id = e.user_id
          where e.created_at >= now() - interval '7 days'
          group by u.id order by week desc limit 30`),
      ]);
      res.json({ ready: ai.ready, provider: ai.provider, model: ai.model, settings, stats: { ...totals.rows[0], byMode: byMode.rows }, users: top.rows });
    },
    async saveAi(req, res) {
      const settings = await saveAiSettings(db, config, req.body, req.user.id);
      await db.query('insert into admin_logs (admin_id, target_user_id, action) values ($1, null, $2)', [req.user.id, `ai:settings ${settings.enabled ? 'on' : 'off'}`]);
      res.json({ settings });
    },
    /** Төлөмдөр: акыркылары жогоруда, текшерүүнү күткөндөрү (чек жөнөтүлдү, текшерилүүдө) биринчи. */
    async payments(req, res) {
      const r = await db.query(`select p.user_id as id, p.tariff, p.amount, p.status, p.waived, p.reason, p.receipt_sent_at, p.reviewed_at, p.updated_at,
          u.first_name, u.last_name, u.email, u.phone, u.access_status, u.created_at
        from payments p join users u on u.id = p.user_id
        where u.role = 'user'
        order by case p.status when 'receipt_sent' then 0 when 'reviewing' then 1 when 'awaiting' then 2 else 3 end, p.updated_at desc limit 500`);
      const s = await getPaymentSettings(db);
      res.json({ payments: r.rows, currency: s.currency });
    },
    /** Админ төлөмдү текшерет: reviewing → confirmed (аккаунт ачылат, STANDARD тарифи активдүү) же rejected (себеби окуучуга көрүнөт).
        AI мугалимдин планы (ai_plan) өзгөрбөйт: аны админ «Колдонуучулар» бөлүмүнөн өзүнчө берет. */
    async setPayment(req, res) {
      const u = await target(req);
      const { status, reason } = req.body;
      const p = await findPayment(db, u.id) ?? fail(404, 'not_found');
      if (status === 'confirmed' && u.access_status === 'blocked') fail(409, 'user_blocked');
      // Тастыкталган төлөм өзгөрбөйт: болбосо төлөм «четке кагылды», бирок аккаунт ачык бойдон калат.
      // Жасалма чек кийин билинсе, админ колдонуучуну бөгөттөйт (setAccess → blocked).
      if (p.status === 'confirmed') fail(409, 'payment_locked');
      await db.tx(async (q) => {
        await q.query(`update payments set status = $2, reason = $3, waived = false, reviewed_by = $4, reviewed_at = now(), updated_at = now() where user_id = $1`,
          [u.id, status, status === 'rejected' ? reason : '', req.user.id]);
        if (status === 'confirmed') {
          await q.query("update users set access_status = 'approved', approved_at = coalesce(approved_at, now()), updated_at = now() where id = $1", [u.id]);
        }
        await log(q, req, `payment:${status}`);
      });
      res.json({ payment: await findPayment(db, u.id), user: users.publicUser(await users.findById(db, u.id)) });
    },
    async paymentSettings(req, res) {
      res.json({ settings: await getPaymentSettings(db) });
    },
    async savePaymentSettings(req, res) {
      const settings = await savePaymentSettings(db, req.body, req.user.id);
      await db.query('insert into admin_logs (admin_id, target_user_id, action) values ($1, null, $2)', [req.user.id, 'payment:settings']);
      res.json({ settings });
    },
    /** QR коддун сүрөтү: PNG/JPEG/WebP (файлдын башынан текшерилет), эскиси өчөт. */
    async uploadQr(req, res) {
      const f = req.file ?? fail(400, 'bad_image');
      const mime = sniffImage(f.buffer);
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(mime)) fail(400, 'bad_image');
      const old = (await getPaymentSettings(db)).qr;
      const id = await db.tx(async (q) => saveFile(q, { ownerId: req.user.id, kind: 'payment_qr', file: f, mime }));
      const settings = await savePaymentSettings(db, { qr: id }, req.user.id);
      if (old) await db.query("delete from files where id = $1 and kind = 'payment_qr'", [old]);
      await db.query('insert into admin_logs (admin_id, target_user_id, action) values ($1, null, $2)', [req.user.id, 'payment:qr']);
      res.json({ settings });
    },
    async deleteQr(req, res) {
      const old = (await getPaymentSettings(db)).qr;
      const settings = await savePaymentSettings(db, { qr: null }, req.user.id);
      if (old) await db.query("delete from files where id = $1 and kind = 'payment_qr'", [old]);
      res.json({ settings });
    },
    /** Колдонуучунун AI тарифи: free же pro. */
    async setAiPlan(req, res) {
      const u = await target(req);
      const out = await db.tx(async (q) => {
        const r = await q.query('update users set ai_plan = $2, updated_at = now() where id = $1 returning *', [u.id, req.body.plan]);
        await log(q, req, `ai_plan:${req.body.plan}`);
        return r.rows[0];
      });
      res.json({ user: users.publicUser(out) });
    },
    /** Окуучу паролун унутса: убактылуу пароль бир жолу көрсөтүлөт, анын эски сессиялары жабылат. */
    async resetPassword(req, res) {
      const u = await target(req);
      const password = tempPassword();
      const hash = await hashPassword(password, config.bcryptRounds);
      await db.tx(async (q) => {
        await users.setPassword(q, u.id, hash);
        await log(q, req, 'password:reset');
      });
      res.json({ password });
    },
  };
}
