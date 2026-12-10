/* API тесттери: чыныгы PostgreSQL протоколу (PGlite) + `pg` драйвери + Express. Иштетүү: npm test */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import { startTestServer } from './helpers.js';
import { migrate } from '../src/models/migrate.js';
import { SECTIONS, LESSONS } from '../../frontend/src/data/lessons.js';

let s;
const dist = mkdtempSync(join(tmpdir(), 'fz-dist-'));
mkdirSync(join(dist, 'assets', 'p'), { recursive: true });
writeFileSync(join(dist, 'index.html'), '<!doctype html><title>ФизОюн</title>');
writeFileSync(join(dist, 'assets', 'main-1.js'), 'console.log(1)');
writeFileSync(join(dist, 'assets', 'p', 'lesson-2.js'), 'export default 2');

const fakeAi = {
  ready: true, dailyLimit: 2,
  async ask({ messages }, onText) { onText('Салам! '); onText(`(${messages.length})`); return 'end_turn'; },
};
before(async () => { s = await startTestServer({ ai: fakeAi, frontendDist: dist }); });
after(() => s.close());

const cookieOf = (r) => /fz_token=([^;]+)/.exec(r.headers.get('set-cookie') ?? '')?.[1];

test('health жана миграциялар: 7 бөлүм, 68 сабак, кайра иштетсе ката жок', async () => {
  assert.deepEqual((await s.call('GET', '/api/health')).body, { ok: true, db: true, ai: true });
  await migrate(s.db); // экинчи жолу
  const t = await s.call('GET', '/api/topics');
  assert.equal(t.body.topics.length, SECTIONS.length);
  assert.equal(t.body.topics.reduce((a, x) => a + x.lessons, 0), 68);
  const l = await s.call('GET', '/api/lessons');
  assert.equal(l.body.lessons.length, 68);
  // backend'деги окуу планы frontend'дегиси менен бирдей
  assert.deepEqual(l.body.lessons.map((x) => [x.id, x.title]), LESSONS.map((x) => [x.n, x.title]));
  assert.equal((await s.call('GET', '/api/lessons?topic=3')).body.lessons.length, 5);
});

