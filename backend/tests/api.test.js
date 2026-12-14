/* API тесттери: чыныгы PostgreSQL протоколу (PGlite) + `pg` драйвери + Express. Иштетүү: npm test */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import { startTestServer } from './helpers.js';
import { createAi } from '../src/services/aiService.js';
import { migrate } from '../src/models/migrate.js';
import { SECTIONS, LESSONS } from '../../frontend/src/data/lessons.js';

let s;
const dist = mkdtempSync(join(tmpdir(), 'fz-dist-'));
mkdirSync(join(dist, 'assets', 'p'), { recursive: true });
writeFileSync(join(dist, 'index.html'), '<!doctype html><title>ФизОюн</title>');
writeFileSync(join(dist, 'assets', 'main-1.js'), 'console.log(1)');
writeFileSync(join(dist, 'assets', 'p', 'lesson-2.js'), 'export default 2');

// Жасалма Gemini кардары: backend'дин чыныгы Gemini адаптери (services/aiService.js) иштейт, тармакка гана чыкпайт
const gem = { calls: [], fail: null, badQuiz: false };
const geminiClient = {
  models: {
    async generateContentStream(params) {
      gem.calls.push(params);
      if (gem.fail?.status) { const { ApiError } = await import('@google/genai'); throw new ApiError({ message: 'x', status: gem.fail.status }); }
      const block = gem.fail?.block;
      return (async function* () {
        if (block) { yield { promptFeedback: { blockReason: 'SAFETY' } }; return; }
        yield { text: 'Салам! ' };
        yield { text: '$v = s/t$', candidates: [{ finishReason: 'STOP' }] };
      })();
    },
    async generateContent(params) {
      gem.calls.push(params);
      const n = params.config.responseJsonSchema.properties.questions.minItems;
      const good = (i) => ({ question: `Суроо ${i}`, options: ['a', 'b', 'c', 'd'], answer: i % 4, explanation: 'Себеби...' });
      const questions = gem.badQuiz ? [{ question: 'x', options: ['a'], answer: 9 }] : [...Array.from({ length: n }, (_, i) => good(i)), { question: 'артык', options: ['a', 'b'], answer: 0 }];
      return { text: JSON.stringify({ title: 'Тест', questions }) };
    },
  },
};
const fakeAi = createAi({ geminiModel: 'test-gemini-model', aiDailyLimit: 2, aiProDailyLimit: 4 }, { geminiClient });
// Telegram'дын ордуна: жөнөтүлгөн билдирүүлөр ушул жерге түшөт (чыныгы fetch, жасалма api.telegram.org)
const sent = [];
const fakeFetch = async (url, init) => { const b = JSON.parse(init.body); sent.push({ chat: String(b.chat_id), text: b.text }); assert.match(url, /^https:\/\/api\.telegram\.org\/botTEST:TOKEN\/sendMessage$/); return new Response('{"ok":true}'); };
before(async () => {
  const { createNotifier } = await import('../src/services/notifyService.js');
  s = await startTestServer({ ai: fakeAi, env: { AI_DAILY_LIMIT: '2', AI_PRO_DAILY_LIMIT: '4' }, frontendDist: dist, notify: createNotifier({ telegramToken: 'TEST:TOKEN', telegramAdminChat: 'admin-chat' }, fakeFetch) });
});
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

test('каттоо: user/pending, телефон сакталат, пароль bcrypt менен, токен берилбейт, ролду өзү бере албайт, админге билдирүү', async () => {
  const r = await s.call('POST', '/api/auth/register', { body: { first_name: ' Айдай ', last_name: 'Асанова', email: ' Aidai@Mail.KG ', phone: '+996 (555) 12-34-56', password: 'kuch-tuu-123', role: 'admin', access_status: 'approved', telegram_chat_id: '1' } });
  assert.equal(r.status, 201);
  assert.equal(r.body.status, 'pending');
  assert.equal(r.body.user.email, 'aidai@mail.kg');
  assert.equal(r.body.user.first_name, 'Айдай');
  assert.equal(r.body.user.phone, '+996555123456');
  assert.equal(r.body.user.role, 'user');
  assert.equal(r.body.user.status, 'pending');
  assert.equal(r.body.user.access, false);
  assert.equal(r.body.token, undefined);
  assert.equal(cookieOf(r), undefined);
  assert.equal(r.body.user.password_hash, undefined);
  const row = (await s.db.query('select password_hash, role, access_status, telegram_chat_id from users where email = $1', ['aidai@mail.kg'])).rows[0];
  assert.match(row.password_hash, /^\$2[aby]\$\d\d\$/);
  assert.ok(!row.password_hash.includes('kuch-tuu-123'));
  assert.deepEqual([row.role, row.access_status, row.telegram_chat_id], ['user', 'pending', null]);
  assert.equal(sent.at(-1).chat, 'admin-chat');
  assert.match(sent.at(-1).text, /Айдай Асанова[\s\S]*aidai@mail\.kg[\s\S]*\+996555123456/);
});

test('каттоонун текшерүүлөрү', async () => {
  const reg = (body) => s.call('POST', '/api/auth/register', { body: { first_name: 'А', last_name: 'Б', email: 'x@ex.kg', phone: '0555123456', password: '12345678', ...body } });
  assert.equal((await reg({ email: 'aidai@mail.kg' })).body.error, 'email_taken');
  assert.equal((await reg({ email: 'жок' })).body.error, 'bad_email');
  assert.equal((await reg({ password: '123' })).body.error, 'short_password');
  assert.equal((await reg({ first_name: '  ' })).body.error, 'required');
  assert.equal((await reg({ phone: '' })).body.error, 'required');
  assert.equal((await reg({ phone: undefined })).body.error, 'required');
  assert.equal((await reg({ phone: '12-34' })).body.error, 'bad_phone');
  assert.equal((await reg({ phone: '+996 555 abc 456' })).body.error, 'bad_phone');
  assert.equal((await reg({ first_name: 'x'.repeat(61) })).status, 400);
  assert.equal((await s.call('POST', '/api/auth/register', { raw: '{bad', headers: { 'Content-Type': 'application/json' } })).body.error, 'bad_input');
});

