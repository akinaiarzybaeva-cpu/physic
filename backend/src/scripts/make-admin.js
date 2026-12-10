/* Биринчи администраторду дайындоо: адегенде сайтта катталып, анан:  npm run make-admin -- email@example.com
   API аркылуу админ ролун берүүгө болбойт — бул скрипт DATABASE_URL'ге кире алган адам үчүн гана. */
import { createDb } from '../config/db.js';
import { migrate } from '../models/migrate.js';

const email = (process.argv[2] ?? '').trim().toLowerCase();
if (!email) { console.error('Колдонуу: npm run make-admin -- email@example.com'); process.exit(1); }
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL жок (.env файлын текшер).'); process.exit(1); }
const db = createDb({ databaseUrl: process.env.DATABASE_URL, databaseSsl: process.env.DATABASE_SSL, max: 1 });
try {
  await migrate(db); // таблицалар али жок болсо
  const r = await db.query(`update users set role = 'admin', access_status = 'approved', approved_at = coalesce(approved_at, now()), updated_at = now()
    where email = $1 returning id, first_name, last_name`, [email]);
  if (!r.rowCount) { console.error(`${email} менен колдонуучу табылган жок. Адегенде сайтта катталыңыз.`); process.exitCode = 1; }
  else {
    await db.query("insert into admin_logs (admin_id, target_user_id, action) values (null, $1, 'role:admin (make-admin)')", [r.rows[0].id]);
    console.log(`${r.rows[0].first_name} ${r.rows[0].last_name} (${email}) эми администратор. Сайтта кайра кириңиз.`);
  }
} catch (e) {
  console.error('Ката:', e.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