test('каттоо: student/pending, пароль bcrypt менен, ролду өзү бере албайт', async () => {
  const r = await s.call('POST', '/api/auth/register', { body: { first_name: ' Айдай ', last_name: 'Асанова', email: ' Aidai@Mail.KG ', password: 'kuch-tuu-123', role: 'admin', access_status: 'approved' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.email, 'aidai@mail.kg');
  assert.equal(r.body.user.first_name, 'Айдай');
  assert.equal(r.body.user.role, 'student');
  assert.equal(r.body.user.status, 'pending');
  assert.equal(r.body.user.access, false);
  assert.ok(r.body.token);
  assert.equal(r.body.user.password_hash, undefined);
  const row = (await s.db.query('select password_hash, role, access_status from users where email = $1', ['aidai@mail.kg'])).rows[0];
  assert.match(row.password_hash, /^\$2[aby]\$\d\d\$/);
  assert.ok(!row.password_hash.includes('kuch-tuu-123'));
  assert.deepEqual([row.role, row.access_status], ['student', 'pending']);
  assert.ok(cookieOf(r), 'httpOnly cookie');
  assert.match(r.headers.get('set-cookie'), /HttpOnly/i);
});

test('каттоонун текшерүүлөрү', async () => {
  const reg = (body) => s.call('POST', '/api/auth/register', { body: { first_name: 'А', last_name: 'Б', email: 'x@ex.kg', password: '12345678', ...body } });
  assert.equal((await reg({ email: 'aidai@mail.kg' })).body.error, 'email_taken');
  assert.equal((await reg({ email: 'жок' })).body.error, 'bad_email');
  assert.equal((await reg({ password: '123' })).body.error, 'short_password');
  assert.equal((await reg({ first_name: '  ' })).body.error, 'required');
  assert.equal((await reg({ first_name: 'x'.repeat(61) })).status, 400);
  assert.equal((await s.call('POST', '/api/auth/register', { raw: '{bad', headers: { 'Content-Type': 'application/json' } })).body.error, 'bad_input');
});

test('кирүү, чыгуу жана /auth/me', async () => {
  assert.equal((await s.call('POST', '/api/auth/login', { body: { email: 'aidai@mail.kg', password: 'wrong-pass' } })).body.error, 'bad_login');
  assert.equal((await s.call('POST', '/api/auth/login', { body: { email: 'nobody@mail.kg', password: 'wrong-pass' } })).body.error, 'bad_login');
  const r = await s.call('POST', '/api/auth/login', { body: { email: 'AIDAI@mail.kg', password: 'kuch-tuu-123' } });
  assert.equal(r.status, 200);
  assert.equal((await s.call('GET', '/api/auth/me', { token: r.body.token })).body.user.email, 'aidai@mail.kg');
  assert.equal((await s.call('GET', '/api/auth/me')).body.error, 'need_login');
  assert.equal((await s.call('GET', '/api/auth/me', { token: 'x'.repeat(40) })).body.error, 'session_expired');
  const forged = jwt.sign({ sub: r.body.user.id, tv: 0 }, 'башка-ачкыч-'.padEnd(40, 'y'));
  assert.equal((await s.call('GET', '/api/auth/me', { token: forged })).status, 401);
  const none = jwt.sign({ sub: r.body.user.id, tv: 0 }, '', { algorithm: 'none' });
  assert.equal((await s.call('GET', '/api/auth/me', { token: none })).status, 401);
  const out = await s.call('POST', '/api/auth/logout');
  assert.equal(out.status, 204);
  assert.match(out.headers.get('set-cookie'), /fz_token=;/);
});

test('сабактарга уруксат: конок жана уруксат күткөн окуучу — 1-сабак гана', async () => {
  const guest = await s.call('GET', '/api/lessons');
  assert.deepEqual(guest.body.lessons.filter((l) => !l.locked).map((l) => l.id), [1]);
  assert.equal((await s.call('GET', '/api/lessons/1')).status, 200);
  assert.equal((await s.call('GET', '/api/lessons/2')).body.error, 'need_login');
  assert.equal((await s.call('GET', '/api/lessons/69')).status, 400);
  for (const status of ['pending', 'rejected', 'suspended']) {
    const u = await s.user({ status });
    assert.equal((await s.call('GET', '/api/lessons/1', { token: u.token })).status, 200, status);
    const r = await s.call('GET', '/api/lessons/20', { token: u.token });
    assert.equal(r.status, 403, status);
    assert.equal(r.body.error, 'need_approval');
    assert.equal((await s.call('GET', '/api/lessons', { token: u.token })).body.lessons.filter((l) => !l.locked).length, 1);
  }
  for (const who of [{ status: 'approved' }, { role: 'teacher' }, { role: 'admin' }]) {
    const u = await s.user(who);
    const l = await s.call('GET', '/api/lessons', { token: u.token });
    assert.equal(l.body.lessons.filter((x) => !x.locked).length, 68, JSON.stringify(who));
    assert.equal((await s.call('GET', '/api/lessons/68', { token: u.token })).status, 200);
  }
});

test('прогресс: браузердеги прогресс сакталат, таблицалар эсептелет, артка кетпейт', async () => {
  const u = await s.user({ status: 'approved' });
  const snap = { xp: 140, lessons: { 2: true }, games: { 'lesson-3': 2, quiz: 7 }, tests: { 2: { ok: 3, total: 4 } }, tasks: { 'lab-solar-1': true, 'lab-solar-2': true, 'sim-energy-1': true, 'task-x': true },
    medals: { first: '2026-12-01T10:00:00.000Z', bad$: 'x' }, streak: { last: '2026-12-10', count: 2 } };
  assert.equal((await s.call('POST', '/api/progress', { token: u.token, body: snap })).status, 200);
  const g = await s.call('GET', '/api/progress', { token: u.token });
  assert.equal(g.body.xp, 140);
  assert.deepEqual(g.body.state.streak, snap.streak);
  const l2 = g.body.lessons.find((x) => x.lesson_id === 2);
  assert.deepEqual([l2.completed, l2.best_ok, l2.best_total, l2.percent], [true, 3, 4, 40 + 23]);
  assert.equal(g.body.lessons.find((x) => x.lesson_id === 3).percent, 20);
  const res = (await s.call('GET', '/api/progress/results', { token: u.token })).body;
  assert.deepEqual(res.labs.map((x) => [x.lab, x.tasks_done]).sort(), [['lab-solar', 2], ['sim-energy', 1]]);
  assert.deepEqual(res.medals.map((x) => x.code), ['first']);
  assert.deepEqual(res.games.map((x) => [x.game, x.score]).sort(), [['lesson-3', 2], ['quiz', 7]]);
  // начар жыйынтык жакшысын өчүрбөйт
  await s.call('POST', '/api/progress', { token: u.token, body: { xp: 150, tests: { 2: { ok: 1, total: 4 } }, games: { quiz: 2 } } });
  const g2 = (await s.call('GET', '/api/progress', { token: u.token })).body;
  assert.deepEqual([g2.lessons.find((x) => x.lesson_id === 2).best_ok, g2.lessons.find((x) => x.lesson_id === 2).completed], [3, true]);
  assert.equal((await s.call('GET', '/api/progress/results', { token: u.token })).body.games.find((x) => x.game === 'quiz').score, 7);
  // текшерүүлөр
  assert.equal((await s.call('POST', '/api/progress', { token: u.token, body: { xp: -1 } })).status, 400);
  assert.equal((await s.call('POST', '/api/progress', { body: { xp: 1 } })).status, 401);
  assert.equal((await s.call('POST', '/api/progress', { token: u.token, body: { xp: 1, log: 'x'.repeat(250_000) } })).status, 413);
});

test('тест жана оюн: сервер упайды эсептейт, жабык сабакка жазууга болбойт', async () => {
  const p = await s.user();
  const r1 = await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 1, correct: 4, total: 5 } });
  assert.equal(r1.status, 201);
  assert.deepEqual([r1.body.score, r1.body.passed, r1.body.percent], [80, true, 24]);
  assert.equal((await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 5, correct: 1, total: 5 } })).body.error, 'need_approval');
  assert.equal((await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 1, correct: 6, total: 5 } })).status, 400);
  const low = await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 1, correct: 1, total: 5 } });
  assert.deepEqual([low.body.score, low.body.best], [20, { correct: 4, total: 5 }]);
  assert.equal((await s.call('GET', '/api/progress/results', { token: p.token })).body.quizzes.length, 2);
  assert.equal((await s.call('POST', '/api/games/submit', { token: p.token, body: { game: 'lesson-1', score: 9 } })).body.best, 3);
  assert.equal((await s.call('POST', '/api/games/submit', { token: p.token, body: { game: 'speed', score: 9 } })).body.error, 'need_approval');
  assert.equal((await s.call('POST', '/api/games/submit', { token: p.token, body: { game: 'Bad Id', score: 1 } })).status, 400);
  const a = await s.user({ status: 'approved' });
  await s.call('POST', '/api/games/submit', { token: a.token, body: { game: 'speed', score: 5 } });
  const g = await s.call('POST', '/api/games/submit', { token: a.token, body: { game: 'speed', score: 3 } });
  assert.deepEqual([g.body.best, g.body.plays, g.body.record], [5, 2, false]);
});

