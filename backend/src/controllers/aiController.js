/* AI жардамчы: уруксаты барларга гана, күнүнө AI_DAILY_LIMIT суроо. Жооп NDJSON агым менен: {"text": "..."} ... {"done": "end_turn"}. */
import { aiErrorCode } from '../services/aiService.js';
import { hasAccess } from '../utils/access.js';
import { fail } from '../utils/httpError.js';

export function aiController({ db, ai }) {
  const used = async (userId) => (await db.query('select n from ai_usage where user_id = $1 and day = current_date', [userId])).rows[0]?.n ?? 0;
  return {
    async status(req, res) {
      res.json({ ready: ai.ready, user: !!req.user, access: hasAccess(req.user), limit: ai.dailyLimit, used: req.user ? await used(req.user.id) : 0 });
    },
    async ask(req, res) {
      if (!ai.ready) fail(503, 'ai_off');
      const messages = req.body.messages.slice(-20);
      while (messages[0]?.role === 'assistant') messages.shift();
      if (messages.at(-1)?.role !== 'user') fail(400, 'bad_input');
      if (await used(req.user.id) >= ai.dailyLimit) fail(429, 'ai_limit');
      const abort = new AbortController();
      res.on('close', () => abort.abort());
      const write = (o) => {
        if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        res.write(JSON.stringify(o) + '\n');
      };
      try {
        const stop = await ai.ask({ messages, lang: req.body.lang, lesson: req.body.lesson, signal: abort.signal }, (text) => write({ text }));
        // ийгиликтүү суроо гана эсептелет
        await db.query('insert into ai_usage (user_id, day, n) values ($1, current_date, 1) on conflict (user_id, day) do update set n = ai_usage.n + 1', [req.user.id]);
        write({ done: stop });
      } catch (e) {
        if (abort.signal.aborted) return;
        console.error('AI:', e.message);
        write({ error: aiErrorCode(e) });
      }
      res.end();
    },
  };
}
