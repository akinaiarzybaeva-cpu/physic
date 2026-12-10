/* PostgreSQL орнотулбаган компьютерде иштеп чыгуу үчүн: PGlite (WebAssembly'деги PostgreSQL) кадимки сервер сыяктуу
   127.0.0.1:5432 портунда ачылат. Маалымат backend/.pgdata папкасында сакталат.
   .env: DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres
   Production үчүн эмес: ал жерде чыныгы PostgreSQL (Render, Supabase ж.б.) колдонулат. */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.LOCAL_DB_PORT) || 5432;
const dir = fileURLToPath(new URL('../../.pgdata', import.meta.url));
const db = await PGlite.create(dir);
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 20 });
await server.start();
console.log(`Жергиликтүү PostgreSQL (PGlite): 127.0.0.1:${port}, маалымат: ${dir}`);
console.log(`.env: DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:${port}/postgres`);
const stop = async () => { await server.stop(); await db.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
