/* Сервердин тесттери: npm test. Supabase'тин ордуна жасалма fetch турат: ал токенге жараша my_access, ai_used жана
   ai_take жоопторун берет. Бул сервердин өз логикасын гана текшерет (жабык файлдар, AI, каталар).
   Маалымат базасынын эрежелери — tests/db.test.js, чыныгы Supabase — npm run check:supabase. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createAi } from '../server/ai.js';
import { createApp } from '../server/app.js';

const SB = 'https://demo.supabase.co';
const ENV = { SUPABASE_URL: SB, SUPABASE_ANON_KEY: 'anon-public-key' };
const tok = (name) => `token-${name}-0123456789abcdef`;
/** Supabase'теги абал: токен → профиль. Тест учурунда өзгөртүлөт (админ уруксат берди/алды). */
const users = {
  [tok('pending')]: { role: 'student', status: 'pending' },
  [tok('approved')]: { role: 'student', status: 'approved' },
  [tok('suspended')]: { role: 'student', status: 'suspended' },
  [tok('teacher')]: { role: 'teacher', status: 'approved' },
};
const usage = {};
const calls = [];
async function fakeFetch(url, opts) {
  const token = opts.headers.Authorization.slice(7);
  calls.push([url.replace(SB, ''), opts.headers.apikey]);
  const u = users[token];
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  if (!u) return json(401, { message: 'JWT expired' });
  const access = u.role === 'teacher' || u.role === 'admin' || u.status === 'approved';
  const name = url.split('/rpc/')[1];
  if (name === 'my_access') return json(200, { role: u.role, status: u.status, access });
  if (!access) return json(403, { code: '42501', message: 'forbidden' });
  if (name === 'ai_used') return json(200, usage[token] ?? 0);
  if (name === 'ai_take') { usage[token] = (usage[token] ?? 0) + 1; return json(200, usage[token]); }
  return json(404, {});
}

const dist = mkdtempSync(join(tmpdir(), 'fizoyun-dist-'));
mkdirSync(join(dist, 'assets', 'p'), { recursive: true });
writeFileSync(join(dist, 'index.html'), '<!doctype html><title>ФизОюн</title>');
writeFileSync(join(dist, 'assets', 'main-1.js'), 'export const open = 1;');
writeFileSync(join(dist, 'assets', 'p', 'kirishuu-1.js'), 'export default "жабык сабак";');

const servers = [];
async function serve(ai, env = ENV) {
  const s = createApp({ ai, dist, env, fetchImpl: fakeFetch });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); });
  servers.push(s);
  return `http://127.0.0.1:${s.address().port}`;
}
let base;
before(async () => { base = await serve(createAi({})); });
after(() => servers.forEach((s) => { s.closeAllConnections(); s.close(); }));
const get = (path, token, how = 'bearer') => fetch(base + path, { headers: token ? (how === 'cookie' ? { cookie: `fz_at=${token}` } : { authorization: `Bearer ${token}` }) : {} });

test('жөндөөлөр: браузерге URL жана ачык ачкыч гана берилет', async () => {
  const c = await (await get('/api/config')).json();
  assert.deepEqual(c, { supabaseUrl: SB, anonKey: 'anon-public-key' });
  const off = await serve(createAi({}), {});
  assert.deepEqual(await (await fetch(off + '/api/config')).json(), { supabaseUrl: null, anonKey: null });
  const vite = await serve(createAi({}), { VITE_SUPABASE_URL: ' https://v.supabase.co/ ', VITE_SUPABASE_ANON_KEY: 'vite-key' });
  assert.deepEqual(await (await fetch(vite + '/api/config')).json(), { supabaseUrl: 'https://v.supabase.co', anonKey: 'vite-key' });
  const csp = (await get('/')).headers.get('content-security-policy');
  assert.match(csp, /connect-src 'self' https:\/\/demo\.supabase\.co wss:\/\/demo\.supabase\.co/);
});

