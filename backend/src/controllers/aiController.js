/* AI мугалим: уруксаты барларга гана (кирген, кабыл алынган), күндүк чек жана тарифке жараша режимдер.
   Режимдер: chat (түшүндүрүү), solver (маселе), experiment (эксперимент) — жооп NDJSON агым менен: {"text"} ... {"done"};
   quiz — JSON: { title, questions: [{ question, options[4], answer, explanation }] }.
   Ар бир суроо ai_events'ке жазылат (тексти эмес, режими жана жыйынтыгы гана). */
import { aiErrorCode } from '../services/aiService.js';
import { quizPrompt, quizSchema, systemFor } from '../services/aiPrompts.js';
import { getAiSettings, rightsOf } from '../services/aiSettings.js';
import { hasAccess } from '../utils/access.js';
import { fail } from '../utils/httpError.js';

export function aiController({ db, ai, config }) {
  const used = async (userId) => (await db.query('select n from ai_usage where user_id = $1 and day = current_date', [userId])).rows[0]?.n ?? 0;
  const count = (userId) => db.query('insert into ai_usage (user_id, day, n) values ($1, current_date, 1) on conflict (user_id, day) do update set n = ai_usage.n + 1', [userId]);
  const event = (userId, mode, ok) => db.query('insert into ai_events (user_id, mode, ok) values ($1, $2, $3)', [userId, mode, ok]).catch(() => {});

  /** Суроо берүүгө болобу: AI туташканбы, админ күйгүзгөнбү, тариф бул режимди ачабы, күндүк чек бүтө элекпи. */
  async function gate(user, mode) {
    if (!ai.ready) fail(503, 'ai_off');
    const s = await getAiSettings(db, config);
    if (!s.enabled) fail(503, 'ai_disabled');
    const rights = rightsOf(user, s);
    if (!rights.modes[mode]) fail(403, 'ai_pro');
    if (await used(user.id) >= rights.limit) fail(429, 'ai_limit');
  }

  return {
    async status(req, res) {
      const s = await getAiSettings(db, config);
      const rights = rightsOf(req.user, s);
      res.json({
        ready: ai.ready, provider: ai.provider, enabled: s.enabled,
        user: !!req.user, access: hasAccess(req.user),
        plan: rights.plan, modes: rights.modes, limit: rights.limit,
        used: req.user ? await used(req.user.id) : 0,
      });
    },
    async ask(req, res) {
      const { mode, lang, lesson, grade, level } = req.body;
      await gate(req.user, mode);
      const messages = req.body.messages.slice(-20);
      while (messages[0]?.role === 'assistant') messages.shift();
      if (messages.at(-1)?.role !== 'user') fail(400, 'bad_input');
      const abort = new AbortController();
      res.on('close', () => abort.abort());
      const write = (o) => {
        if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
        res.write(JSON.stringify(o) + '\n');
      };
      try {
        const stop = await ai.ask({ messages, system: systemFor({ mode, lang, grade, level, lesson }), signal: abort.signal }, (text) => write({ text }));
        await count(req.user.id); // ийгиликтүү суроо гана эсептелет
        event(req.user.id, mode, true);
        write({ done: stop });
      } catch (e) {
        if (abort.signal.aborted) return;
        console.error('AI:', e.status ?? '', e.message);
        event(req.user.id, mode, false);
        write({ error: aiErrorCode(e) });
      }
      res.end();
    },
    async quiz(req, res) {
      const { topic, grade, count: n, lang, level } = req.body;
      await gate(req.user, 'quiz');
      const abort = new AbortController();
      res.on('close', () => { if (!res.writableEnded) abort.abort(); });
      let data;
      try {
        const { system, prompt } = quizPrompt({ topic, grade, count: n, lang, level });
        data = await ai.json({ system, prompt, schema: quizSchema(n), signal: abort.signal });
      } catch (e) {
        if (abort.signal.aborted) return;
        console.error('AI quiz:', e.status ?? '', e.message);
        event(req.user.id, 'quiz', false);
        fail(502, aiErrorCode(e));
      }
      // Модель схемадан чыгып кетсе — текшерип, бузук суроолорду алып салабыз
      const questions = (Array.isArray(data?.questions) ? data.questions : [])
        .filter((q) => typeof q?.question === 'string' && Array.isArray(q.options) && q.options.length === 4
          && q.options.every((o) => typeof o === 'string' && o.trim()) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4)
        .slice(0, n)
        .map((q) => ({ question: q.question.slice(0, 1000), options: q.options.map((o) => o.slice(0, 300)), answer: q.answer, explanation: String(q.explanation ?? '').slice(0, 1500) }));
      if (questions.length < Math.min(3, n)) { event(req.user.id, 'quiz', false); fail(502, 'ai_failed'); }
      await count(req.user.id);
      event(req.user.id, 'quiz', true);
      res.json({ title: String(data.title ?? topic).slice(0, 200), questions });
    },
  };
}
