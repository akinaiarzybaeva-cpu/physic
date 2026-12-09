/* ФизОюндун сервери: dist/ файлдары, корголгон окуу мазмуну жана AI.
   Аккаунттар, ролдор жана маалымат Supabase'те (supabase/migrations). Сервер service_role ачкычын колдонбойт:
   колдонуучунун өз токени менен Supabase'тен анын укугун сурайт (my_access), ошондуктан RLS дайыма иштейт.
   Каталар код менен кайтат: { error: 'need_login' } — текстке браузер айлантат (src/core/api.js). */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { aiErrorCode } from './ai.js';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
/** Корголгон окуу мазмунунун файлдары (vite.config.js ушул папкага чыгарат). */
const PROTECTED = '/assets/p/';
/** Укукту кайра сурабай турган убакыт. Админ уруксатты алса, эң көп ушунча убакытта күчүнө кирет. */
const ACCESS_CACHE_MS = 5000;

class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
const fail = (status, code) => { throw new HttpError(status, code); };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, max) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : fail(400, 'bad_input'));
const GUEST = Object.freeze({ role: null, status: null, access: false });

export function createApp({ ai, dist, env = process.env, fetchImpl = fetch }) {
  // VITE_ менен башталган аттар да кабыл алынат (Vite долбоорлорундагы демейки аттар)
  const sbUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const sbKey = (env.SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  const configured = !!(sbUrl && sbKey);
  const sbOrigin = configured ? new URL(sbUrl).origin : '';
  const csp = ["default-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
    `img-src 'self' data: blob:${sbOrigin ? ' ' + sbOrigin : ''}`, `connect-src 'self'${sbOrigin ? ` ${sbOrigin} ${sbOrigin.replace(/^http/, 'ws')}` : ''}`,
    "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');

  /* ---------- колдонуучунун укугу: Supabase'тен анын өз токени менен ---------- */
  const tokenOf = (req) => /^Bearer ([\w.-]{20,4096})$/.exec(req.headers.authorization ?? '')?.[1] ?? /(?:^|;\s*)fz_at=([\w.-]{20,4096})/.exec(req.headers.cookie ?? '')?.[1];
  const cache = new Map();
  async function rpc(token, name, body = {}) {
    const r = await fetchImpl(`${sbUrl}/rest/v1/rpc/${name}`, {
      method: 'POST', headers: { apikey: sbKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (r.status === 401) return { unauthorized: true };
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      if (r.status === 403 || e.code === '42501') return { forbidden: true };
      throw new Error(`supabase ${name}: ${r.status} ${e.message ?? ''}`);
    }
    return { data: await r.json() };
  }
  /** { role, status, access }. Токен жок же жараксыз болсо — конок. */
  async function access(req) {
    const token = tokenOf(req);
    if (!token || !configured) return { ...GUEST };
    const hit = cache.get(token);
    if (hit && hit.until > Date.now()) return { ...hit.value, token };
    const r = await rpc(token, 'my_access').catch((e) => { console.error(e.message); fail(503, 'auth_unavailable'); });
    const value = r.data && isObj(r.data) ? { role: r.data.role ?? null, status: r.data.status ?? null, access: r.data.access === true } : { ...GUEST };
    if (cache.size > 5000) for (const [k, v] of cache) if (v.until <= Date.now()) cache.delete(k);
    cache.set(token, { value, until: Date.now() + ACCESS_CACHE_MS });
    return { ...value, token: r.data ? token : null };
  }

  /* ---------- маршруттар ---------- */
  const routes = {
    // Браузерге ачык жөндөөлөр гана: Supabase'тин дареги жана ачык (anon) ачкычы. service_role бул жерде жок.
    'GET /api/config': () => (configured ? { supabaseUrl: sbUrl, anonKey: sbKey } : { supabaseUrl: null, anonKey: null }),
    'GET /api/access': async ({ req }) => { const { token, ...a } = await access(req); return a; },
    'GET /api/ai': async ({ req }) => { const a = await access(req); return { ready: ai.ready, access: a.access, user: !!a.role, limit: ai.dailyLimit }; },
    'POST /api/ai': async ({ req, res, body }) => {
      if (!ai.ready) fail(503, 'ai_off');
      const a = await access(req);
      if (!a.role) fail(401, 'need_login');
      if (!a.access) fail(403, 'need_approval');
      if (!Array.isArray(body.messages)) fail(400, 'bad_input');
      const messages = body.messages.slice(-20).map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: text(m?.content, 4000) }));
      while (messages[0]?.role === 'assistant') messages.shift();
      if (messages.at(-1)?.role !== 'user') fail(400, 'bad_input');
      // Күндүк эсеп Supabase'те: колдонуучунун өз токени менен, ал башка бирөөнүн эсебине тие албайт
      const call = (name) => rpc(a.token, name).catch((e) => { console.error(e.message); fail(503, 'auth_unavailable'); });
      const used = await call('ai_used');
      if (!Number.isInteger(used.data)) fail(403, 'need_approval');
      if (used.data >= ai.dailyLimit) fail(429, 'ai_limit');
      const abort = new AbortController();
      res.on('close', () => abort.abort());
      const write = (o) => {
        if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        res.write(JSON.stringify(o) + '\n');
      };
      try {
        const stop = await ai.ask({ messages, lang: body.lang, lesson: typeof body.lesson === 'string' ? body.lesson.slice(0, 200) : '', signal: abort.signal }, (s) => write({ text: s }));
        await call('ai_take').catch(() => {}); // ийгиликтүү суроо гана эсептелет
        write({ done: stop });
      } catch (e) {
        if (abort.signal.aborted) return undefined;
        console.error('AI:', e.message);
        write({ error: aiErrorCode(e) });
      }
      res.end();
      return undefined;
    },
  };

  async function readJson(req) {
    if (!(req.headers['content-type'] ?? '').startsWith('application/json')) fail(415, 'bad_input');
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 100_000) fail(413, 'too_big');
      chunks.push(c);
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail(400, 'bad_input'); }
    return isObj(body) ? body : fail(400, 'bad_input');
  }

  async function api(req, res, path) {
    const fn = routes[`${req.method} ${path}`] ?? fail(404, 'not_found');
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) fail(403, 'bad_origin');
    const body = req.method === 'POST' ? await readJson(req) : {};
    const out = await fn({ req, res, body });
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
    // Корголгон мазмун: ар бир суроодо укук текшерилет (URL'ди түз жазып ачууга болбойт)
    const locked = file.startsWith(resolve(root, '.' + PROTECTED) + sep);
    if (locked) {
      const a = await access(req);
      if (!a.access) fail(a.role ? 403 : 401, a.role ? 'need_approval' : 'need_login');
    }
    const data = await readFile(file).catch(() => fail(404, 'not_found'));
    res.writeHead(200, {
      'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Content-Security-Policy': csp,
      // Корголгон файл жалпы кэштерде сакталбайт жана уруксат алынгандан кийин кайра берилбейт
      'Cache-Control': locked ? 'private, no-store' : path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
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
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: known ? e.message : status === 400 ? 'bad_input' : 'server_error' }));
    }
  });
}
