/* /api суроолору серверге (npm run server) багытталат. */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const proxy = { '/api': `http://localhost:${process.env.PORT || 3000}` };
export default defineConfig({
  // Windows'то "d:\" жана "D:\" бир эле модулду эки жолу киргизип коюшу мүмкүн — жолду бир түргө келтиребиз
  root: realpathSync.native(fileURLToPath(new URL('.', import.meta.url))),
  server: { proxy },
  preview: { proxy },
});
