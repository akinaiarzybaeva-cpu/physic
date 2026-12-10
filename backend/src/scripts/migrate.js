/* npm run migrate — таблицаларды түзөт жана 68 сабакты жүктөйт. (Сервер ишке киргенде да автоматтык түрдө иштейт.) */
import { createDb } from '../config/db.js';
import { migrate } from '../models/migrate.js';

if (!process.env.DATABASE_URL) { console.error('DATABASE_URL жок (.env файлын текшер).'); process.exit(1); }
const db = createDb({ databaseUrl: process.env.DATABASE_URL, databaseSsl: process.env.DATABASE_SSL, max: 1 });
try {
  await migrate(db, console.log);
  const n = (await db.query('select count(*)::int as n from lessons')).rows[0].n;
  console.log(`Даяр: ${n} сабак.`);
} catch (e) {
  console.error('Ката:', e.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
