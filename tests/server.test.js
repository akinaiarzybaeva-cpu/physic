/* Сервердин тесттери: npm test. Маалымат базасы эстутумда, AI — жасалма клиент менен (интернетсиз). */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { createAi } from '../server/ai.js';
import { createApp } from '../server/app.js';

const servers = [];
async function serve(ai, env = { TEACHER_CODE: 'мугалим-коду' }) {
  const s = createApp({ db: openDb(':memory:'), ai, dist: 'dist', env });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); });
  servers.push(s);
  return `http://127.0.0.1:${s.address().port}`;
}
const client = (base) => {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), cookie, ...headers }, body: body && JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const raw = await r.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = raw; }
    return { status: r.status, data, set };
  };
};
const reg = (c, role, login, code) => c('POST', '/api/register', { role, name: `Аты ${login}`, login, password: 'parol-12345', code });

let base, teacher, other, pupil, pupil2, cls, testId, taskId;
before(async () => {
  base = await serve(createAi({}));
  [teacher, other, pupil, pupil2] = [1, 2, 3, 4].map(() => client(base));
  assert.equal((await reg(teacher, 'teacher', 'teacher1', 'мугалим-коду')).status, 200);
  assert.equal((await reg(other, 'teacher', 'teacher2', 'мугалим-коду')).status, 200);
  cls = (await teacher('POST', '/api/classes', { name: '7-А' })).data;
  assert.equal((await reg(pupil, 'student', 'pupil1', cls.code)).status, 200);
  assert.equal((await reg(pupil2, 'student', 'pupil2', cls.code.toLowerCase())).status, 200);
});
after(() => servers.forEach((s) => { s.closeAllConnections(); s.close(); }));

test('катталуу: код, логин, пароль текшерилет', async () => {
  const c = client(base);
  assert.equal((await reg(c, 'teacher', 'fake', 'ката')).data.error, 'bad_teacher_code');
  assert.equal((await reg(c, 'student', 'fake', 'ЖОККОД')).data.error, 'bad_class_code');
  assert.equal((await reg(c, 'student', 'pupil1', cls.code)).data.error, 'login_taken');
  assert.equal((await reg(c, 'student', 'а б', cls.code)).data.error, 'bad_login_format');
  assert.equal((await c('POST', '/api/register', { role: 'student', name: 'А', login: 'abc', password: '123', code: cls.code })).data.error, 'bad_password');
  const closed = client(await serve(createAi({}), {}));
  assert.equal((await reg(closed, 'teacher', 'abc', '')).data.error, 'teacher_closed');
});

test('кирүү, чыгуу, cookie жана бөтөн сайттан суроо', async () => {
  const c = client(base);
  assert.equal((await c('POST', '/api/login', { login: 'pupil1', password: 'ката' })).status, 401);
  const r = await c('POST', '/api/login', { login: 'PUPIL1', password: 'parol-12345' });
  assert.equal(r.data.user.role, 'student');
  assert.match(r.set, /HttpOnly; SameSite=Strict/);
  assert.equal(JSON.stringify(r.data).includes('pass'), false);
  assert.equal((await c('POST', '/api/logout', {}, { origin: 'http://evil.example' })).status, 403);
  await c('POST', '/api/logout', {});
  assert.equal((await c('GET', '/api/me')).data.user, null);
});

test('паролду тандоо чектелет', async () => {
  const c = client(base);
  let last;
  for (let i = 0; i < 14; i++) last = await c('POST', '/api/login', { login: 'nobody', password: 'x' + i });
  assert.equal(last.status, 429);
});

test('ролдор жана ээлик', async () => {
  assert.equal((await client(base)('GET', '/api/classes')).status, 401);
  assert.equal((await pupil('GET', '/api/classes')).status, 403);
  assert.equal((await teacher('GET', '/api/ranking')).status, 403);
  assert.equal((await other('GET', `/api/classes/${cls.id}`)).status, 404);
  assert.equal((await other('DELETE', `/api/classes/${cls.id}`)).status, 404);
  const { id } = (await teacher('GET', `/api/classes/${cls.id}`)).data.students[0];
  assert.equal((await other('DELETE', `/api/students/${id}`)).status, 404);
  assert.equal((await other('POST', `/api/students/${id}`, { password: 'uurdalgan-parol' })).status, 404);
  assert.equal((await teacher('DELETE', `/api/classes/${cls.id}`)).data.error, 'class_not_empty');
});

test('прогресс, рейтинг жана бузук маалымат', async () => {
  const data = { xp: 120, lessons: { 5: 1 }, tests: { 5: { ok: 4, total: 5 }, '<img>': { ok: 1, total: 1 }, 6: { ok: '<b>', total: 5 } } };
  assert.equal((await pupil('PUT', '/api/progress', { data })).status, 200);
  assert.deepEqual((await pupil('GET', '/api/progress')).data.data, data);
  assert.equal((await pupil('PUT', '/api/progress', { data: { xp: -1 } })).status, 400);
  const r = (await pupil2('GET', '/api/ranking')).data;
  assert.equal(r.place, 2);
  assert.equal(r.total, 2);
  assert.deepEqual(r.rows.map((x) => [x.xp, x.me]), [[120, false], [0, true]]);
  const s = (await teacher('GET', `/api/classes/${cls.id}`)).data.students.find((x) => x.login === 'pupil1');
  assert.deepEqual(s.tests, [[5, 4, 5]]);
  assert.equal(s.avg, 80);
});

