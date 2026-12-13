/* Frontend: http://localhost:5173. API дареги .env'деги VITE_API_URL'ден (src/services/http.js).
   VITE_API_URL бош болсо, /api суроолору ушул жерден backend'ге (http://localhost:5000) багытталат.
   Корголгон окуу мазмуну (1-сабактан башка сабактар, оюндар, лабораториялар, симуляторлор, темалар) dist/assets/p/ папкасына
   түшөт. Backend (backend/src/middleware/static.js) бул файлдарды уруксаты бар колдонуучуга гана берет.
   Эскертүү: npm run dev режиминде файлдар корголбойт, бул иштеп чыгуу үчүн гана. */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** Корголгон модуль: ачык 1-сабактын файлдары (lessons/ky/open, play/01.js) жана жалпы куралдар (play/_*.js) кирбейт. */
export const isProtected = (id) => /\/src\/(lessons\/ky\/(?!open\/|play\/(?:01|_)[^/]*\.js$)|labs\/|sims\/|games\/|topics\/(?!_)|pages\/(?:hub|game)\.js$)/.test(id.replaceAll('\\', '/'));

const proxy = { '/api': process.env.API_PROXY || 'http://localhost:5000' };
export default defineConfig({
  // Windows'то "d:\" жана "D:\" бир эле модулду эки жолу киргизип коюшу мүмкүн — жолду бир түргө келтиребиз
  root: realpathSync.native(fileURLToPath(new URL('.', import.meta.url))),
  server: { port: 5173, strictPort: true, proxy },
  preview: { proxy },
  build: {
    // Шрифттер (KaTeX) data: болуп кирбесин: сервердин CSP'си font-src 'self' гана уруксат берет
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) => (chunk.moduleIds.some(isProtected) ? 'assets/p/[name]-[hash].js' : 'assets/[name]-[hash].js'),
      },
    },
  },
});