test('ачык файлдар баарына берилет', async () => {
  assert.equal((await get('/')).status, 200);
  const r = await get('/assets/main-1.js');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control'), /immutable/);
});

test('жабык мазмун: конок, күтүүдөгү жана токтотулган окуучу ала албайт', async () => {
  const path = '/assets/p/kirishuu-1.js';
  assert.deepEqual([(await get(path)).status, (await (await get(path)).json()).error], [401, 'need_login']);
  assert.equal((await get(path, tok('pending'))).status, 403);
  assert.equal((await get(path, tok('suspended'), 'cookie')).status, 403);
  assert.equal((await get(path, 'token-fake-0123456789abcdef')).status, 401, 'жасалма токен');
  const ok = await get(path, tok('approved'), 'cookie');
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), 'export default "жабык сабак";');
  assert.equal(ok.headers.get('cache-control'), 'private, no-store');
  assert.equal((await get(path, tok('teacher'))).status, 200);
  assert.ok(calls.every(([, key]) => key === 'anon-public-key'), 'сервер ачык ачкычты гана колдонот');
});

test('админ уруксатты алса, кэш бүткөндөн кийин файл жабылат', async () => {
  const path = '/assets/p/kirishuu-1.js';
  const t = tok('approved');
  assert.equal((await get(path, t)).status, 200);
  users[t] = { role: 'student', status: 'suspended' };
  await new Promise((r) => { setTimeout(r, 5100); });
  assert.equal((await get(path, t)).status, 403);
  users[t] = { role: 'student', status: 'approved' };
  await new Promise((r) => { setTimeout(r, 5100); });
});

test('Supabase жөндөлбөсө, жабык мазмунду эч ким ала албайт', async () => {
  const off = await serve(createAi({}), {});
  assert.equal((await fetch(off + '/assets/p/kirishuu-1.js', { headers: { authorization: `Bearer ${tok('teacher')}` } })).status, 401);
});

test('бузук суроолор серверди кулатпайт', async () => {
  const r = await fetch(`${base}/api/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(r.status, 400);
  assert.equal((await get('/api/jok')).status, 404);
  assert.equal((await get('/..%2fpackage.json')).status, 404);
  assert.equal((await get('/assets/p/..%2f..%2findex.html')).status, 200, 'папкадан чыгуу жолу жабык файлга тийбейт');
  assert.equal((await get('/%E0%A4%A')).status, 400);
  assert.equal((await fetch(`${base}/api/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json', origin: 'http://evil.example' }, body: '{}' })).status, 403);
});

test('AI: ачкычсыз өчүк экенин ачык айтат', async () => {
  assert.equal((await (await get('/api/ai')).json()).ready, false);
  const r = await fetch(`${base}/api/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'Салам' }] }) });
  assert.deepEqual([r.status, (await r.json()).error], [503, 'ai_off']);
});

test('AI: уруксат, жооп агымы, күндүк чек жана ката', async () => {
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
  const ask = async (token) => {
    const r = await fetch(url + '/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ lang: 'ky', messages: [{ role: 'user', content: 'Күч эмне?' }] }) });
    const raw = await r.text();
    return { status: r.status, raw, error: raw.startsWith('{"error"') ? JSON.parse(raw).error : null };
  };
  assert.equal((await ask()).status, 401);
  assert.equal((await ask(tok('pending'))).error, 'need_approval');
  const t = tok('teacher');
  const lines = (await ask(t)).raw.trim().split('\n').map((x) => JSON.parse(x));
  assert.deepEqual(lines, [{ text: 'Күч ' }, { text: 'деген эмне?' }, { done: 'end_turn' }]);
  assert.match(sent.system, /guiding questions/);
  broken = true;
  assert.match((await ask(t)).raw, /ai_failed/);
  broken = false;
  assert.equal((await ask(t)).status, 200, 'ишке ашпаган суроо чекке кирбейт');
  assert.equal((await ask(t)).error, 'ai_limit');
});