test('тест түзүү → тапшыруу → текшерүү', async () => {
  const questions = [{ q: 'v = ?', type: 'choice', options: ['s / t', 's · t'], answer: 0 }, { q: 'Инерция деген эмне?', type: 'open' }];
  assert.equal((await teacher('POST', '/api/tests', { title: 'Бош', questions: [] })).data.error, 'bad_test');
  testId = (await teacher('POST', '/api/tests', { title: 'Кыймыл', questions })).data.id;
  assert.ok(testId);
  assert.equal((await other('POST', '/api/assignments', { classId: cls.id, testId })).status, 404);
  taskId = (await teacher('POST', '/api/assignments', { classId: cls.id, testId, due: '2027-01-15' })).data.id;
  assert.equal((await teacher('DELETE', `/api/tests/${testId}`)).data.error, 'test_used');

  const shown = (await pupil('GET', `/api/my/assignments/${taskId}`)).data;
  assert.equal(shown.questions.some((q) => 'answer' in q), false, 'туура жооп алдын ала берилбейт');
  assert.equal((await pupil('POST', `/api/my/assignments/${taskId}`, { answers: [0, 'Ылдамдыгын сактоо'] })).status, 200);
  assert.equal((await pupil('POST', `/api/my/assignments/${taskId}`, { answers: [0, ''] })).data.error, 'already_sent');
  assert.deepEqual((await pupil('GET', '/api/my/assignments')).data.list[0].score, { ok: 1, total: 2, pending: true });

  const sub = (await teacher('GET', `/api/assignments/${taskId}`)).data.students.find((s) => s.submission).submission;
  assert.equal((await other('POST', `/api/submissions/${sub.id}`, { points: [1, 1] })).status, 404);
  assert.equal((await teacher('POST', `/api/submissions/${sub.id}`, { points: [0, 1], comment: 'Жакшы!' })).status, 200);
  const done = (await pupil('GET', '/api/my/assignments')).data.list[0];
  assert.deepEqual(done.score, { ok: 2, total: 2, pending: false }, 'тандоо суроосунун упайы өзгөрбөйт');
  assert.equal(done.comment, 'Жакшы!');
});

test('башка класстын окуучусу тапшырманы көрбөйт', async () => {
  const c2 = (await other('POST', '/api/classes', { name: '7-Б' })).data;
  const stranger = client(base);
  await reg(stranger, 'student', 'stranger', c2.code);
  assert.equal((await stranger('GET', `/api/my/assignments/${taskId}`)).status, 404);
  assert.equal((await stranger('GET', '/api/ranking')).data.rows.length, 1);
});

test('сабак тапшырмасы прогресстен белгиленет', async () => {
  await teacher('POST', '/api/assignments', { classId: cls.id, lesson: 5 });
  assert.equal((await teacher('POST', '/api/assignments', { classId: cls.id, lesson: 69 })).status, 400);
  assert.equal((await pupil('GET', '/api/my/assignments')).data.list[0].done, true);
  assert.equal((await pupil2('GET', '/api/my/assignments')).data.list[0].done, false);
});

test('мугалим паролду жаңыртса, эски сессия жабылат', async () => {
  const s = (await teacher('GET', `/api/classes/${cls.id}`)).data.students.find((x) => x.login === 'pupil2');
  assert.equal((await teacher('POST', `/api/students/${s.id}`, { password: 'jany-parol-1' })).status, 200);
  assert.equal((await pupil2('GET', '/api/ranking')).status, 401);
  assert.equal((await pupil2('POST', '/api/login', { login: 'pupil2', password: 'jany-parol-1' })).status, 200);
});

test('бузук суроолор серверди кулатпайт', async () => {
  const r = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(r.status, 400);
  assert.equal((await pupil('GET', '/api/jok')).status, 404);
  assert.equal((await pupil('GET', '/..%2fpackage.json')).status, 404);
  assert.equal((await pupil('GET', '/%E0%A4%A')).status, 400);
});

test('AI: ачкычсыз өчүк экенин ачык айтат', async () => {
  assert.equal((await pupil('GET', '/api/ai')).data.ready, false);
  const r = await pupil('POST', '/api/ai', { messages: [{ role: 'user', content: 'Салам' }] });
  assert.deepEqual([r.status, r.data.error], [503, 'ai_off']);
});

test('AI: жооп агымы, күндүк чек жана ката', async () => {
  let sent;
  let broken = false;
  const fake = { beta: { messages: { stream(params) {
    sent = params;
    return {
      async* [Symbol.asyncIterator]() {
        if (broken) throw new Error('үзүлдү');
        for (const text of ['Күч ', 'деген эмне?']) yield { type: 'content_block_delta', delta: { type: 'text_delta', text } };
      },
      finalMessage: async () => ({ stop_reason: 'end_turn' }),
    };
  } } } };
  const url = await serve(createAi({ AI_DAILY_LIMIT: '2' }, fake));
  const t = client(url);
  const ask = () => t('POST', '/api/ai', { lang: 'ky', messages: [{ role: 'user', content: 'Күч эмне?' }] });
  assert.equal((await ask()).status, 401);
  await reg(t, 'teacher', 'teacher1', 'мугалим-коду');
  const lines = (await ask()).data.trim().split('\n').map((x) => JSON.parse(x));
  assert.deepEqual(lines, [{ text: 'Күч ' }, { text: 'деген эмне?' }, { done: 'end_turn' }]);
  assert.match(sent.system, /guiding questions/);
  broken = true;
  assert.equal((await ask()).data.error, 'ai_failed');
  broken = false;
  assert.equal((await ask()).status, 200, 'ишке ашпаган суроо чекке кирбейт');
  assert.equal((await ask()).data.error, 'ai_limit');
});