test('кирүү статуска жараша: pending/rejected/blocked — токен жок, approved — кирет', async () => {
  const login = (email, password) => s.call('POST', '/api/auth/login', { body: { email, password } });
  assert.equal((await login('aidai@mail.kg', 'wrong-pass')).body.error, 'bad_login');
  assert.equal((await login('nobody@mail.kg', 'wrong-pass')).body.error, 'bad_login');
  // туура пароль, бирок өтүнүч али каралган жок
  const pend = await login('aidai@mail.kg', 'kuch-tuu-123');
  assert.deepEqual([pend.status, pend.body.error, pend.body.token, cookieOf(pend)], [403, 'account_pending', undefined, undefined]);
  for (const [status, code] of [['rejected', 'account_rejected'], ['blocked', 'account_blocked']]) {
    await s.db.query('update users set access_status = $2 where email = $1', ['aidai@mail.kg', status]);
    const r = await login('aidai@mail.kg', 'kuch-tuu-123');
    assert.deepEqual([r.status, r.body.error, r.body.token], [403, code, undefined], status);
  }
  // пароль туура эмес болсо статус айтылбайт (email бар-жогу билинбесин)
  assert.equal((await login('aidai@mail.kg', 'wrong-pass')).body.error, 'bad_login');
  await s.db.query("update users set access_status = 'approved' where email = $1", ['aidai@mail.kg']);
  const r = await login('AIDAI@mail.kg', 'kuch-tuu-123');
  assert.equal(r.status, 200);
  assert.ok(cookieOf(r), 'httpOnly cookie');
  assert.match(r.headers.get('set-cookie'), /HttpOnly/i);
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

test('сабактарга уруксат: конок — 1-сабак гана; кире албаган статустагы токен ар бир API\'де 401', async () => {
  const guest = await s.call('GET', '/api/lessons');
  assert.deepEqual(guest.body.lessons.filter((l) => !l.locked).map((l) => l.id), [1]);
  assert.equal((await s.call('GET', '/api/lessons/1')).status, 200);
  assert.equal((await s.call('GET', '/api/lessons/2')).body.error, 'need_login');
  assert.equal((await s.call('GET', '/api/lessons/69')).status, 400);
  for (const status of ['pending', 'rejected', 'blocked']) {
    const u = await s.user({ status }); // мурда берилген токен (мисалы, кабыл алынып, кийин бөгөттөлгөн)
    for (const [m, p] of [['GET', '/api/lessons/1'], ['GET', '/api/lessons'], ['GET', '/api/auth/me'], ['GET', '/api/progress'], ['POST', '/api/progress'], ['GET', '/api/tasks'], ['GET', '/api/ai']]) {
      const r = await s.call(m, p, { token: u.token, body: m === 'POST' ? { xp: 1 } : undefined });
      assert.deepEqual([r.status, r.body.error], [401, `account_${status}`], `${status} ${m} ${p}`);
    }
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

test('тест жана оюн: сервер упайды эсептейт; бөгөттөлгөн колдонуучу жаза албайт', async () => {
  const p = await s.user();
  assert.equal((await s.call('POST', '/api/quizzes/submit', { body: { lesson: 1, correct: 4, total: 5 } })).status, 401);
  const r1 = await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 1, correct: 4, total: 5 } });
  assert.equal(r1.status, 201);
  assert.deepEqual([r1.body.score, r1.body.passed, r1.body.percent], [80, true, 24]);
  assert.equal((await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 5, correct: 1, total: 5 } })).status, 201);
  assert.equal((await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 1, correct: 6, total: 5 } })).status, 400);
  const low = await s.call('POST', '/api/quizzes/submit', { token: p.token, body: { lesson: 1, correct: 1, total: 5 } });
  assert.deepEqual([low.body.score, low.body.best], [20, { correct: 4, total: 5 }]);
  assert.equal((await s.call('GET', '/api/progress/results', { token: p.token })).body.quizzes.length, 3);
  assert.equal((await s.call('POST', '/api/games/submit', { token: p.token, body: { game: 'lesson-1', score: 9 } })).body.best, 3);
  assert.equal((await s.call('POST', '/api/games/submit', { token: p.token, body: { game: 'Bad Id', score: 1 } })).status, 400);
  await s.db.query("update users set access_status = 'blocked' where id = $1", [p.id]);
  assert.equal((await s.call('POST', '/api/games/submit', { token: p.token, body: { game: 'speed', score: 9 } })).body.error, 'account_blocked');
  const a = await s.user();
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

test('админ: кабыл алат → колдонуучу кире алат; бөгөттөйт → токени дароо жараксыз; четке кагат → кайра кабыл алат; журнал', async () => {
  const admin = await s.user({ role: 'admin' });
  const email = `new-${Date.now()}@example.com`;
  const reg = await s.call('POST', '/api/auth/register', { body: { first_name: 'Жаңы', last_name: 'Окуучу', email, phone: '+996700111222', password: 'jany-pass-1' } });
  const id = reg.body.user.id;
  await s.db.query('update users set telegram_chat_id = $2 where id = $1', [id, '555']);
  const login = () => s.call('POST', '/api/auth/login', { body: { email, password: 'jany-pass-1' } });
  assert.equal((await login()).body.error, 'account_pending');
  // жаңы өтүнүчтөр тизмесинде: аты, email, телефон, күнү
  const req1 = (await s.call('GET', '/api/admin/users', { token: admin.token })).body.users.find((u) => u.id === id);
  assert.deepEqual([req1.status, req1.email, req1.phone, !!req1.created_at], ['pending', email, '+996700111222', true]);
  const set = (status) => s.call('PATCH', `/api/admin/users/${id}/access`, { token: admin.token, body: { status } });

  const r = await set('approved');
  assert.deepEqual([r.status, r.body.user.status, r.body.user.access], [200, 'approved', true]);
  assert.deepEqual(sent.at(-1), { chat: '555', text: 'ФизОюн: өтүнүчүңүз кабыл алынды. Эми сайтка кире аласыз.' });
  const row = (await s.db.query('select approved_at, approved_by from users where id = $1', [id])).rows[0];
  assert.ok(row.approved_at);
  assert.equal(row.approved_by, admin.id);
  const ok = await login();
  assert.equal(ok.status, 200);
  assert.equal((await s.call('GET', '/api/lessons/2', { token: ok.body.token })).status, 200);

  await set('blocked');
  assert.equal((await s.call('GET', '/api/lessons/2', { token: ok.body.token })).body.error, 'account_blocked');
  assert.equal((await login()).body.error, 'account_blocked');
  await set('approved'); // кайра уруксат
  assert.equal((await s.call('GET', '/api/lessons/2', { token: ok.body.token })).status, 200);
  await set('rejected');
  assert.equal((await login()).body.error, 'account_rejected');
  await set('approved'); // четке кагылганды кайра кабыл алуу
  assert.equal((await login()).status, 200);

  const logs = (await s.call('GET', '/api/admin/logs', { token: admin.token })).body.logs.filter((x) => x.target_user_id === id);
  assert.deepEqual(logs.map((x) => x.action), ['status:approved', 'status:rejected', 'status:approved', 'status:blocked', 'status:approved']);
  assert.equal((await set('super')).status, 400);
  assert.equal((await set('suspended')).status, 400);
  await set('blocked');
  const stats = (await s.call('GET', '/api/admin/stats', { token: admin.token })).body;
  assert.ok(stats.total >= 1 && stats.blocked >= 1 && stats.pending >= 0);
  const list = (await s.call('GET', '/api/admin/users', { token: admin.token })).body.users;
  assert.ok(list.every((u) => !('password_hash' in u) && !('token_version' in u) && !('telegram_chat_id' in u)));
});

