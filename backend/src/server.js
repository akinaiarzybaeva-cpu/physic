/* Backend'ди иштетүү: npm run dev (өзгөрүүдө кайра жүктөлөт) же npm start. Жөндөөлөр .env файлында (.env.example). */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config/env.js';
import { createDb } from './config/db.js';
import { migrate } from './models/migrate.js';
import { createAi } from './services/aiService.js';
import { createApp } from './app.js';
import { ensureAdmin } from './services/adminSeed.js';

let config;
try { config = loadConfig(); } catch (e) { console.error(`Ката: ${e.message}`); process.exit(1); }

// frontend/dist бар болсо (npm run build), backend сайтты өзү берет
const dist = config.frontendDist || fileURLToPath(new URL('../../frontend/dist', import.meta.url));
config.frontendDist = existsSync(dist) ? dist : '';

const db = createDb(config);
try {
  await db.query('select 1');
  if (config.runMigrations) await migrate(db, console.log);
  await ensureAdmin(db, config); // ADMIN_EMAIL / ADMIN_PASSWORD болсо, биринчи админ бир жолу түзүлөт
} catch (e) {
  console.error(`PostgreSQL'ге туташкан жок (${e.message}). DATABASE_URL'ди текшер — README.md, «Маалымат базасы» бөлүмү.`);
  process.exit(1);
}

const ai = createAi(config);
const server = createApp({ db, config, ai }).listen(config.port, () => {
  console.log(`ФизОюн API: http://localhost:${config.port}/api`);
  console.log(config.frontendDist ? `Сайт: http://localhost:${config.port} (${config.frontendDist})` : 'Сайт: frontend өзүнчө иштейт (cd frontend && npm run dev → http://localhost:5173)');
  console.log(`CORS: ${config.clientUrls.join(', ')}`);
  console.log(ai.ready ? `AI мугалим: ${ai.provider} (${ai.model})` : 'AI мугалим: туташкан эмес (.env файлына GEMINI_API_KEY жаз)');
  if (!config.production && !process.env.JWT_SECRET) console.log('Эскертүү: JWT_SECRET жок, иштеп чыгуу ачкычы колдонулууда. Production үчүн .env файлына жаз.');
});
const stop = () => server.close(() => db.close().then(() => process.exit(0)));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
