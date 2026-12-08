/* ФизОюндун сервери: катталуу, ролдор, класстар, тапшырмалар, тесттер, рейтинг, AI жана dist/ файлдары.
   Каталар код менен кайтат: { error: 'bad_login' } — текстке браузер айлантат (src/core/api.js). */
import { createServer } from 'node:http';
import { createHash, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { aiErrorCode } from './ai.js';

const scrypt = promisify(scryptCb);
const SESSION_DAYS = 30;
const LESSONS = 68;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
const fail = (status, code) => { throw new HttpError(status, code); };
const now = () => new Date().toISOString();
const sha = (s) => createHash('sha256').update(s).digest('hex');
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/* ---------- киргизилген маалыматты текшерүү ---------- */
function text(v, max, code = 'bad_input') {
  if (typeof v !== 'string') fail(400, code);
  const s = v.trim();
  if (!s || s.length > max) fail(400, code);
  return s;
}
const int = (v) => (Number.isSafeInteger(v) ? v : fail(400, 'bad_input'));

function cleanQuestions(list) {
  if (!Array.isArray(list) || !list.length || list.length > 40) fail(400, 'bad_test');
  return list.map((x) => {
    if (!isObj(x)) fail(400, 'bad_test');
    const q = text(x.q, 500, 'bad_test');
    if (x.type === 'open') return { type: 'open', q };
    if (!Array.isArray(x.options) || x.options.length < 2 || x.options.length > 5) fail(400, 'bad_test');
    const options = x.options.map((o) => text(o, 200, 'bad_test'));
    if (!Number.isInteger(x.answer) || x.answer < 0 || x.answer >= options.length) fail(400, 'bad_test');
    return { type: 'choice', q, options, answer: x.answer };
  });
}

async function hash(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(password, salt, 32)).toString('hex')}`;
}
async function verify(password, stored) {
  const [salt, key] = stored.split(':').map((x) => Buffer.from(x, 'hex'));
  return timingSafeEqual(await scrypt(password, salt, 32), key);
}
const NOBODY = await hash(randomBytes(16).toString('hex')); // логин жок болсо да текшерүү бирдей убакыт алат

const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const classCode = () => Array.from({ length: 6 }, () => CODE_ABC[randomInt(CODE_ABC.length)]).join('');

export function createApp({ db, ai, dist, env = process.env }) {
  const get = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const run = (sql, ...a) => db.prepare(sql).run(...a);

  /* ---------- аракеттердин чеги (пароль тандоого каршы) ---------- */
  const hits = new Map();
  function limit(key, max) {
    const t = Date.now();
    const h = hits.get(key);
    if (!h || t > h.until) {
      if (hits.size > 5000) for (const [k, v] of hits) if (t > v.until) hits.delete(k);
      hits.set(key, { n: 1, until: t + 600_000 });
    } else if (++h.n > max) fail(429, 'too_many');
  }

  /* ---------- сессия ---------- */
  const cookieToken = (req) => /(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
  function userOf(req) {
    const token = cookieToken(req);
    return token ? get('SELECT u.id, u.role, u.name, u.login, u.class_id FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?', sha(token), Date.now()) : undefined;
  }
  function setCookie(req, res, token, age) {
    const https = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie', `sid=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${https ? '; Secure' : ''}`);
  }
  function startSession(req, res, userId) {
    run('DELETE FROM sessions WHERE expires < ?', Date.now());
    const token = randomBytes(32).toString('base64url');
    run('INSERT INTO sessions VALUES (?, ?, ?)', sha(token), userId, Date.now() + SESSION_DAYS * 86_400_000);
    setCookie(req, res, token, SESSION_DAYS * 86_400);
  }
  const publicUser = (u) => ({ id: u.id, role: u.role, name: u.name, login: u.login, className: u.class_id ? get('SELECT name FROM classes WHERE id = ?', u.class_id)?.name ?? null : null });

  /* ---------- уруксаттар: мугалим өз класстарын гана көрөт ---------- */
  const ownClass = (u, id) => get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', int(id), u.id) ?? fail(404, 'not_found');
  const ownTest = (u, id) => get('SELECT * FROM tests WHERE id = ? AND teacher_id = ?', int(id), u.id) ?? fail(404, 'not_found');
  const ownAssignment = (u, id) => get('SELECT a.* FROM assignments a JOIN classes c ON c.id = a.class_id WHERE a.id = ? AND c.teacher_id = ?', int(id), u.id) ?? fail(404, 'not_found');
  const ownStudent = (u, id) => get("SELECT s.id FROM users s JOIN classes c ON c.id = s.class_id WHERE s.id = ? AND s.role = 'student' AND c.teacher_id = ?", int(id), u.id) ?? fail(404, 'not_found');
  const myAssignment = (u, id) => get('SELECT * FROM assignments WHERE id = ? AND class_id = ?', int(id), u.class_id ?? -1) ?? fail(404, 'not_found');

  const progressOf = (id) => { const p = get('SELECT data FROM progress WHERE user_id = ?', id); return p ? JSON.parse(p.data) : {}; };
  const scoreOf = (s) => { const p = JSON.parse(s.points); return { ok: p.filter((x) => x === 1).length, total: p.length, pending: p.includes(null) }; };
  const lessonDone = (p, n) => !!p.lessons?.[n];
  // Прогрессти браузер жөнөтөт, ошондуктан мугалимге сандар гана берилет
  const testsOf = (p) => Object.entries(isObj(p.tests) ? p.tests : {})
    .filter(([n, x]) => +n >= 1 && +n <= LESSONS && Number.isInteger(x?.ok) && Number.isInteger(x?.total) && x.total > 0 && x.ok >= 0 && x.ok <= x.total)
    .map(([n, x]) => [+n, x.ok, x.total]);

  /* ---------- маршруттар: 'МЕТОД жол' → [роль, функция] ---------- */
  const routes = {
    'GET /api/me': [null, ({ user }) => ({ user: user ? publicUser(user) : null })],
    'POST /api/register': [null, async ({ req, res, body }) => {
      limit('ip:' + req.socket.remoteAddress, 200);
      const role = body.role === 'teacher' ? 'teacher' : 'student';
      const name = text(body.name, 60, 'bad_name');
      const login = text(body.login, 30, 'bad_login_format').toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(login)) fail(400, 'bad_login_format');
      if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 200) fail(400, 'bad_password');
      const code = typeof body.code === 'string' ? body.code.trim() : '';
      let classId = null;
      if (role === 'teacher') {
        if (!env.TEACHER_CODE) fail(403, 'teacher_closed');
        if (!timingSafeEqual(Buffer.from(sha(code)), Buffer.from(sha(env.TEACHER_CODE)))) fail(403, 'bad_teacher_code');
      } else {
        classId = get('SELECT id FROM classes WHERE code = ?', code.toUpperCase())?.id ?? fail(400, 'bad_class_code');
      }
      const pass = await hash(body.password);
      if (get('SELECT 1 FROM users WHERE login = ?', login)) fail(409, 'login_taken');
      const id = Number(run('INSERT INTO users (role, name, login, pass, class_id, created) VALUES (?, ?, ?, ?, ?, ?)', role, name, login, pass, classId, now()).lastInsertRowid);
      startSession(req, res, id);
      return { user: publicUser(get('SELECT * FROM users WHERE id = ?', id)) };
    }],
    'POST /api/login': [null, async ({ req, res, body }) => {
      const login = text(body.login, 30, 'bad_login').toLowerCase();
      limit('ip:' + req.socket.remoteAddress, 200);
      limit('login:' + login, 12);
      const u = get('SELECT * FROM users WHERE login = ?', login);
      const ok = await verify(typeof body.password === 'string' ? body.password.slice(0, 200) : '', u?.pass ?? NOBODY);
      if (!u || !ok) fail(401, 'bad_login');
      hits.delete('login:' + login);
      startSession(req, res, u.id);
      return { user: publicUser(u) };
    }],
    'POST /api/logout': [null, ({ req, res }) => {
      run('DELETE FROM sessions WHERE token = ?', sha(cookieToken(req) ?? ''));
      setCookie(req, res, '', 0);
      return {};
    }],

    /* окуучу */
    'GET /api/progress': ['student', ({ user }) => ({ data: progressOf(user.id) })],
    'PUT /api/progress': ['student', ({ user, body }) => {
      if (!isObj(body.data) || !Number.isSafeInteger(body.data.xp) || body.data.xp < 0) fail(400, 'bad_input');
      const s = JSON.stringify(body.data);
      if (s.length > 100_000) fail(413, 'too_big');
      run('INSERT INTO progress VALUES (?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, xp = excluded.xp, updated = excluded.updated', user.id, s, Math.min(body.data.xp, 1e6), now());
      return {};
    }],
    'GET /api/ranking': ['student', ({ user }) => {
      const rows = all("SELECT u.id, u.name, COALESCE(p.xp, 0) AS xp FROM users u LEFT JOIN progress p ON p.user_id = u.id WHERE u.role = 'student' AND u.class_id = ? ORDER BY xp DESC, u.name", user.class_id ?? -1);
      const mine = get('SELECT COALESCE((SELECT xp FROM progress WHERE user_id = ?), 0) AS xp', user.id).xp;
      const above = get("SELECT COUNT(*) AS n FROM users u JOIN progress p ON p.user_id = u.id WHERE u.role = 'student' AND p.xp > ?", mine).n;
      const total = get("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").n;
      return { rows: rows.map((r) => ({ name: r.name, xp: r.xp, me: r.id === user.id })), place: above + 1, total };
    }],
    'GET /api/my/assignments': ['student', ({ user }) => {
      const p = progressOf(user.id);
      return { list: all('SELECT a.id, a.lesson, a.due, t.title FROM assignments a LEFT JOIN tests t ON t.id = a.test_id WHERE a.class_id = ? ORDER BY a.id DESC', user.class_id ?? -1).map((a) => {
        const s = get('SELECT points, comment FROM submissions WHERE assignment_id = ? AND user_id = ?', a.id, user.id);
        return { ...a, done: a.lesson ? lessonDone(p, a.lesson) : !!s, score: s ? scoreOf(s) : null, comment: s?.comment ?? '' };
      }) };
    }],
    'GET /api/my/assignments/:id': ['student', ({ user, id }) => {
      const a = myAssignment(user, id);
      if (!a.test_id) fail(404, 'not_found');
      const test = get('SELECT title, questions FROM tests WHERE id = ?', a.test_id);
      const qs = JSON.parse(test.questions);
      const s = get('SELECT * FROM submissions WHERE assignment_id = ? AND user_id = ?', a.id, user.id);
      // Туура жооптор тапшыргандан кийин гана жөнөтүлөт
      return s
        ? { title: test.title, questions: qs, answers: JSON.parse(s.answers), points: JSON.parse(s.points), comment: s.comment }
        : { title: test.title, questions: qs.map(({ answer, ...q }) => q) };
    }],
    'POST /api/my/assignments/:id': ['student', ({ user, id, body }) => {
      const a = myAssignment(user, id);
      if (!a.test_id) fail(404, 'not_found');
      if (get('SELECT 1 FROM submissions WHERE assignment_id = ? AND user_id = ?', a.id, user.id)) fail(409, 'already_sent');
      const qs = JSON.parse(get('SELECT questions FROM tests WHERE id = ?', a.test_id).questions);
      if (!Array.isArray(body.answers) || body.answers.length !== qs.length) fail(400, 'bad_input');
      const answers = qs.map((q, i) => (q.type === 'open' ? String(body.answers[i] ?? '').slice(0, 2000) : Number.isInteger(body.answers[i]) ? body.answers[i] : -1));
      // Ачык суроонун упайы null: мугалим текшергенче күтөт
      const points = qs.map((q, i) => (q.type === 'open' ? (answers[i].trim() ? null : 0) : Number(answers[i] === q.answer)));
      run('INSERT INTO submissions (assignment_id, user_id, answers, points, at) VALUES (?, ?, ?, ?, ?)', a.id, user.id, JSON.stringify(answers), JSON.stringify(points), now());
      return {};
    }],

    /* мугалим */
    'GET /api/classes': ['teacher', ({ user }) => ({
      classes: all("SELECT c.id, c.name, c.code, (SELECT COUNT(*) FROM users u WHERE u.class_id = c.id AND u.role = 'student') AS students FROM classes c WHERE c.teacher_id = ? ORDER BY c.name", user.id),
      tests: all('SELECT id, title, questions FROM tests WHERE teacher_id = ? ORDER BY id DESC', user.id).map((t) => ({ id: t.id, title: t.title, count: JSON.parse(t.questions).length })),
    })],
    'POST /api/classes': ['teacher', ({ user, body }) => {
      const name = text(body.name, 40);
      let code = classCode();
      while (get('SELECT 1 FROM classes WHERE code = ?', code)) code = classCode();
      return { id: Number(run('INSERT INTO classes (teacher_id, name, code) VALUES (?, ?, ?)', user.id, name, code).lastInsertRowid), code };
    }],
    'DELETE /api/classes/:id': ['teacher', ({ user, id }) => {
      const c = ownClass(user, id);
      if (get("SELECT 1 FROM users WHERE class_id = ? AND role = 'student'", c.id)) fail(409, 'class_not_empty');
      run('DELETE FROM classes WHERE id = ?', c.id);
      return {};
    }],
    'GET /api/classes/:id': ['teacher', ({ user, id }) => {
      const c = ownClass(user, id);
      const students = all("SELECT id, name, login FROM users WHERE class_id = ? AND role = 'student' ORDER BY name", c.id).map((s) => {
        const row = get('SELECT data, xp, updated FROM progress WHERE user_id = ?', s.id);
        const p = row ? JSON.parse(row.data) : {};
        const tests = testsOf(p);
        return {
          ...s, xp: row?.xp ?? 0, updated: row?.updated ?? null, lessons: Object.keys(isObj(p.lessons) ? p.lessons : {}).length, tests,
          avg: tests.length ? Math.round((tests.reduce((a, [, ok, total]) => a + ok / total, 0) / tests.length) * 100) : null,
        };
      });
      const assignments = all('SELECT a.id, a.lesson, a.due, t.title FROM assignments a LEFT JOIN tests t ON t.id = a.test_id WHERE a.class_id = ? ORDER BY a.id DESC', c.id).map((a) => {
        const subs = all('SELECT points FROM submissions WHERE assignment_id = ?', a.id);
        return { ...a, done: a.lesson ? students.filter((s) => lessonDone(progressOf(s.id), a.lesson)).length : subs.length, pending: subs.filter((s) => scoreOf(s).pending).length };
      });
      return { id: c.id, name: c.name, code: c.code, students, assignments };
    }],
    'DELETE /api/students/:id': ['teacher', ({ user, id }) => { run('DELETE FROM users WHERE id = ?', ownStudent(user, id).id); return {}; }],
    'POST /api/students/:id': ['teacher', async ({ user, id, body }) => { // жаңы пароль
      const s = ownStudent(user, id);
      if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 200) fail(400, 'bad_password');
      run('UPDATE users SET pass = ? WHERE id = ?', await hash(body.password), s.id);
      run('DELETE FROM sessions WHERE user_id = ?', s.id);
      return {};
    }],
    'POST /api/tests': ['teacher', ({ user, body }) => ({ id: Number(run('INSERT INTO tests (teacher_id, title, questions) VALUES (?, ?, ?)', user.id, text(body.title, 120, 'bad_test'), JSON.stringify(cleanQuestions(body.questions))).lastInsertRowid) })],
    'DELETE /api/tests/:id': ['teacher', ({ user, id }) => {
      const t = ownTest(user, id);
      if (get('SELECT 1 FROM assignments WHERE test_id = ?', t.id)) fail(409, 'test_used');
      run('DELETE FROM tests WHERE id = ?', t.id);
      return {};
    }],
    'POST /api/assignments': ['teacher', ({ user, body }) => {
      const c = ownClass(user, body.classId);
      const due = body.due ? (/^\d{4}-\d\d-\d\d$/.test(body.due) ? body.due : fail(400, 'bad_input')) : null;
      let lesson = null;
      let test = null;
      if (body.testId) test = ownTest(user, body.testId).id;
      else {
        lesson = int(body.lesson);
        if (lesson < 1 || lesson > LESSONS) fail(400, 'bad_input');
      }
      return { id: Number(run('INSERT INTO assignments (class_id, lesson, test_id, due, created) VALUES (?, ?, ?, ?, ?)', c.id, lesson, test, due, now()).lastInsertRowid) };
    }],
    'DELETE /api/assignments/:id': ['teacher', ({ user, id }) => { run('DELETE FROM assignments WHERE id = ?', ownAssignment(user, id).id); return {}; }],
    'GET /api/assignments/:id': ['teacher', ({ user, id }) => {
      const a = ownAssignment(user, id);
      const students = all("SELECT id, name FROM users WHERE class_id = ? AND role = 'student' ORDER BY name", a.class_id);
      if (a.lesson) {
        return { lesson: a.lesson, students: students.map((s) => { const p = progressOf(s.id); return { name: s.name, done: lessonDone(p, a.lesson), test: testsOf(p).find(([n]) => n === a.lesson)?.slice(1) ?? null }; }) };
      }
      const test = get('SELECT title, questions FROM tests WHERE id = ?', a.test_id);
      return {
        title: test.title, questions: JSON.parse(test.questions),
        students: students.map((s) => {
          const x = get('SELECT * FROM submissions WHERE assignment_id = ? AND user_id = ?', a.id, s.id);
          return { name: s.name, submission: x ? { id: x.id, answers: JSON.parse(x.answers), points: JSON.parse(x.points), comment: x.comment, at: x.at } : null };
        }),
      };
    }],
    'POST /api/submissions/:id': ['teacher', ({ user, id, body }) => { // ачык жоопторду баалоо
      const s = get('SELECT s.id, s.points, t.questions FROM submissions s JOIN assignments a ON a.id = s.assignment_id JOIN classes c ON c.id = a.class_id JOIN tests t ON t.id = a.test_id WHERE s.id = ? AND c.teacher_id = ?', int(id), user.id) ?? fail(404, 'not_found');
      const qs = JSON.parse(s.questions);
      if (!Array.isArray(body.points) || body.points.length !== qs.length) fail(400, 'bad_input');
      const points = JSON.parse(s.points).map((old, i) => (qs[i].type !== 'open' ? old : [0, 1, null].includes(body.points[i]) ? body.points[i] : fail(400, 'bad_input')));
      run('UPDATE submissions SET points = ?, comment = ? WHERE id = ?', JSON.stringify(points), String(body.comment ?? '').slice(0, 1000), s.id);
      return {};
    }],

    /* AI */
    'GET /api/ai': [null, ({ user }) => ({ ready: ai.ready, user: !!user, limit: ai.dailyLimit })],
    'POST /api/ai': ['any', async ({ req, res, user, body }) => {
      if (!ai.ready) fail(503, 'ai_off');
      if (!Array.isArray(body.messages)) fail(400, 'bad_input');
      const messages = body.messages.slice(-20).map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: text(m?.content, 4000) }));
      while (messages[0]?.role === 'assistant') messages.shift();
      if (messages.at(-1)?.role !== 'user') fail(400, 'bad_input');
      const day = now().slice(0, 10);
      if ((get('SELECT n FROM ai_usage WHERE user_id = ? AND day = ?', user.id, day)?.n ?? 0) >= ai.dailyLimit) fail(429, 'ai_limit');
      run('INSERT INTO ai_usage VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', user.id, day);
      const abort = new AbortController();
      res.on('close', () => abort.abort());
      const write = (o) => {
        if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        res.write(JSON.stringify(o) + '\n');
      };
      try {
        const stop = await ai.ask({ messages, lang: body.lang, lesson: typeof body.lesson === 'string' ? body.lesson.slice(0, 200) : '', signal: abort.signal }, (s) => write({ text: s }));
        write({ done: stop });
      } catch (e) {
        if (abort.signal.aborted) return undefined;
        console.error('AI:', e.message);
        run('UPDATE ai_usage SET n = n - 1 WHERE user_id = ? AND day = ?', user.id, day); // ишке ашпаган суроо эсептелбейт
        write({ error: aiErrorCode(e) });
      }
      res.end();
      return undefined;
    }],
  };
  const table = Object.entries(routes).map(([k, [role, fn]]) => {
    const [method, path] = k.split(' ');
    return { method, re: new RegExp(`^${path.replace(':id', '(\\d{1,12})')}$`), role, fn };
  });

  async function readJson(req) {
    if (!(req.headers['content-type'] ?? '').startsWith('application/json')) fail(415, 'bad_input');
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 300_000) fail(413, 'too_big');
      chunks.push(c);
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail(400, 'bad_input'); }
    return isObj(body) ? body : fail(400, 'bad_input');
  }

  async function api(req, res, path) {
    const hit = table.find((r) => r.method === req.method && r.re.test(path)) ?? fail(404, 'not_found');
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) fail(403, 'bad_origin');
    const user = userOf(req);
    if (hit.role && !user) fail(401, 'need_login');
    if (hit.role && hit.role !== 'any' && user.role !== hit.role) fail(403, 'forbidden');
    const body = ['POST', 'PUT'].includes(req.method) ? await readJson(req) : {};
    const out = await hit.fn({ req, res, user, body, id: Number(hit.re.exec(path)[1]) });
    if (out !== undefined) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(out));
    }
  }

  async function files(req, res, path) {
    if (req.method !== 'GET' && req.method !== 'HEAD') fail(405, 'not_found');
    const root = resolve(dist);
    const file = resolve(join(root, path === '/' ? 'index.html' : decodeURIComponent(path)));
    if (!file.startsWith(root + sep)) fail(404, 'not_found');
    const data = await readFile(file).catch(() => fail(404, 'not_found'));
    res.writeHead(200, {
      'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Content-Security-Policy': CSP,
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  }

  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    try {
      const path = new URL(req.url, 'http://x').pathname;
      await (path.startsWith('/api/') ? api : files)(req, res, path);
    } catch (e) {
      const known = e instanceof HttpError;
      const status = known ? e.status : e instanceof URIError || e instanceof TypeError && e.code === 'ERR_INVALID_URL' ? 400 : 500;
      if (status === 500) console.error(e);
      if (res.headersSent) return res.end();
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: known ? e.message : status === 400 ? 'bad_input' : 'server_error' }));
    }
  });
}
