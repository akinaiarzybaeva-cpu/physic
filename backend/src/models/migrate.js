/* Миграциялар: models/migrations/NNN_*.sql файлдары ирети менен, ар бири бир жолу (schema_migrations таблицасы эстейт).
   Андан кийин окуу планы (src/data/curriculum.json: 7 бөлүм, 68 сабак) topics жана lessons таблицаларына жаңыланат. */
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('./migrations/', import.meta.url);
const curriculum = JSON.parse(readFileSync(new URL('../data/curriculum.json', import.meta.url), 'utf8'));

export async function migrate(db, log = () => {}) {
  await db.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.query('select name from schema_migrations')).rows.map((r) => r.name));
  for (const name of readdirSync(dir).filter((f) => /^\d+_.*\.sql$/.test(f)).sort()) {
    if (done.has(name)) continue;
    const sql = readFileSync(new URL(name, dir), 'utf8');
    await db.tx(async (q) => {
      await q.query(sql);
      await q.query('insert into schema_migrations (name) values ($1)', [name]);
    });
    log(`миграция: ${name}`);
  }
  await db.tx(async (q) => {
    for (const t of curriculum.topics) {
      await q.query(`insert into topics (id, slug, title, position, lesson_from, lesson_to) values ($1, $2, $3, $4, $5, $6)
        on conflict (id) do update set slug = excluded.slug, title = excluded.title, position = excluded.position, lesson_from = excluded.lesson_from, lesson_to = excluded.lesson_to`,
      [t.id, t.slug, t.title, t.position, t.lesson_from, t.lesson_to]);
    }
    // is_public: frontend'деги PUBLIC_LESSONS жана корголгон файлдар менен бирдей болушу керек, ошондуктан curriculum.json'дон гана
    for (const l of curriculum.lessons) {
      await q.query(`insert into lessons (id, topic_id, title, note, short, interactive, is_public) values ($1, $2, $3, $4, $5, $6, $7)
        on conflict (id) do update set topic_id = excluded.topic_id, title = excluded.title, note = excluded.note, short = excluded.short, interactive = excluded.interactive, is_public = excluded.is_public`,
      [l.id, l.topic_id, l.title, l.note, l.short, l.interactive, l.is_public]);
    }
  });
}