test('админ өзүн, башка админди өзгөртө албайт, админ ролун API бербейт', async () => {
  const admin = await s.user({ role: 'admin' });
  const other = await s.user({ role: 'admin' });
  const st = await s.user();
  assert.equal((await s.call('PATCH', `/api/admin/users/${admin.id}/access`, { token: admin.token, body: { status: 'blocked' } })).body.error, 'self');
  assert.equal((await s.call('PATCH', `/api/admin/users/${other.id}/access`, { token: admin.token, body: { status: 'blocked' } })).status, 403);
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
  assert.ok(list.every((x) => x.role === 'user'));
  assert.equal((await s.call('GET', `/api/users/${st.id}/results`, { token: teacher.token })).status, 200);
  assert.equal((await s.call('GET', `/api/users/${t2.id}/results`, { token: teacher.token })).status, 404);
  const other = await s.user({ status: 'approved' });
  assert.equal((await s.call('GET', `/api/users/${st.id}/results`, { token: other.token })).status, 404);
  assert.equal((await s.call('GET', `/api/users/${st.id}/results`, { token: st.token })).status, 200);
});

test('тапшырмалар: тест, жооптор жашырылат, сервер текшерет, мугалим баалайт', async () => {
  const teacher = await s.user({ role: 'teacher' });
  const st = await s.user({ status: 'approved' });
  const pending = await s.user({ status: 'pending' });
  const body = { title: 'Ылдамдык', lesson: 16, questions: [{ type: 'choice', q: 'v = ?', options: ['s/t', 's·t'], answer: 0 }, { type: 'open', q: 'Мисал жаз' }] };
  assert.equal((await s.call('POST', '/api/tasks', { token: teacher.token, body: { ...body, questions: [{ type: 'choice', q: 'x', options: ['a'], answer: 0 }] } })).status, 400);
  const c = await s.call('POST', '/api/tasks', { token: teacher.token, body });
  assert.equal(c.status, 201);
  const id = c.body.id;
  assert.equal((await s.call('GET', `/api/tasks/${id}`, { token: pending.token })).status, 401);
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
  const pending = await s.user({ status: 'pending' });
  const form = new FormData();
  form.set('title', 'Конспект');
  form.set('lesson', '16');
  form.set('file', new Blob(['<script>alert(1)</script>'], { type: 'text/html' }), 'конспект.html');
  const up = await s.call('POST', '/api/materials', { token: teacher.token, raw: form });
  assert.equal(up.status, 201);
  const list = (await s.call('GET', '/api/materials', { token: st.token })).body.materials;
  assert.equal(list[0].file_name, 'конспект.html');
  assert.equal((await s.call('GET', '/api/materials', { token: pending.token })).status, 401);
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
  const p = await s.user({ role: 'teacher' }); // мугалим рейтингде жок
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
  const p = await s.user({ status: 'pending' });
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

test('AI (Gemini адаптери): уруксаты барларга, режимдер, нускама, тарых, күндүк чек', async () => {
  assert.deepEqual((await s.call('GET', '/api/ai')).body,
    { ready: true, provider: 'gemini', enabled: true, user: false, access: false, plan: 'free', modes: { chat: true, solver: true, experiment: false, quiz: false }, limit: 2, used: 0 });
  const msg = { messages: [{ role: 'user', content: 'Ылдамдык деген эмне?' }, { role: 'assistant', content: 'v = s/t' }, { role: 'user', content: 'Мисал бер' }], lang: 'ru', grade: 9, level: 'basic' };
  assert.equal((await s.call('POST', '/api/ai', { body: msg })).status, 401);
  const p = await s.user({ status: 'pending' });
  assert.equal((await s.call('POST', '/api/ai', { token: p.token, body: msg })).body.error, 'account_pending');
  const a = await s.user({ status: 'approved' });
  const r = await s.call('POST', '/api/ai', { token: a.token, body: msg });
  assert.deepEqual(r.body.trim().split('\n').map((l) => JSON.parse(l)), [{ text: 'Салам! ' }, { text: '$v = s/t$' }, { done: 'end' }]);
  // Gemini'ге кеткен суроо: ролдор user/model, нускамада класс, деңгээл, тил жана режим
  const sent1 = gem.calls.at(-1);
  assert.equal(sent1.model, 'test-gemini-model');
  assert.deepEqual(sent1.contents.map((c) => c.role), ['user', 'model', 'user']);
  assert.equal(sent1.contents[2].parts[0].text, 'Мисал бер');
  assert.match(sent1.config.systemInstruction, /grade 9/);
  assert.match(sent1.config.systemInstruction, /Reply in Russian/);
  assert.match(sent1.config.systemInstruction, /very simple words/);
  assert.ok(sent1.config.abortSignal instanceof AbortSignal);
  // маселе режими: 5 бөлүмдүү формат
  await s.call('POST', '/api/ai', { token: a.token, body: { ...msg, mode: 'solver' } });
  assert.match(gem.calls.at(-1).config.systemInstruction, /Берилди[\s\S]*Табуу керек[\s\S]*Формула[\s\S]*Чыгаруу[\s\S]*Жооп/);
  // Free тарифте эксперимент жана тест жабык
  assert.equal((await s.call('POST', '/api/ai', { token: a.token, body: { ...msg, mode: 'experiment' } })).body.error, 'ai_pro');
  assert.equal((await s.call('POST', '/api/ai/quiz', { token: a.token, body: { topic: 'Тыгыздык' } })).body.error, 'ai_pro');
  // күндүк чек (free: 2)
  assert.equal((await s.call('POST', '/api/ai', { token: a.token, body: msg })).body.error, 'ai_limit');
  assert.equal((await s.call('GET', '/api/ai', { token: a.token })).body.used, 2);
  assert.equal((await s.call('POST', '/api/ai', { token: a.token, body: { ...msg, mode: 'hack' } })).status, 400);
  assert.equal((await s.call('POST', '/api/ai', { token: a.token, body: { ...msg, grade: 12 } })).status, 400);
  // AI ката берсе: окуучуга түшүнүктүү код, суроо эсептелбейт
  const b = await s.user();
  gem.fail = { status: 429 };
  assert.deepEqual(JSON.parse((await s.call('POST', '/api/ai', { token: b.token, body: msg })).body.trim()), { error: 'ai_busy' });
  gem.fail = { status: 403 };
  assert.deepEqual(JSON.parse((await s.call('POST', '/api/ai', { token: b.token, body: msg })).body.trim()), { error: 'ai_key' });
  gem.fail = { block: true };
  assert.deepEqual(JSON.parse((await s.call('POST', '/api/ai', { token: b.token, body: msg })).body.trim()), { error: 'ai_blocked' });
  gem.fail = null;
  assert.equal((await s.call('GET', '/api/ai', { token: b.token })).body.used, 0);
});

test('AI тест генератору, Pro тариф жана админдин AI башкаруусу', async () => {
  const admin = await s.user({ role: 'admin' });
  const st = await s.user();
  const quiz = (body, token = st.token) => s.call('POST', '/api/ai/quiz', { token, body });
  // админ окуучуга Pro берет
  assert.equal((await s.call('PATCH', `/api/admin/users/${st.id}/ai-plan`, { token: st.token, body: { plan: 'pro' } })).status, 403);
  const pl = await s.call('PATCH', `/api/admin/users/${st.id}/ai-plan`, { token: admin.token, body: { plan: 'pro' } });
  assert.equal(pl.body.user.ai_plan, 'pro');
  const stat = (await s.call('GET', '/api/ai', { token: st.token })).body;
  assert.deepEqual([stat.plan, stat.limit, stat.modes.quiz, stat.modes.experiment], ['pro', 4, true, true]);
  // тест: схема, суроолордун саны, бузук суроолор алынып салынат
  const q = await quiz({ topic: 'Тыгыздык', grade: 8, count: 5, lang: 'en' });
  assert.equal(q.status, 200);
  assert.equal(q.body.questions.length, 5);
  assert.ok(q.body.questions.every((x) => x.options.length === 4 && x.answer >= 0 && x.answer < 4 && x.explanation));
  const call = gem.calls.at(-1);
  assert.equal(call.config.responseMimeType, 'application/json');
  assert.equal(call.config.responseJsonSchema.properties.questions.minItems, 5);
  assert.match(call.config.systemInstruction, /Write everything in English/);
  assert.match(call.contents[0].parts[0].text, /Grade: 8\. Topic: Тыгыздык\. Number of questions: 5/);
  assert.equal((await quiz({ topic: 'Тыгыздык', count: 7 })).status, 400);
  assert.equal((await quiz({ topic: '' })).body.error, 'required');
  gem.badQuiz = true;
  assert.equal((await quiz({ topic: 'Кысым', count: 5 })).body.error, 'ai_failed');
  gem.badQuiz = false;
  assert.equal((await s.call('POST', '/api/ai', { token: st.token, body: { messages: [{ role: 'user', content: 'Маятник' }], mode: 'experiment' } })).status, 200);
  assert.match(gem.calls.at(-1).config.systemInstruction, /Коопсуздук/);

  // админ: статистика (тексти жок), жөндөөлөр, AI'ды өчүрүү
  assert.equal((await s.call('GET', '/api/admin/ai', { token: st.token })).status, 403);
  const ov = (await s.call('GET', '/api/admin/ai', { token: admin.token })).body;
  assert.deepEqual([ov.ready, ov.provider, ov.model], [true, 'gemini', 'test-gemini-model']);
  assert.ok(ov.stats.week >= 3 && ov.stats.byMode.some((m) => m.mode === 'quiz'));
  const me = ov.users.find((x) => x.id === st.id);
  assert.ok(me.week >= 3);
  assert.ok(!JSON.stringify(ov).includes('Маятник'), 'суроонун тексти сакталбайт');
  assert.equal((await s.call('PATCH', '/api/admin/ai', { token: admin.token, body: { freeModes: ['chat', 'nope'] } })).status, 400);
  assert.equal((await s.call('PATCH', '/api/admin/ai', { token: admin.token, body: { role: 'admin' } })).status, 400);
  const off = await s.call('PATCH', '/api/admin/ai', { token: admin.token, body: { enabled: false } });
  assert.equal(off.body.settings.enabled, false);
  assert.equal((await s.call('POST', '/api/ai', { token: st.token, body: { messages: [{ role: 'user', content: 'x' }] } })).body.error, 'ai_disabled');
  assert.equal((await s.call('GET', '/api/ai')).body.enabled, false);
  await s.call('PATCH', '/api/admin/ai', { token: admin.token, body: { enabled: true, freeModes: ['chat', 'solver', 'quiz'], freeLimit: 5 } });
  const free = await s.user();
  const fs2 = (await s.call('GET', '/api/ai', { token: free.token })).body;
  assert.deepEqual([fs2.limit, fs2.modes.quiz, fs2.modes.experiment], [5, true, false]);
  assert.equal((await s.call('PATCH', `/api/admin/users/${st.id}/ai-plan`, { token: admin.token, body: { plan: 'gold' } })).status, 400);
  await s.call('PATCH', '/api/admin/ai', { token: admin.token, body: { freeModes: ['chat', 'solver'], freeLimit: 2 } });
});

test('белгисиз маршрут жана production жөндөөлөрү', async () => {
  assert.deepEqual((await s.call('GET', '/api/nope')).body, { error: 'not_found' });
  const { loadConfig } = await import('../src/config/env.js');
  assert.throws(() => loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgres://x', JWT_SECRET: 'change_this_secret' }), /JWT_SECRET/);
  assert.throws(() => loadConfig({ JWT_SECRET: 'x'.repeat(40) }), /DATABASE_URL/);
  assert.throws(() => loadConfig({ RENDER: 'true', DATABASE_URL: 'postgres://x' }), /JWT_SECRET/); // Render'де NODE_ENV жок болсо да
  assert.deepEqual(loadConfig({ DATABASE_URL: 'postgres://x', CLIENT_URL: 'http://a.kg/, https://b.kg' }).clientUrls, ['http://a.kg', 'https://b.kg']);
});

test('Telegram: токен жок болсо эч нерсе жөнөтүлбөйт, ката каттоону токтотпойт', async () => {
  const { createNotifier } = await import('../src/services/notifyService.js');
  let calls = 0;
  const off = createNotifier({ telegramToken: '', telegramAdminChat: '1' }, async () => { calls++; });
  assert.equal(off.ready, false);
  assert.equal(await off.send('1', 'x'), false);
  const broken = createNotifier({ telegramToken: 'T', telegramAdminChat: '1' }, async () => { calls++; throw new Error('network'); });
  const orig = console.error; console.error = () => {};
  try { assert.equal(await broken.send('1', 'x'), false); } finally { console.error = orig; }
  assert.equal(calls, 1);
});

test('миграция 002: эски student/suspended маанилери user/blocked болот, кайра иштетсе ката жок', async () => {
  // 001'дин абалын кайра түзөбүз: эски чектөөлөр жана эски маанилер, анан 002 кайра иштейт
  await s.db.query(`alter table users drop constraint users_role_check; alter table users drop constraint users_access_status_check;
    alter table users alter column role set default 'student'`);
  const { rows: [old] } = await s.db.query("insert into users (email, password_hash, first_name, last_name, role, access_status) values ('old@x.kg', 'h', 'a', 'b', 'student', 'suspended') returning id");
  await s.db.query("delete from schema_migrations where name like '002%'");
  await migrate(s.db);
  await migrate(s.db);
  const { rows: [conv] } = await s.db.query('select role, access_status from users where id = $1', [old.id]);
  assert.deepEqual([conv.role, conv.access_status], ['user', 'blocked']);
  const { rows: [m] } = await s.db.query("select count(*)::int as n from schema_migrations where name like '002%'");
  assert.equal(m.n, 1);
  await assert.rejects(s.db.query("insert into users (email, password_hash, first_name, last_name, role) values ('r@x.kg', 'h', 'a', 'b', 'student')"));
  await assert.rejects(s.db.query("insert into users (email, password_hash, first_name, last_name, access_status) values ('r@x.kg', 'h', 'a', 'b', 'suspended')"));
  await assert.rejects(s.db.query("insert into users (email, password_hash, first_name, last_name, phone) values ('r@x.kg', 'h', 'a', 'b', 'abc')"));
  const { rows: [d] } = await s.db.query("insert into users (email, password_hash, first_name, last_name) values ('r@x.kg', 'h', 'a', 'b') returning role, access_status");
  assert.deepEqual([d.role, d.access_status], ['user', 'pending']);
});

test('ADMIN_EMAIL/ADMIN_PASSWORD: админ бир жолу түзүлөт, дубликат жок, пароль кайра жазылбайт, алсыз пароль жана бөтөн аккаунт кабыл алынбайт', async () => {
  const { ensureAdmin } = await import('../src/services/adminSeed.js');
  const errs = [];
  const log = { log: () => {}, error: (m) => errs.push(m) };
  const cfg = { adminEmail: ' Boss@FizOyun.kg ', adminPassword: 'Kuchtuu-parol-2026', bcryptRounds: 10 };
  assert.equal(await ensureAdmin(s.db, {}, log), 'skipped');
  assert.equal(await ensureAdmin(s.db, { ...cfg, adminPassword: 'ChangeThisPassword123!' }, log), 'invalid');
  assert.equal(await ensureAdmin(s.db, { ...cfg, adminPassword: 'short1' }, log), 'invalid');
  assert.equal(await ensureAdmin(s.db, { ...cfg, adminPassword: '' }, log), 'invalid');
  assert.equal(await ensureAdmin(s.db, cfg, log), 'created');
  assert.equal(await ensureAdmin(s.db, cfg, log), 'exists');
  await Promise.all([ensureAdmin(s.db, cfg, log), ensureAdmin(s.db, cfg, log)]);
  const rows = (await s.db.query("select role, access_status, password_hash from users where email = 'boss@fizoyun.kg'")).rows;
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].role, rows[0].access_status], ['admin', 'approved']);
  assert.match(rows[0].password_hash, /^\$2[aby]\$/);
  assert.ok(!rows[0].password_hash.includes('Kuchtuu'));
  // админ кирип, паролун алмаштырат; сервер кайра ишке киргенде эски пароль кайтып келбейт
  const login = (path, email, password) => s.call('POST', `/api/auth/${path}`, { body: { email, password } });
  const a = await login('admin-login', 'boss@fizoyun.kg', cfg.adminPassword);
  assert.equal(a.status, 200);
  assert.equal(a.body.user.role, 'admin');
  assert.equal((await s.call('GET', '/api/admin/users', { token: a.body.token })).status, 200);
  assert.equal((await s.call('PATCH', '/api/auth/password', { token: a.body.token, body: { current_password: cfg.adminPassword, password: 'Jany-parol-2027' } })).status, 200);
  assert.equal(await ensureAdmin(s.db, cfg, log), 'exists');
  assert.equal((await login('admin-login', 'boss@fizoyun.kg', cfg.adminPassword)).body.error, 'bad_login');
  assert.equal((await login('admin-login', 'boss@fizoyun.kg', 'Jany-parol-2027')).status, 200);
  // ADMIN_EMAIL менен мурда катталган (өтүнүчү күтүп турган) аккаунт админ болот, бирок паролу ADMIN_PASSWORD'го алмашат:
  // email'ди алдын ала каттатып алган адам өз паролу менен кире албайт, дубликат түзүлбөйт
  const early = await s.call('POST', '/api/auth/register', { body: { first_name: 'Эрте', last_name: 'Катталган', email: 'early@fizoyun.kg', phone: '+996700999888', password: 'early-pass-1' } });
  assert.equal(early.status, 201);
  const oldToken = (await import('../src/utils/jwt.js')).signToken((await s.db.query("select * from users where email = 'early@fizoyun.kg'")).rows[0], s.config);
  assert.equal(await ensureAdmin(s.db, { ...cfg, adminEmail: 'early@fizoyun.kg' }, log), 'promoted');
  const er = (await s.db.query("select role, access_status from users where email = 'early@fizoyun.kg'")).rows;
  assert.deepEqual([er.length, er[0].role, er[0].access_status], [1, 'admin', 'approved']);
  assert.equal((await login('admin-login', 'early@fizoyun.kg', 'early-pass-1')).body.error, 'bad_login');
  assert.equal((await login('admin-login', 'early@fizoyun.kg', cfg.adminPassword)).status, 200);
  assert.equal((await s.call('GET', '/api/auth/me', { token: oldToken })).status, 401);
  assert.equal(await ensureAdmin(s.db, { ...cfg, adminEmail: 'early@fizoyun.kg' }, log), 'exists');
  assert.deepEqual(errs.filter((m) => !/ADMIN_PASSWORD|ADMIN_EMAIL жана/.test(m)), []);
});

