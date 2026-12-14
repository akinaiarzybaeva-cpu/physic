/* Тесттер үчүн: PGlite (WebAssembly'деги PostgreSQL) кадимки PostgreSQL сервери сыяктуу ачылат, backend ага
   production'догудай эле `pg` драйвери менен туташат. Ар бир тест файлы таза база алат. */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { createDb } from '../src/config/db.js';
import { migrate } from '../src/models/migrate.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { signToken } from '../src/utils/jwt.js';

export async function startTestServer({ ai = { ready: false, dailyLimit: 3 }, env = {}, frontendDist = '', notify, limits = { authRateLimit: 1000 } } = {}) {
  const pglite = await PGlite.create();
  const sock = new PGLiteSocketServer({ db: pglite, port: 0, host: '127.0.0.1', maxConnections: 10 });
  await sock.start();
  const { port } = sock.server.address();
  const config = {
    ...loadConfig({ DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`, JWT_SECRET: 'test-secret-'.padEnd(40, 'x'), BCRYPT_ROUNDS: '10', ...env }),
    frontendDist, apiRateLimit: 10000, aiRateLimit: 1000, ...limits,
  };
  const db = createDb({ ...config, max: 4 });
  await migrate(db);
  const app = createApp({ db, config, ai, ...(notify ? { notify } : {}) });
  const http = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  const base = `http://127.0.0.1:${http.address().port}`;

  /** fetch'тин жөнөкөй түрү: JSON жөнөтөт, { status, body, headers } кайтарат. */
  async function call(method, path, { token, body, headers = {}, raw } = {}) {
    const r = await fetch(base + path, {
      method, headers: { ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    });
    const type = r.headers.get('content-type') ?? '';
    return { status: r.status, headers: r.headers, body: type.startsWith('application/json') ? await r.json() : await r.text() };
  }
  let n = 0;
  /** Жаңы колдонуучу: каттоо → role/status базада түз коюлат (админ ушинтип гана пайда болот; демейки status = approved) → кирүү.
      Кире албаган статустагыларга (pending/rejected/blocked) токен түз жасалат — «кабыл алынгандан кийин бөгөттөлгөн» абалды текшерүү үчүн. */
  async function user({ role, status = 'approved', password = 'secret-pass-1' } = {}) {
    const email = `u${++n}-${Date.now()}@example.com`;
    const r = await call('POST', '/api/auth/register', { body: { first_name: `Аты${n}`, last_name: `Фам${n}`, email, phone: `+99670000${String(n).padStart(4, '0')}`, password } });
    if (r.status !== 201) throw new Error(JSON.stringify(r.body));
    const row = (await db.query('update users set role = coalesce($2, role), access_status = $3 where id = $1 returning *', [r.body.user.id, role ?? null, status])).rows[0];
    const login = await call('POST', '/api/auth/login', { body: { email, password } });
    const token = login.status === 200 ? login.body.token : signToken(row, config);
    return { ...r.body.user, role: row.role, status: row.access_status, email, password, token };
  }
  async function close() {
    await new Promise((ok) => http.close(ok));
    await db.close();
    await sock.stop();
    await pglite.close();
  }
  return { base, call, user, db, config, close };
}
