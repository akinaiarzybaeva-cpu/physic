/* /api суроолору серверге (npm run server) багытталат.
   Корголгон окуу мазмуну (1-сабактан башка сабактар, оюндар, лабораториялар, симуляторлор, темалар) dist/assets/p/ папкасына
   түшөт. Сервер (server/app.js) бул файлдарды уруксаты бар колдонуучуга гана берет — URL'ди түз жазып да алууга болбойт.
   Эскертүү: npm run dev режиминде файлдар корголбойт, бул иштеп чыгуу үчүн гана. */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** Корголгон модуль: ачык 1-сабактын файлдары (lessons/ky/open, play/01.js) жана жалпы куралдар (play/_*.js) кирбейт. */
export const isProtected = (id) => /\/src\/(lessons\/ky\/(?!open\/|play\/(?:01|_)[^/]*\.js$)|labs\/|sims\/|games\/|topics\/(?!_)|pages\/(?:hub|game)\.js$)/.test(id.replaceAll('\\', '/'));

const proxy = { '/api': `http://localhost:${process.env.PORT || 3000}` };
export default defineConfig({
  // Windows'то "d:\" жана "D:\" бир эле модулду эки жолу киргизип коюшу мүмкүн — жолду бир түргө келтиребиз
  root: realpathSync.native(fileURLToPath(new URL('.', import.meta.url))),
  server: { proxy },
  preview: { proxy },
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) => (chunk.moduleIds.some(isProtected) ? 'assets/p/[name]-[hash].js' : 'assets/[name]-[hash].js'),
      },
    },
  },
});