test('админдин кирүүсү: окуучу жана мугалим туура пароль менен да токен албайт', async () => {
  const st = await s.user();
  const r = await s.call('POST', '/api/auth/admin-login', { body: { email: st.email, password: st.password } });
  assert.deepEqual([r.status, r.body.error, r.body.token], [403, 'not_admin', undefined]);
  const te = await s.user({ role: 'teacher' });
  assert.equal((await s.call('POST', '/api/auth/admin-login', { body: { email: te.email, password: te.password } })).body.error, 'not_admin');
  assert.equal((await s.call('POST', '/api/auth/admin-login', { body: { email: st.email, password: 'wrong-pass-1' } })).body.error, 'bad_login');
  assert.equal((await s.call('POST', '/api/auth/admin-login', { body: { email: 'nobody@x.kg', password: 'wrong-pass-1' } })).body.error, 'bad_login');
  // /admin жана /admin/login даректери сайттын ичиндеги бетке өтөт
  const red = await fetch(`${s.base}/admin/login`, { redirect: 'manual' });
  assert.deepEqual([red.status, red.headers.get('location')], [302, '/#admin/login']);
});
test('төлөм: STANDARD 500 сом, каттоо → QR → WhatsApp → админ тастыктайт → кирет', async () => {
  const admin = await s.user({ role: 'admin' });
  const pay = (method, path, payToken, body) => s.call(method, `/api/payment${path}`, { body, headers: payToken ? { 'X-Payment-Token': payToken } : {} });
  // админдин жөндөөлөрү: студент өзгөртө албайт, WhatsApp номери текшерилет, тарифтин баасы
  const st0 = await s.user();
  // демейки: бир гана STANDARD, 500 сом, WhatsApp — QR'дагы номер
  const def = (await pay('GET', '/settings')).body;
  assert.deepEqual([def.tariffs, def.currency, def.whatsapp], [[{ id: 'standard', price: 500 }], 'сом', '996500140478']);
  assert.equal((await s.call('PATCH', '/api/admin/payment-settings', { token: st0.token, body: { whatsapp: '996700000000' } })).status, 403);
  assert.equal((await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { whatsapp: '12' } })).body.error, 'bad_phone');
  assert.equal((await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { qr: 'x' } })).status, 400);
  const set = await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { whatsapp: '+996 (700) 12-34-56', message: 'Mbank аркылуу төлөңүз', tariffs: { standard: { price: 600 } } } });
  assert.deepEqual([set.body.settings.whatsapp, set.body.settings.tariffs], ['996700123456', { standard: { price: 600 } }]);
  // Pro тариф жок
  assert.equal((await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { tariffs: { pro: { price: 900 } } } })).status, 400);
  await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { tariffs: { standard: { price: 500 } } } });
  // QR: сүрөт гана, эскиси алмашат
  const bad = new FormData();
  bad.set('file', new Blob(['<svg/>'], { type: 'image/svg+xml' }), 'qr.svg');
  assert.equal((await s.call('POST', '/api/admin/payment-settings/qr', { token: admin.token, raw: bad })).body.error, 'bad_image');
  const png = () => { const f = new FormData(); f.set('file', new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')], { type: 'image/png' }), 'qr.png'); return f; };
  const q1 = (await s.call('POST', '/api/admin/payment-settings/qr', { token: admin.token, raw: png() })).body.settings.qr;
  const q2 = (await s.call('POST', '/api/admin/payment-settings/qr', { token: admin.token, raw: png() })).body.settings.qr;
  assert.notEqual(q1, q2);
  assert.equal((await s.db.query("select count(*)::int as n from files where kind = 'payment_qr'")).rows[0].n, 1);
  const cfg = (await pay('GET', '/settings')).body;
  assert.deepEqual([cfg.whatsapp, cfg.qr, cfg.tariffs.map((x) => `${x.id}:${x.price}`).join()], ['996700123456', `payment/qr?v=${q2}`, 'standard:500']);
  const img = await s.call('GET', `/api/${cfg.qr}`);
  assert.equal(img.headers.get('content-type'), 'image/png');

  // каттоо: кадимки токен жок, төлөм токени бар; тариф дайыма STANDARD (Pro'ну сураса — 400)
  const email = `pay-${Date.now()}@example.com`;
  const regBody = { first_name: 'Төлөөчү', last_name: 'Окуучу', email, phone: '+996700555666', password: 'pay-pass-12' };
  assert.equal((await s.call('POST', '/api/auth/register', { body: { ...regBody, tariff: 'pro' } })).status, 400);
  const reg = await s.call('POST', '/api/auth/register', { body: regBody });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.token, undefined);
  assert.deepEqual([reg.body.payment.tariff, reg.body.payment.amount, reg.body.payment.status], ['standard', 500, 'awaiting']);
  const pt = reg.body.payment_token;
  // төлөм токени сессия эмес: башка API'ге кирбейт
  assert.equal((await s.call('GET', '/api/auth/me', { token: pt })).status, 401);
  assert.equal((await s.call('GET', '/api/lessons/2', { headers: { 'X-Payment-Token': pt } })).status, 401);
  assert.equal((await pay('GET', '/me')).body.error, 'need_login');
  assert.equal((await pay('GET', '/me', 'x'.repeat(40))).body.error, 'session_expired');
  const me = (await pay('GET', '/me', pt)).body;
  assert.deepEqual([me.user.email, me.user.status, me.payment.status], [email, 'pending', 'awaiting']);
  // тарифти алмаштыруучу маршрут жок
  assert.equal((await pay('PATCH', '/me', pt, { tariff: 'standard' })).status, 404);
  // кирүү: уруксат жок, бирок төлөм токени кайтат
  const login = await s.call('POST', '/api/auth/login', { body: { email, password: 'pay-pass-12' } });
  assert.deepEqual([login.status, login.body.error, typeof login.body.payment_token, login.body.token], [403, 'account_pending', 'string', undefined]);
  // «чекти жөнөттүм» — сайт ачылбайт
  assert.equal((await pay('POST', '/me/receipt-sent', pt)).body.payment.status, 'receipt_sent');
  assert.equal((await s.call('POST', '/api/auth/login', { body: { email, password: 'pay-pass-12' } })).body.error, 'account_pending');
  const row = (await s.db.query('select id from users where email = $1', [email])).rows[0];
  // админ: тизме, текшерүү, четке кагуу (себеби окуучуга көрүнөт), кайра жөнөтүү
  assert.equal((await s.call('GET', '/api/admin/payments', { token: st0.token })).status, 403);
  assert.equal((await s.call('PATCH', `/api/admin/payments/${row.id}`, { token: st0.token, body: { status: 'confirmed' } })).status, 403);
  const list = (await s.call('GET', '/api/admin/payments', { token: admin.token })).body;
  const mine = list.payments.find((x) => x.id === row.id);
  assert.deepEqual([mine.email, mine.tariff, mine.amount, mine.status, !!mine.created_at, list.currency], [email, 'standard', 500, 'receipt_sent', true, 'сом']);
  assert.equal((await s.call('PATCH', `/api/admin/payments/${row.id}`, { token: admin.token, body: { status: 'reviewing' } })).body.payment.status, 'reviewing');
  assert.equal((await pay('POST', '/me/receipt-sent', pt)).body.error, 'payment_locked');
  assert.equal((await s.call('PATCH', `/api/admin/payments/${row.id}`, { token: admin.token, body: { status: 'rejected', reason: 'Чек табылган жок' } })).body.payment.status, 'rejected');
  const rej = (await pay('GET', '/me', pt)).body.payment;
  assert.deepEqual([rej.status, rej.reason], ['rejected', 'Чек табылган жок']);
  assert.equal((await s.call('POST', '/api/auth/login', { body: { email, password: 'pay-pass-12' } })).body.error, 'account_pending');
  // админ бааны өзгөртсө, чекти кайра жөнөткөндө сумма жаңырат
  await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { tariffs: { standard: { price: 550 } } } });
  assert.equal((await pay('POST', '/me/receipt-sent', pt)).body.payment.amount, 550);
  await s.call('PATCH', '/api/admin/payment-settings', { token: admin.token, body: { tariffs: { standard: { price: 500 } } } });
  // админдин «Колдонуучулар» тизмесинде тарифи жана төлөмдүн абалы
  const inList = (await s.call('GET', '/api/admin/users', { token: admin.token })).body.users.find((x) => x.id === row.id);
  assert.deepEqual([inList.tariff, inList.payment_status], ['standard', 'receipt_sent']);
  // тастыктоо: аккаунт ачылат, STANDARD активдүү; AI планы өзгөрбөйт (Free)
  const ok = await s.call('PATCH', `/api/admin/payments/${row.id}`, { token: admin.token, body: { status: 'confirmed' } });
  assert.deepEqual([ok.body.payment.status, ok.body.payment.tariff, ok.body.user.status, ok.body.user.ai_plan], ['confirmed', 'standard', 'approved', 'free']);
  const in2 = await s.call('POST', '/api/auth/login', { body: { email, password: 'pay-pass-12' } });
  assert.equal(in2.status, 200);
  assert.equal((await s.call('GET', '/api/lessons/2', { token: in2.body.token })).status, 200);
  assert.equal((await s.call('GET', '/api/ai', { token: in2.body.token })).body.plan, 'free');
  assert.equal((await s.call('GET', '/api/payment/me', { token: in2.body.token })).body.payment.status, 'confirmed');
  assert.equal((await pay('POST', '/me/receipt-sent', pt)).body.error, 'payment_locked');
  const logs = (await s.call('GET', '/api/admin/logs', { token: admin.token })).body.logs.map((l) => l.action);
  assert.ok(['payment:confirmed', 'payment:rejected', 'payment:settings', 'payment:qr'].every((a) => logs.includes(a)));
  // мурда катталган (төлөм жазуусу жок) pending окуучуга жазуу өзү түзүлөт; бөгөттөлгөнгө төлөм баракчасы жабык
  const old = await s.user({ status: 'pending' });
  await s.db.query('delete from payments where user_id = $1', [old.id]);
  const { signPayToken } = await import('../src/utils/jwt.js');
  const oldRow = (await s.db.query('select * from users where id = $1', [old.id])).rows[0];
  assert.equal((await pay('GET', '/me', signPayToken(oldRow, s.config))).body.payment.tariff, 'standard');
  await s.db.query("update users set access_status = 'blocked' where id = $1", [old.id]);
  assert.equal((await pay('GET', '/me', signPayToken(oldRow, s.config))).body.error, 'account_blocked');
  // QR өчүрүлсө — 404
  await s.call('DELETE', '/api/admin/payment-settings/qr', { token: admin.token });
  assert.equal((await s.call('GET', `/api/${cfg.qr}`)).status, 404);
});

