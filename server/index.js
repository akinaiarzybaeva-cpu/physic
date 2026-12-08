/* Серверди иштетүү: npm start. Жөндөөлөр .env файлында (.env.example карагыла). */
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createAi } from './ai.js';
import { createApp } from './app.js';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const port = Number(process.env.PORT) || 3000;
const ai = createAi();
createApp({ db: openDb(process.env.DB_FILE || at('../data/fizoyun.db')), ai, dist: at('../dist') }).listen(port, () => {
  console.log(`ФизОюн: http://localhost:${port}`);
  console.log(ai.ready ? 'AI жардамчы: туташкан' : 'AI жардамчы: туташкан эмес (.env файлына ANTHROPIC_API_KEY жаз)');
  if (!process.env.TEACHER_CODE) console.log('Мугалимдердин катталуусу жабык (.env файлына TEACHER_CODE жаз)');
});