test('ролдор: окуучу мугалимдин жана админдин API\'син ача албайт', async () => {
  const st = await s.user({ status: 'approved' });
  for (const [m, p] of [['GET', '/api/admin/users'], ['GET', '/api/admin/stats'], ['GET', '/api/teacher/students'], ['POST', '/api/tasks'], ['PATCH', `/api/admin/users/${st.id}/access`]]) {
    const r = await s.call(m, p, { token: st.token, body: m === 'GET' ? undefined : { status: 'approved', title: 'x' } });
    assert.equal(r.status, 403, `${m} ${p}`);
  }
  assert.equal((await s.call('GET', '/api/admin/users')).status, 401);
  const teacher = await s.user({ role: 'teacher' });
  assert.equal((await s.call('GET', '/api/admin/users', { token: teacher.token })).status, 403);
  assert.equal((await s.call('GET', '/api/teacher/students', { token: teacher.token })).status, 200);
});

test('админ: уруксат берет, ал ошол эле токен менен дароо күчүнө кирет, журналга жазылат', async () => {
  const admin = await s.user({ role: 'admin', status: 'approved' });
  const st = await s.user();
  assert.equal((await s.call('GET', '/api/lessons/2', { token: st.token })).status, 403);
  const r = await s.call('PATCH', `/api/admin/users/${st.id}/access`, { token: admin.token, body: { status: 'approved' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.status, 'approved');
  assert.equal((await s.call('GET', '/api/lessons/2', { token: st.token })).status, 200);
  const row = (await s.db.query('select approved_at, approved_by from users where id = $1', [st.id])).rows[0];
  assert.ok(row.approved_at);
  assert.equal(row.approved_by, admin.id);
  await s.call('PATCH', `/api/admin/users/${st.id}/access`, { token: admin.token, body: { status: 'suspended' } });
  assert.equal((await s.call('GET', '/api/lessons/2', { token: st.token })).body.error, 'need_approval');
  const logs = (await s.call('GET', '/api/admin/logs', { token: admin.token })).body.logs.filter((x) => x.target_user_id === st.id);
  assert.deepEqual(logs.map((x) => x.action), ['status:suspended', 'status:approved']);
  assert.equal((await s.call('PATCH', `/api/admin/users/${st.id}/access`, { token: admin.token, body: { status: 'super' } })).status, 400);
  const stats = (await s.call('GET', '/api/admin/stats', { token: admin.token })).body;
  assert.ok(stats.total >= 1 && stats.suspended >= 1);
  const list = (await s.call('GET', '/api/admin/users', { token: admin.token })).body.users;
  assert.ok(list.every((u) => !('password_hash' in u) && !('token_version' in u)));
});

test('админ өзүн, башка админди өзгөртө албайт, админ ролун API бербейт', async () => {
  const admin = await s.user({ role: 'admin' });
  const other = await s.user({ role: 'admin' });
  const st = await s.user();
  assert.equal((await s.call('PATCH', `/api/admin/users/${admin.id}/access`, { token: admin.token, body: { status: 'suspended' } })).body.error, 'self');
  assert.equal((await s.call('PATCH', `/api/admin/users/${other.id}/access`, { token: admin.token, body: { status: 'suspended' } })).status, 403);
  assert.equal((await s.call('PATCH', `/api/admin/users/${st.id}/role`, { token: admin.token, body: { role: 'admin' } })).status, 400);
  const t = await s.call('PATCH', `/api/admin/users/${st.id}/role`, { token: admin.token, body: { role: 'teacher' } });
  assert.deepEqual([t.body.user.role, t.body.user.status, t.body.user.access], ['teacher', 'approved', true]);
  assert.equal((await s.call('PATCH', `/api/admin/users/${crypto.randomUUID()}/access`, { token: admin.token, body: { status: 'approved' } })).status, 404);
});

test('мугалим: окуучулардын прогресси, башка мугалимдин жана админдин жыйынтыгы жабык', async () => {
  const teacher = await s.user({ role: 'teacher' });
  const t2 = await s.user({ role: 'teacher' });
  const st = await s.user({ status: 'approved' });
  await s.call('POST', '/api/progress', { token: st.token, body: { xp: 77, lessons: { 5: true } } });
  const list = (await s.call('GET', '/api/teacher/students', { token: teacher.token })).body.students;
  const me = list.find((x) => x.id === st.id);
  assert.equal(me.xp, 77);
  assert.deepEqual(me.rows.map((r) => r.lesson_id), [5]);
  assert.ok(list.every((x) => x.role === 'student'));
  assert.equal((await s.call('GET', `/api/users/${st.id}/results`, { token: teacher.token })).status, 200);
  assert.equal((await s.call('GET', `/api/users/${t2.id}/results`, { token: teacher.token })).status, 404);
  const other = await s.user({ status: 'approved' });
  assert.equal((await s.call('GET', `/api/users/${st.id}/results`, { token: other.token })).status, 404);
  assert.equal((await s.call('GET', `/api/users/${st.id}/results`, { token: st.token })).status, 200);
});

test('тапшырмалар: тест, жооптор жашырылат, сервер текшерет, мугалим баалайт', async () => {
  const teacher = await s.user({ role: 'teacher' });
  const st = await s.user({ status: 'approved' });
  const pending = await s.user();
  const body = { title: 'Ылдамдык', lesson: 16, questions: [{ type: 'choice', q: 'v = ?', options: ['s/t', 's·t'], answer: 0 }, { type: 'open', q: 'Мисал жаз' }] };
  assert.equal((await s.call('POST', '/api/tasks', { token: teacher.token, body: { ...body, questions: [{ type: 'choice', q: 'x', options: ['a'], answer: 0 }] } })).status, 400);
  const c = await s.call('POST', '/api/tasks', { token: teacher.token, body });
  assert.equal(c.status, 201);
  const id = c.body.id;
  assert.equal((await s.call('GET', `/api/tasks/${id}`, { token: pending.token })).status, 403);
  const view = (await s.call('GET', `/api/tasks/${id}`, { token: st.token })).body.task;
  assert.equal(view.questions[0].answer, undefined);
  const sub = await s.call('POST', `/api/tasks/${id}/submit`, { token: st.token, body: { answers: [0, 'v = 5 м/с'] } });
  assert.deepEqual(sub.body.points, [1, null]);
  assert.equal((await s.call('POST', `/api/tasks/${id}/submit`, { token: st.token, body: { answers: [0, 'x'] } })).body.error, 'already_sent');
  assert.equal((await s.call('POST', `/api/tasks/${id}/submit`, { token: teacher.token, body: { answers: [0, 'x'] } })).status, 403);
  const subs = (await s.call('GET', `/api/tasks/${id}/submissions`, { token: teacher.token })).body.submissions;
  const g = await s.call('PATCH', `/api/submissions/${subs[0].id}`, { token: teacher.token, body: { points: [0, 1], comment: 'Жакшы!' } });
  assert.deepEqual(g.body.points, [1, 1]); // тандоо суроосунун баасын мугалим өзгөртө албайт
  const other = await s.user({ role: 'teacher' });
  assert.equal((await s.call('PATCH', `/api/submissions/${subs[0].id}`, { token: other.token, body: { points: [0, 0] } })).status, 404);
  const after = (await s.call('GET', `/api/tasks/${id}`, { token: st.token })).body.task;
  assert.deepEqual([after.questions[0].answer, after.comment, after.points], [0, 'Жакшы!', [1, 1]]);
  const mine = (await s.call('GET', '/api/tasks', { token: st.token })).body;
  assert.equal(mine.submissions.length, 1);
  assert.equal(mine.submissions[0].user_id, undefined);
  assert.equal((await s.call('DELETE', `/api/tasks/${id}`, { token: other.token })).status, 403);
  assert.equal((await s.call('DELETE', `/api/tasks/${id}`, { token: teacher.token })).status, 204);
});

test('материалдар жана профилдин сүрөтү: файлдар базада, түрү текшерилет', async () => {
  const teacher = await s.user({ role: 'teacher' });
  const st = await s.user({ status: 'approved' });
  const pending = await s.user();
  const form = new FormData();
  form.set('title', 'Конспект');
  form.set('lesson', '16');
  form.set('file', new Blob(['<script>alert(1)</script>'], { type: 'text/html' }), 'конспект.html');
  const up = await s.call('POST', '/api/materials', { token: teacher.token, raw: form });
  assert.equal(up.status, 201);
  const list = (await s.call('GET', '/api/materials', { token: st.token })).body.materials;
  assert.equal(list[0].file_name, 'конспект.html');
  assert.equal((await s.call('GET', '/api/materials', { token: pending.token })).status, 403);
  const dl = await s.call('GET', `/api/materials/${up.body.id}/file`, { token: st.token });
  assert.equal(dl.status, 200);
  assert.equal(dl.headers.get('content-type'), 'application/octet-stream'); // HTML сайттын ичинде ачылбайт
  assert.match(dl.headers.get('content-disposition'), /attachment/);
  assert.equal((await s.call('GET', `/api/materials/${up.body.id}/file`)).status, 401);

  const bad = new FormData();
  bad.set('file', new Blob(['not an image'], { type: 'image/png' }), 'a.png');
  assert.equal((await s.call('POST', '/api/users/avatar', { token: st.token, raw: bad })).body.error, 'bad_image');
  const png = new FormData();
  png.set('file', new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')], { type: 'image/png' }), 'me.png');
  const av = await s.call('POST', '/api/users/avatar', { token: st.token, raw: png });
  assert.equal(av.status, 200);
  const img = await s.call('GET', `/api/${av.body.avatar_url}`);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal((await s.call('GET', '/api/auth/me', { token: st.token })).body.user.avatar_url, av.body.avatar_url);
  // материалдын файлы профилдин сүрөтү катары ачылбайт
  const fileId = (await s.db.query("select id from files where kind = 'material' limit 1")).rows[0].id;
  assert.equal((await s.call('GET', `/api/files/${fileId}`)).status, 404);
  const big = new FormData();
  big.set('file', new Blob([Buffer.alloc(3 * 1024 * 1024)], { type: 'image/png' }), 'big.png');
  assert.equal((await s.call('POST', '/api/users/avatar', { token: st.token, raw: big })).body.error, 'too_big');
});

test('пароль алмашса эски токендер жабылат; админ убактылуу пароль берет', async () => {
  const u = await s.user({ status: 'approved' });
  assert.equal((await s.call('PATCH', '/api/auth/password', { token: u.token, body: { current_password: 'wrong-one', password: 'new-pass-123' } })).body.error, 'bad_current_password');
  const ch = await s.call('PATCH', '/api/auth/password', { token: u.token, body: { current_password: u.password, password: 'new-pass-123' } });
  assert.equal(ch.status, 200);
  assert.equal((await s.call('GET', '/api/auth/me', { token: u.token })).body.error, 'session_expired');
  assert.equal((await s.call('GET', '/api/auth/me', { token: ch.body.token })).status, 200);
  assert.equal((await s.call('POST', '/api/auth/login', { body: { email: u.email, password: 'new-pass-123' } })).status, 200);

  const admin = await s.user({ role: 'admin' });
  const r = await s.call('POST', `/api/admin/users/${u.id}/reset-password`, { token: admin.token });
  assert.match(r.body.password, /^\w{12}$/);
  assert.equal((await s.call('GET', '/api/auth/me', { token: ch.body.token })).status, 401);
  assert.equal((await s.call('POST', '/api/auth/login', { body: { email: u.email, password: r.body.password } })).status, 200);
});

test('рейтинг: уруксат алган окуучулар гана, email жана id жок', async () => {
  const a = await s.user({ status: 'approved' });
  await s.call('POST', '/api/progress', { token: a.token, body: { xp: 999999 } });
  const p = await s.user();
  const r = (await s.call('GET', '/api/leaderboard', { token: p.token })).body;
  assert.equal(r.rows[0].xp, 999999);
  assert.equal(r.me, null);
  assert.ok(r.rows.every((x) => Object.keys(x).sort().join() === 'me,name,place,xp'));
  assert.match(r.rows[0].name, /^Аты\d+ Ф\.$/);
  assert.equal((await s.call('GET', '/api/leaderboard')).status, 401);
});

test('корголгон сабак файлдары: cookie менен, уруксаты барларга гана', async () => {
  const get = (path, token) => fetch(s.base + path, { headers: token ? { Cookie: `fz_token=${token}` } : {} });
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/assets/main-1.js')).status, 200);
  assert.equal((await get('/assets/p/lesson-2.js')).status, 401);
  const p = await s.user();
  assert.equal((await get('/assets/p/lesson-2.js', p.token)).status, 403);
  const a = await s.user({ status: 'approved' });
  const ok = await get('/assets/p/lesson-2.js', a.token);
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), 'export default 2');
  assert.match(ok.headers.get('cache-control'), /no-store/);
  assert.equal((await get('/assets/p/lesson-2.js', 'x'.repeat(30))).status, 401);
  assert.equal((await get('/assets/p/../../index.html', a.token)).status, 200); // жол нормалдашат, dist'тен чыкпайт
  assert.equal((await get('/%2e%2e/%2e%2e/package.json')).status, 404);
  assert.match((await get('/')).headers.get('content-security-policy'), /default-src 'self'/);
});

test('CORS: CLIENT_URL гана', async () => {
  const ok = await fetch(`${s.base}/api/topics`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const bad = await fetch(`${s.base}/api/topics`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});

test('AI: уруксаты барларга, күндүк чек менен', async () => {
  assert.deepEqual((await s.call('GET', '/api/ai')).body, { ready: true, user: false, access: false, limit: 2, used: 0 });
  const msg = { messages: [{ role: 'user', content: 'Ылдамдык деген эмне?' }] };
  assert.equal((await s.call('POST', '/api/ai', { body: msg })).status, 401);
  const p = await s.user();
  assert.equal((await s.call('POST', '/api/ai', { token: p.token, body: msg })).body.error, 'need_approval');
  const a = await s.user({ status: 'approved' });
  const r = await s.call('POST', '/api/ai', { token: a.token, body: msg });
  assert.deepEqual(r.body.trim().split('\n').map((l) => JSON.parse(l)), [{ text: 'Салам! ' }, { text: '(1)' }, { done: 'end_turn' }]);
  await s.call('POST', '/api/ai', { token: a.token, body: msg });
  assert.equal((await s.call('POST', '/api/ai', { token: a.token, body: msg })).body.error, 'ai_limit');
  assert.equal((await s.call('GET', '/api/ai', { token: a.token })).body.used, 2);
});

test('белгисиз маршрут жана production жөндөөлөрү', async () => {
  assert.deepEqual((await s.call('GET', '/api/nope')).body, { error: 'not_found' });
  const { loadConfig } = await import('../src/config/env.js');
  assert.throws(() => loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x', JWT_SECRET: 'change_this_secret' }), /JWT_SECRET/);
  assert.throws(() => loadConfig({ JWT_SECRET: 'x'.repeat(40) }), /DATABASE_URL/);
  assert.throws(() => loadConfig({ RENDER: 'true', DATABASE_URL: 'postgres://x' }), /JWT_SECRET/); // Render'де NODE_ENV жок болсо да
  assert.deepEqual(loadConfig({ DATABASE_URL: 'postgres://x', CLIENT_URL: 'http://a.kg/, https://b.kg' }).clientUrls, ['http://a.kg', 'https://b.kg']);
});