test('төлөм: тастыкталган төлөм өзгөрбөйт; «Колдонуучулар» бөлүмүнөн төлөмсүз уруксат — «Төлөмсүз уруксат» болуп белгиленет', async () => {
  const admin = await s.user({ role: 'admin' });
  const reg = async (tag) => (await s.call('POST', '/api/auth/register', { body: { first_name: 'Төлөм', last_name: tag, email: `pay.${tag}.${Date.now()}@example.com`, phone: '+996700111222', password: 'secret-pass-1' } })).body.user;
  // 1) тастыкталган төлөмдү четке кагууга же кайра текшерүүгө болбойт, аккаунт ачык бойдон калат
  const a = await reg('a');
  assert.equal((await s.call('PATCH', `/api/admin/payments/${a.id}`, { token: admin.token, body: { status: 'confirmed' } })).status, 200);
  for (const status of ['rejected', 'reviewing']) {
    const r = await s.call('PATCH', `/api/admin/payments/${a.id}`, { token: admin.token, body: { status, reason: 'Чек жасалма' } });
    assert.deepEqual([r.status, r.body.error], [409, 'payment_locked']);
  }
  const pa = (await s.db.query('select p.status, p.waived, u.access_status from payments p join users u on u.id = p.user_id where p.user_id = $1', [a.id])).rows[0];
  assert.deepEqual(pa, { status: 'confirmed', waived: false, access_status: 'approved' });
  // жасалма чек кийин билинсе — бөгөттөө иштейт
  assert.equal((await s.call('PATCH', `/api/admin/users/${a.id}/access`, { token: admin.token, body: { status: 'blocked' } })).body.user.status, 'blocked');
  // 2) админ «Кабыл алуу» менен төлөмсүз уруксат берсе — төлөм тастыкталган жана waived
  const b = await reg('b');
  assert.equal((await s.call('PATCH', `/api/admin/users/${b.id}/access`, { token: admin.token, body: { status: 'approved' } })).status, 200);
  const listed = (await s.call('GET', '/api/admin/users', { token: admin.token })).body.users.find((x) => x.id === b.id);
  assert.deepEqual([listed.payment_status, listed.payment_waived], ['confirmed', true]);
  const pays = (await s.call('GET', '/api/admin/payments', { token: admin.token })).body.payments;
  assert.deepEqual([pays.find((x) => x.id === b.id).waived, pays.find((x) => x.id === a.id).waived], [true, false]);
  // окуучунун өзүнүн төлөм баракчасында — тастыкталган
  const login = await s.call('POST', '/api/auth/login', { body: { email: listed.email, password: 'secret-pass-1' } });
  assert.equal((await s.call('GET', '/api/payment/me', { token: login.body.token })).body.payment.status, 'confirmed');
  // 3) уруксат четке кагылып, кайра берилсе да, тастыкталган (акчалуу) төлөм waived болуп калбайт
  const c = await reg('c');
  await s.call('PATCH', `/api/admin/payments/${c.id}`, { token: admin.token, body: { status: 'confirmed' } });
  await s.call('PATCH', `/api/admin/users/${c.id}/access`, { token: admin.token, body: { status: 'blocked' } });
  await s.call('PATCH', `/api/admin/users/${c.id}/access`, { token: admin.token, body: { status: 'approved' } });
  assert.equal((await s.db.query('select waived from payments where user_id = $1', [c.id])).rows[0].waived, false);
  // 4) мугалим болуп калган колдонуучунун эски төлөмү админде «күтүлүүдө» болуп көрүнбөйт
  const d = await reg('d');
  await s.call('PATCH', `/api/admin/users/${d.id}/role`, { token: admin.token, body: { role: 'teacher' } });
  const td = (await s.call('GET', '/api/admin/users', { token: admin.token })).body.users.find((x) => x.id === d.id);
  assert.deepEqual([td.tariff, td.payment_status], [null, null]);
  assert.equal((await s.call('GET', '/api/admin/payments', { token: admin.token })).body.payments.some((x) => x.id === d.id), false);
});

