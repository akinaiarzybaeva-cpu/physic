/* users таблицасы. Сырткы дүйнөгө password_hash жана token_version эч качан чыкпайт: publicUser() аркылуу гана. */

const COLS = 'id, email, phone, telegram_chat_id, password_hash, first_name, last_name, role, access_status, ai_plan, token_version, avatar_file, created_at, approved_at, last_login_at';

/** Браузерге берилүүчү профиль. */
export function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, email: u.email, phone: u.phone ?? null, first_name: u.first_name, last_name: u.last_name, role: u.role, status: u.access_status,
    access: u.role === 'teacher' || u.role === 'admin' || u.access_status === 'approved',
    ai_plan: u.role === 'teacher' || u.role === 'admin' || u.ai_plan === 'pro' ? 'pro' : 'free',
    avatar_url: u.avatar_file ? `files/${u.avatar_file}` : null, created_at: u.created_at, approved_at: u.approved_at ?? null,
  };
}

export const findById = async (db, id) => (await db.query(`select ${COLS} from users where id = $1`, [id])).rows[0] ?? null;
export const findByEmail = async (db, email) => (await db.query(`select ${COLS} from users where email = $1`, [email])).rows[0] ?? null;

/** Жаңы колдонуучу дайыма user/pending. Ролду жана статусту каттоодо берүүгө болбойт. */
export async function create(db, { email, phone, passwordHash, first_name, last_name }) {
  const r = await db.query(`insert into users (email, phone, password_hash, first_name, last_name) values ($1, $2, $3, $4, $5) returning ${COLS}`,
    [email, phone, passwordHash, first_name, last_name]);
  return r.rows[0];
}
export async function updateProfile(db, id, { first_name, last_name }) {
  return (await db.query(`update users set first_name = $2, last_name = $3, updated_at = now() where id = $1 returning ${COLS}`, [id, first_name, last_name])).rows[0];
}
/** Пароль алмашканда token_version көбөйөт: башка түзмөктөрдөгү эски сессиялар жабылат. */
export async function setPassword(db, id, passwordHash) {
  return (await db.query(`update users set password_hash = $2, token_version = token_version + 1, updated_at = now() where id = $1 returning ${COLS}`, [id, passwordHash])).rows[0];
}
export const touchLogin = (db, id) => db.query('update users set last_login_at = now() where id = $1', [id]);
export const setAvatar = (db, id, fileId) => db.query('update users set avatar_file = $2, updated_at = now() where id = $1', [id, fileId]);

/** Админ үчүн тизме (пароль жок). */
export async function list(db, { role } = {}) {
  const r = await db.query(`select id, email, phone, first_name, last_name, role, access_status, ai_plan, avatar_file, created_at, approved_at, last_login_at
    from users ${role ? 'where role = $1' : ''} order by created_at desc`, role ? [role] : []);
  return r.rows.map((u) => ({ ...publicUser(u), last_login_at: u.last_login_at }));
}
