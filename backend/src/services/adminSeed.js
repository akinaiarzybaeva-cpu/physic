/* Биринчи администратор Environment Variables'тен: ADMIN_EMAIL жана ADMIN_PASSWORD (Render → Environment же backend/.env).
   Сервер ар ишке киргенде текшерет, бирок аккаунтту БИР ЖОЛУ гана түзөт:
   - мындай email менен админ бар болсо — эч нерсе өзгөрбөйт (админ паролун сайтта алмаштырса, ал кайра эскиге кайтпайт);
   - email кадимки колдонуучуга таандык болсо — админ кылынбайт (бирөө ошол email менен алдын ала катталып алса,
     админдин укугун тартып албасын). Өзүңүздүкү болсо: npm run make-admin -- email;
   - пароль алсыз же мисалдагыдай болсо — аккаунт түзүлбөйт, логго түшүнүктүү ката жазылат, сайт иштей берет.
   Пароль bcrypt менен хештелип сакталат; ачык түрү эч жерге жазылбайт. Дубликат болбойт: email уникалдуу (on conflict do nothing). */
import { hashPassword } from '../utils/password.js';

export const EXAMPLE_PASSWORDS = ['ChangeThisPassword123!', 'change_this_password'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Паролдун көйгөйү (жок болсо null). */
export function adminPasswordProblem(pw) {
  if (pw.length < 12) return 'кеминде 12 белги болушу керек';
  if (pw.length > 72) return '72 белгиден ашпашы керек';
  if (EXAMPLE_PASSWORDS.includes(pw)) return 'мисалдагы пароль — өзүңүздүн купуя паролуңузду коюңуз';
  if (!/[a-zа-яөүң]/i.test(pw) || !/\d/.test(pw)) return 'тамгалар жана сандар болушу керек';
  return null;
}

/** Кайтарат: 'skipped' | 'created' | 'exists' | 'conflict' | 'invalid'. */
export async function ensureAdmin(db, { adminEmail, adminPassword, bcryptRounds = 12 }, log = console) {
  const email = (adminEmail ?? '').trim().toLowerCase();
  const pw = adminPassword ?? '';
  if (!email && !pw) return 'skipped';
  if (!email || !pw) { log.error('ADMIN_EMAIL жана ADMIN_PASSWORD экөө тең коюлушу керек — админ түзүлгөн жок.'); return 'invalid'; }
  if (!EMAIL.test(email)) { log.error(`ADMIN_EMAIL туура эмес (${email}) — админ түзүлгөн жок.`); return 'invalid'; }

  const found = (await db.query('select id, role from users where email = $1', [email])).rows[0];
  if (found?.role === 'admin') return 'exists';
  if (found) {
    log.error(`ADMIN_EMAIL (${email}) кадимки колдонуучунун аккаунтуна таандык, коопсуздук үчүн ал админ кылынган жок. Аккаунт сиздики болсо: cd backend && npm run make-admin -- ${email}`);
    return 'conflict';
  }
  const problem = adminPasswordProblem(pw);
  if (problem) { log.error(`ADMIN_PASSWORD: ${problem} — админ түзүлгөн жок.`); return 'invalid'; }

  const hash = await hashPassword(pw, bcryptRounds);
  const r = await db.query(`insert into users (email, password_hash, first_name, last_name, role, access_status, approved_at)
      values ($1, $2, 'Администратор', 'ФизОюн', 'admin', 'approved', now())
    on conflict (email) do nothing returning id`, [email, hash]);
  if (!r.rowCount) return 'exists'; // ошол эле учурда башка процесс түзүп койду
  await db.query("insert into admin_logs (admin_id, target_user_id, action) values (null, $1, 'role:admin (ADMIN_EMAIL)')", [r.rows[0].id]);
  log.log(`Администратор түзүлдү: ${email}`);
  return 'created';
}