test('кирүүнүн чеги: бир IP дарегинен бүт класс кире алат; бир аккаунтка туура эмес пароль 10 жолудан кийин токтотулат', async () => {
  const t = await startTestServer({ limits: {} }); // демейки чектер (production'догудай)
  try {
    // 25 окуучу бир IP'ден катталып, кирет (мурда 20-аракеттен кийин баары бөгөттөлчү)
    const kids = [];
    for (let i = 0; i < 25; i++) kids.push(await t.user());
    for (const k of kids) assert.equal((await t.call('POST', '/api/auth/login', { body: { email: k.email, password: k.password } })).status, 200);
    // бир аккаунтка паролду тандоо: 10 туура эмес аракеттен кийин 429
    const v = kids[0];
    for (let i = 0; i < 10; i++) assert.equal((await t.call('POST', '/api/auth/login', { body: { email: v.email, password: 'wrong-pass-' + i } })).status, 401);
    assert.equal((await t.call('POST', '/api/auth/login', { body: { email: v.email, password: v.password } })).body.error, 'too_many');
    // ал эми классташы ошол эле IP'ден кире берет
    assert.equal((await t.call('POST', '/api/auth/login', { body: { email: kids[1].email, password: kids[1].password } })).status, 200);
    // email'дин чоң-кичине тамгасы же боштугу чекти айланып өтпөйт
    assert.equal((await t.call('POST', '/api/auth/login', { body: { email: `  ${v.email.toUpperCase()} `, password: 'x' } })).body.error, 'too_many');
  } finally { await t.close(); }
});
