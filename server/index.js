/* Серверди иштетүү: npm start. Жөндөөлөр .env файлында (.env.example карагыла). */
import { fileURLToPath } from 'node:url';
import { createAi } from './ai.js';
import { createApp } from './app.js';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const port = Number(process.env.PORT) || 3000;
const ai = createAi();
createApp({ ai, dist: at('../dist') }).listen(port, () => {
  console.log(`ФизОюн: http://localhost:${port}`);
  console.log((process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) && (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    ? 'Supabase: жөндөлгөн' : 'Supabase: жөндөлгөн эмес (.env файлына SUPABASE_URL жана SUPABASE_ANON_KEY жаз). Кирүү жана 1-сабактан башка мазмун жабык.');
  console.log(ai.ready ? 'AI жардамчы: туташкан' : 'AI жардамчы: туташкан эмес (.env файлына ANTHROPIC_API_KEY жаз)');
});
