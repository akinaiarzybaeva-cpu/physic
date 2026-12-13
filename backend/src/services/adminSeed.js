/* Биринчи администратор Environment Variables'тен: ADMIN_EMAIL жана ADMIN_PASSWORD (Render → Environment же backend/.env).
   Сервер ар ишке киргенде текшерет, бирок аккаунтту БИР ЖОЛУ гана түзөт:
   - мындай email менен админ бар болсо — эч нерсе өзгөрбөйт (админ паролун сайтта алмаштырса, ал кайра эскиге кайтпайт);
   - email менен мурда катталган аккаунт болсо — ал админ болот, бирок паролу ADMIN_PASSWORD'го алмашып, эски сессиялары
     жабылат (бирөө ошол email менен алдын ала катталып алса да, админдин укугун ала албайт);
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

/** Кайтарат: 'skipped' | 'created' | 'promoted' | 'exists' | 'invalid'. */
export async function ensureAdmin(db, { adminEmail, adminPassword, bcryptRounds = 12 }, log = console) {
  const email = (adminEmail ?? '').trim().toLowerCase();
  const pw = adminPassword ?? '';
  if (!email && !pw) return 'skipped';
  if (!email || !pw) { log.error('ADMIN_EMAIL жана ADMIN_PASSWORD экөө тең коюлушу керек — админ түзүлгөн жок.'); return 'invalid'; }
  if (!EMAIL.test(email)) { log.error(`ADMIN_EMAIL туура эмес (${email}) — админ түзүлгөн жок.`); return 'invalid'; }

  const found = (await db.query('select id, role from users where email = $1', [email])).rows[0];
  if (found?.role === 'admin') return 'exists';
  const problem = adminPasswordProblem(pw);
  if (problem) { log.error(`ADMIN_PASSWORD: ${problem} — админ түзүлгөн жок.`); return 'invalid'; }
  const hash = await hashPassword(pw, bcryptRounds);

  if (found) {
    // Бул email менен мурда катталган (мис. админ өзү сайттан катталып, өтүнүчү күтүп калган) аккаунт админ болот.
    // Пароль ADMIN_PASSWORD'го алмашат жана бардык эски сессиялар жабылат: email'ди алдын ала катталып алган бөтөн адам
    // өз паролу менен кире албайт, демек админдин укугун ала албайт.
    await db.tx(async (q) => {
      await q.query(`update users set role = 'admin', access_status = 'approved', approved_at = coalesce(approved_at, now()),
          password_hash = $2, token_version = token_version + 1, updated_at = now() where id = $1`, [found.id, hash]);
      await q.query("insert into admin_logs (admin_id, target_user_id, action) values (null, $1, 'role:admin (ADMIN_EMAIL)')", [found.id]);
    });
    log.log(`Администратор болду (мурунку аккаунт, пароль ADMIN_PASSWORD'го алмашты): ${email}`);
    return 'promoted';
  }

  const r = await db.query(`insert into users (email, password_hash, first_name, last_name, role, access_status, approved_at)
      values ($1, $2, 'Администратор', 'ФизОюн', 'admin', 'approved', now())
    on conflict (email) do nothing returning id`, [email, hash]);
  if (!r.rowCount) return 'exists'; // ошол эле учурда башка процесс түзүп койду
  await db.query("insert into admin_logs (admin_id, target_user_id, action) values (null, $1, 'role:admin (ADMIN_EMAIL)')", [r.rows[0].id]);
  log.log(`Администратор түзүлдү: ${email}`);
  return 'created';
}
