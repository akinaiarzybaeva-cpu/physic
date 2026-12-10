/* PostgreSQL туташуусу (pg Pool). Дареги DATABASE_URL'ден. Supabase, Render Postgres же жергиликтүү PostgreSQL болушу мүмкүн. */
import pg from 'pg';

// bigint (id'лер, count) JavaScript'те сан болуп келсин (биздин сандар 2^53'тен кичине)
pg.types.setTypeParser(20, (v) => Number(v));
// date: '2026-12-10' сап бойдон (убакыт алкагына жараша күн жылып кетпесин)
pg.types.setTypeParser(1082, (v) => v);

/** Жергиликтүү база SSL'сиз, алыскы база (Supabase, Render) SSL менен. DATABASE_SSL=false/true менен өзгөртсө болот. */
function sslFor(url, flag) {
  if (flag === 'false') return false;
  if (flag === 'true') return { rejectUnauthorized: false };
  const host = new URL(url).hostname;
  return ['localhost', '127.0.0.1', '::1'].includes(host) || /sslmode=disable/.test(url) ? false : { rejectUnauthorized: false };
}

export function createDb({ databaseUrl, databaseSsl, max = 10 }) {
  const pool = new pg.Pool({ connectionString: databaseUrl.replace(/[?&]sslmode=[^&]*/, ''), ssl: sslFor(databaseUrl, databaseSsl), max, idleTimeoutMillis: 30_000 });
  pool.on('error', (e) => console.error('PostgreSQL:', e.message));
  const db = {
    pool,
    query: (text, params) => pool.query(text, params),
    /** Бир нече суроо бир транзакцияда: ката болсо баары артка кайтат. */
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const out = await fn({ query: (t, p) => client.query(t, p) });
        await client.query('commit');
        return out;
      } catch (e) {
        await client.query('rollback').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
  return db;
}
