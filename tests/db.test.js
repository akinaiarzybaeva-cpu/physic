/* Маалымат базасынын коопсуздугу: supabase/migrations чыныгы PostgreSQL'де (PGlite) иштеп, ар бир колдонуучунун
   атынан RLS, укуктар жана функциялар текшерилет. Supabase'тин auth жана storage бөлүгүн tests/supabase-shim.sql кайталайт.
   Чыныгы Supabase долбоорунда ушул эле текшерүүлөр: npm run check:supabase (scripts/check-supabase.mjs). */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
let db;
const ids = {};

/** SQL'ди колдонуучунун атынан аткарат (uid жок болсо — anon). Ката болсо, транзакция артка кайтат. */
async function as(who, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${who ? 'authenticated' : 'anon'}`);
    await tx.query("select set_config('request.jwt.claims', $1, true)", [who ? JSON.stringify({ sub: ids[who], role: 'authenticated' }) : '']);
    return (await tx.query(sql, params)).rows;
  });
}
const denied = async (who, sql, params, msg) => assert.rejects(as(who, sql, params), msg ? new RegExp(msg) : undefined);
const signUp = async (name, meta = {}) => {
  ids[name] = (await db.query('insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id', [`${name}@test.kg`, meta])).rows[0].id;
};
const profile = async (name) => (await db.query('select * from public.profiles where id = $1', [ids[name]])).rows[0];

before(async () => {
  db = new PGlite();
  await db.exec(read('./supabase-shim.sql'));
  await db.exec(read('../supabase/migrations/0001_fizoyun.sql'));
  await db.exec(read('../supabase/migrations/0001_fizoyun.sql')); // экинчи жолу да ката чыкпашы керек
  await signUp('admin');
  await db.query("update public.profiles set role = 'admin', access_status = 'approved' where id = $1", [ids.admin]); // supabase/admin.sql сыяктуу
  await signUp('ali', { first_name: 'Али', last_name: 'Осмонов', role: 'admin', access_status: 'approved' });
  await signUp('aida', { first_name: 'Айда', last_name: 'Токтогулова' });
  await signUp('bek', { first_name: 'Бек' });
  await signUp('teach', { first_name: 'Гүлнара', last_name: 'Мугалимова' });
});

test('каттоо: профиль student/pending болот, метаберилмедеги role жана status эске алынбайт', async () => {
  const p = await profile('ali');
  assert.equal(p.role, 'student');
  assert.equal(p.access_status, 'pending');
  assert.equal(p.first_name, 'Али');
  assert.equal(p.email, 'ali@test.kg');
  assert.deepEqual((await as('ali', 'select public.my_access() as a'))[0].a, { role: 'student', status: 'pending', access: false });
});

test('окуучу өз ролун, статусун жана email\'ин өзгөртө албайт', async () => {
  await denied('ali', "update public.profiles set role = 'admin' where id = auth.uid()", [], 'permission denied');
  await denied('ali', "update public.profiles set access_status = 'approved' where id = auth.uid()", [], 'permission denied');
  await denied('ali', "update public.profiles set email = 'x@y.z' where id = auth.uid()", [], 'permission denied');
  await denied('ali', "insert into public.profiles (id, email, role) values (gen_random_uuid(), 'x', 'admin')", [], 'permission denied');
  await as('ali', "update public.profiles set first_name = 'Алибек' where id = auth.uid()");
  assert.equal((await profile('ali')).first_name, 'Алибек');
  // башка бирөөнүн атын өзгөртүү: RLS сапты көрсөтпөйт, эч нерсе өзгөрбөйт
  await as('ali', "update public.profiles set first_name = 'Бузулду' where id = $1", [ids.aida]);
  assert.equal((await profile('aida')).first_name, 'Айда');
});

test('окуучу өзүнө уруксат бере албайт жана админдин функцияларын чакыра албайт', async () => {
  await denied('ali', "select public.admin_set_status(auth.uid(), 'approved')", [], 'forbidden');
  await denied('ali', "select public.admin_set_role(auth.uid(), 'teacher')", [], 'forbidden');
  await denied('ali', 'select public.admin_stats()', [], 'forbidden');
  assert.equal((await profile('ali')).access_status, 'pending');
});

test('аноним эч нерсе окуй албайт жана функцияларды чакыра албайт', async () => {
  await denied(null, 'select * from public.profiles', [], 'permission denied');
  await denied(null, 'select * from public.user_progress', [], 'permission denied');
  await denied(null, 'select public.my_access()', [], 'permission denied');
  await denied(null, 'select public.leaderboard()', [], 'permission denied');
});

test('окуучу башка окуучунун профилин көрбөйт, өзүнүкүн гана көрөт', async () => {
  const rows = await as('ali', 'select id, email from public.profiles');
  assert.deepEqual(rows.map((r) => r.id), [ids.ali]);
});

test('админ: статистика, уруксат берүү, четке кагуу, токтотуу, калыбына келтирүү жана журнал', async () => {
  const s = (await as('admin', 'select public.admin_stats() as s'))[0].s;
  assert.equal(s.pending, 4);
  assert.equal(s.admins, 1);
  await as('admin', "select public.admin_set_status($1, 'approved')", [ids.ali]);
  let p = await profile('ali');
  assert.equal(p.access_status, 'approved');
  assert.equal(p.approved_by, ids.admin);
  assert.ok(p.approved_at);
  assert.equal((await as('ali', 'select public.has_access() as a'))[0].a, true);

  await as('admin', "select public.admin_set_status($1, 'rejected')", [ids.bek]);
  assert.equal((await as('bek', 'select public.has_access() as a'))[0].a, false);
  assert.deepEqual((await as('bek', 'select public.my_access() as a'))[0].a, { role: 'student', status: 'rejected', access: false });

  await as('admin', "select public.admin_set_status($1, 'approved')", [ids.aida]);
  await as('admin', "select public.admin_set_status($1, 'suspended')", [ids.aida]);
  assert.equal((await as('aida', 'select public.has_access() as a'))[0].a, false, 'токтотулган окуучу ошол замат уруксатын жоготот');
  await as('admin', "select public.admin_set_status($1, 'approved')", [ids.aida]);
  assert.equal((await as('aida', 'select public.has_access() as a'))[0].a, true);

  await denied('admin', "select public.admin_set_status($1, 'suspended')", [ids.admin], 'self');
  const log = await as('admin', 'select action from public.admin_logs order by id');
  assert.deepEqual(log.map((x) => x.action), ['status:approved', 'status:rejected', 'status:approved', 'status:suspended', 'status:approved']);
  assert.deepEqual(await as('ali', 'select * from public.admin_logs'), [], 'журналды админ гана окуйт');
});

test('мугалимди админ гана дайындайт; мугалим админ боло албайт жана уруксат бере албайт', async () => {
  await as('admin', "select public.admin_set_role($1, 'teacher')", [ids.teach]);
  const p = await profile('teach');
  assert.equal(p.role, 'teacher');
  assert.equal(p.access_status, 'approved');
  await denied('teach', "select public.admin_set_role(auth.uid(), 'admin')", [], 'forbidden');
  await denied('teach', "update public.profiles set role = 'admin' where id = auth.uid()", [], 'permission denied');
  await denied('teach', "select public.admin_set_status($1, 'approved')", [ids.bek], 'forbidden');
  await denied('admin', "select public.admin_set_role($1, 'admin')", [ids.ali], 'forbidden');
  await denied('admin', "select public.admin_set_role($1, 'student')", [ids.admin], 'forbidden');
  // мугалим окуучуларды көрөт, админди көрбөйт
  const seen = (await as('teach', 'select id from public.profiles')).map((r) => r.id).sort();
  assert.deepEqual(seen, [ids.ali, ids.aida, ids.bek, ids.teach].sort());
  // окуучу мугалимдин тапшырмаларын түзө албайт
  await denied('ali', "insert into public.teacher_tasks (title) values ('x')", [], 'row-level security');
});

test('прогресс: өзү жазат, башка окуучу көрбөйт, мугалим көрөт', async () => {
  const data = { xp: 120, lessons: { 1: true, 2: true }, games: { 'lesson-2': 3, race: 4 }, tests: { 2: { ok: 6, total: 7 } }, medals: { first: '2026-12-09T10:00:00.000Z' }, tasks: { 'lab-massa-0': true, 'lab-massa-1': true, 'lab-l12-0': true, '2-0': true } };
  await as('ali', 'select public.sync_progress($1)', [data]);
  await as('ali', 'select public.sync_progress($1)', [data]); // кайталанса да эки эсе болбойт
  const rows = await as('ali', 'select topic_id, completed, progress, test_ok, test_total from public.user_progress order by topic_id');
  assert.deepEqual(rows, [{ topic_id: 1, completed: true, progress: 40, test_ok: null, test_total: null }, { topic_id: 2, completed: true, progress: 96, test_ok: 6, test_total: 7 }]);
  assert.deepEqual((await as('ali', 'select lab, tasks_done from public.laboratory_results order by lab')), [{ lab: 'lab-l12', tasks_done: 1 }, { lab: 'lab-massa', tasks_done: 2 }]);
  assert.deepEqual((await as('ali', 'select game, score from public.game_results order by game')), [{ game: 'lesson-2', score: 3 }, { game: 'race', score: 4 }]);
  assert.equal((await as('ali', 'select achievement from public.achievements'))[0].achievement, 'first');
  for (const t of ['user_state', 'user_progress', 'achievements', 'game_results', 'laboratory_results']) {
    assert.deepEqual(await as('aida', `select * from public.${t}`), [], `${t}: башка окуучунуку көрүнбөйт`);
    assert.ok((await as('teach', `select * from public.${t}`)).length > 0, `${t}: мугалим көрөт`);
    await denied('ali', `delete from public.${t}`, [], 'permission denied');
  }
  await denied('ali', "insert into public.user_state (user_id, xp) values (auth.uid(), 999999)", [], 'permission denied');
  await denied('ali', 'select public.sync_progress($1)', [{ xp: -5 }], 'bad_input');
  await denied(null, 'select public.sync_progress($1)', [data], 'permission denied');
});

test('рейтинг: уруксат алган окуучулар гана, email жана id жок', async () => {
  await as('aida', 'select public.sync_progress($1)', [{ xp: 300 }]);
  await as('bek', 'select public.sync_progress($1)', [{ xp: 900 }]); // четке кагылган — рейтингде жок
  const r = (await as('ali', 'select public.leaderboard() as r'))[0].r;
  assert.deepEqual(r.rows, [{ name: 'Айда Т.', xp: 300, place: 1, me: false }, { name: 'Алибек О.', xp: 120, place: 2, me: true }]);
  assert.equal(r.me, 2);
  assert.equal(r.total, 2);
  assert.equal(JSON.stringify(r).includes('@'), false);
});

test('мугалимдин тести: туура жооптор окуучуга жашыруун, баалоону база өзү жасайт', async () => {
  const questions = [{ type: 'choice', q: '1 км = ? м', options: ['100', '1000'], answer: 1 }, { type: 'open', q: 'Инерция деген эмне?' }];
  const [{ id }] = await as('teach', 'insert into public.teacher_tasks (title, questions) values ($1, $2) returning id', ['Тест 1', JSON.stringify(questions)]);
  await denied('ali', 'select questions from public.teacher_tasks', [], 'permission denied');
  const task = (await as('ali', 'select public.get_task($1) as t', [id]))[0].t;
  assert.equal(JSON.stringify(task.questions).includes('answer'), false);
  await denied('bek', 'select public.get_task($1)', [id], 'forbidden'); // четке кагылган
  await denied('bek', 'select public.submit_task($1, $2)', [id, '[1, "x"]'], 'forbidden');
  await denied('teach', 'select public.submit_task($1, $2)', [id, '[1, "x"]'], 'forbidden');
  const pts = (await as('ali', 'select public.submit_task($1, $2) as p', [id, '[1, "Нерсенин ылдамдыгын сактоосу"]']))[0].p;
  assert.deepEqual(pts, [1, null]);
  await denied('ali', 'select public.submit_task($1, $2)', [id, '[0, ""]'], 'already_sent');
  await denied('ali', 'update public.task_submissions set points = $1', ['[1, 1]'], 'permission denied');
  const after = (await as('ali', 'select public.get_task($1) as t', [id]))[0].t;
  assert.equal(after.questions[0].answer, 1, 'тапшыргандан кийин туура жооп көрүнөт');
  const [{ id: sub }] = await as('teach', 'select id from public.task_submissions');
  await denied('ali', 'select public.grade_submission($1, $2, $3)', [sub, '[1, 1]', ''], 'not_found');
  await as('teach', 'select public.grade_submission($1, $2, $3)', [sub, '[0, 1]', 'Жакшы']);
  const s = (await as('ali', 'select points, comment from public.task_submissions'))[0];
  assert.deepEqual(s.points, [1, 1], 'тандоо суроосунун упайын мугалим өзгөртө албайт');
  assert.equal(s.comment, 'Жакшы');
  assert.deepEqual(await as('aida', 'select * from public.task_submissions'), [], 'башка окуучунун жообу көрүнбөйт');
});

test('AI чеги: уруксаты барларга гана, ар бир суроо эсептелет', async () => {
  await denied('bek', 'select public.ai_take()', [], 'forbidden');
  await denied('bek', 'select public.ai_used()', [], 'forbidden');
  assert.equal((await as('ali', 'select public.ai_used() as n'))[0].n, 0);
  assert.equal((await as('ali', 'select public.ai_take() as n'))[0].n, 1);
  assert.equal((await as('ali', 'select public.ai_take() as n'))[0].n, 2);
  assert.equal((await as('ali', 'select public.ai_used() as n'))[0].n, 2);
  await denied('ali', 'select * from public.ai_usage', [], 'permission denied');
});

test('файлдар: сүрөттү өз папкасына гана, материалды мугалим гана жүктөйт', async () => {
  await as('ali', "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [`${ids.ali}/a.png`]);
  await denied('ali', "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [`${ids.aida}/a.png`], 'row-level security');
  await denied('ali', "insert into storage.objects (bucket_id, name) values ('materials', $1)", [`${ids.ali}/x.pdf`], 'row-level security');
  await as('teach', "insert into storage.objects (bucket_id, name) values ('materials', $1)", [`${ids.teach}/x.pdf`]);
  assert.equal((await as('ali', "select name from storage.objects where bucket_id = 'materials'")).length, 1);
  assert.equal((await as('bek', "select name from storage.objects where bucket_id = 'materials'")).length, 0, 'уруксатсыз окуучу материалды көрбөйт');
  await as('teach', "insert into public.teacher_materials (title, file_path) values ('Конспект', $1)", [`${ids.teach}/x.pdf`]);
  assert.equal((await as('ali', 'select * from public.teacher_materials')).length, 1);
  assert.equal((await as('bek', 'select * from public.teacher_materials')).length, 0);
  await denied('ali', "insert into public.teacher_materials (title) values ('x')", [], 'row-level security');
});

test('мугалимди кайра окуучу кылуу жана админди өзгөртүүгө болбойт', async () => {
  await as('admin', "select public.admin_set_role($1, 'student')", [ids.teach]);
  assert.equal((await profile('teach')).role, 'student');
  assert.equal((await as('teach', 'select count(*)::int as n from public.profiles'))[0].n, 1, 'окуучу болгондон кийин башкаларды көрбөйт');
});
