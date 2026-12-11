/* Администратордун панели: статистика, колдонуучулар, уруксат берүү/чектөө, ролдор, паролду калыбына келтирүү, журнал.
   Эрежелер: админ өзүн жана башка админдерди өзгөртө албайт; админ ролун API бербейт (npm run make-admin гана).
   Ар бир аракет admin_logs таблицасына жазылат. */
import * as users from '../models/userModel.js';
import { hashPassword, tempPassword } from '../utils/password.js';
import { fail } from '../utils/httpError.js';

export function adminController({ db, config, notify }) {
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
    async users(req, res) {
      res.json({ users: await users.list(db) });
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
