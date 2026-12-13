/* AI мугалимдин провайдери. Ачкычтар Environment Variables'тен гана окулат жана браузерге эч качан берилбейт.
   - GEMINI_API_KEY коюлса — Google Gemini (@google/genai), модель GEMINI_MODEL (демейки gemini-3.5-flash-lite).
   - Болбосо ANTHROPIC_API_KEY коюлса — Claude (@anthropic-ai/sdk), модель AI_MODEL.
   - Экөө тең жок болсо ready = false, сайт муну ачык айтат (жасалма жооп эч качан чыкпайт).
   Интерфейс: ask({ messages, system, signal, maxTokens }, onText) → бүтүү себеби ('end' | 'max_tokens' | 'blocked');
              json({ system, prompt, schema, signal, maxTokens }) → объект. */
import Anthropic from '@anthropic-ai/sdk';
import { ApiError, GoogleGenAI } from '@google/genai';

export class AiBlocked extends Error {
  constructor() { super('blocked'); this.code = 'ai_blocked'; }
}

/** Gemini: тарыхтагы 'assistant' ролу Gemini'де 'model' деп аталат. */
const toGemini = (messages) => messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));

function gemini(config, client) {
  const api = client ?? new GoogleGenAI({ apiKey: config.geminiKey });
  const model = config.geminiModel;
  // Жооп тез келсин: ой жүгүртүү деңгээли төмөн (моделдин колдогон деңгээлдеринин бири)
  const thinkingConfig = { thinkingLevel: 'LOW' };
  return {
    provider: 'gemini',
    model,
    async ask({ messages, system, signal, maxTokens = 4000 }, onText) {
      const stream = await api.models.generateContentStream({
        model,
        contents: toGemini(messages),
        config: { systemInstruction: system, maxOutputTokens: maxTokens, abortSignal: signal, thinkingConfig },
      });
      let finish = '';
      let any = false;
      for await (const chunk of stream) {
        if (chunk.promptFeedback?.blockReason) throw new AiBlocked();
        const text = chunk.text;
        if (text) { any = true; onText(text); }
        finish = chunk.candidates?.[0]?.finishReason ?? finish;
      }
      if (['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'].includes(finish) && !any) throw new AiBlocked();
      return finish === 'MAX_TOKENS' ? 'max_tokens' : ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'].includes(finish) ? 'blocked' : 'end';
    },
    async json({ system, prompt, schema, signal, maxTokens = 8000 }) {
      const r = await api.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { systemInstruction: system, responseMimeType: 'application/json', responseJsonSchema: schema, maxOutputTokens: maxTokens, abortSignal: signal, thinkingConfig },
      });
      if (r.promptFeedback?.blockReason) throw new AiBlocked();
      return JSON.parse(r.text ?? '');
    },
  };
}

function claude(config, client) {
  const api = client ?? new Anthropic({ apiKey: config.aiKey });
  const model = config.aiModel;
  async function stream({ messages, system, signal, maxTokens }, onText) {
    const s = api.beta.messages.stream({
      model,
      max_tokens: maxTokens,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages,
    }, { signal });
    for await (const event of s) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') onText(event.delta.text);
    }
    return (await s.finalMessage()).stop_reason;
  }
  return {
    provider: 'claude',
    model,
    async ask({ messages, system, signal, maxTokens = 8000 }, onText) {
      const stop = await stream({ messages, system, signal, maxTokens }, onText);
      if (stop === 'refusal') throw new AiBlocked();
      return stop === 'max_tokens' ? 'max_tokens' : 'end';
    },
    async json({ system, prompt, schema, signal, maxTokens = 16000 }) {
      let text = '';
      const stop = await stream({
        system: `${system}\n\nReply with one JSON object only (no Markdown fences) that matches this JSON Schema:\n${JSON.stringify(schema)}`,
        messages: [{ role: 'user', content: prompt }], signal, maxTokens,
      }, (t) => { text += t; });
      if (stop === 'refusal') throw new AiBlocked();
      return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    },
  };
}

export function createAi(config, { geminiClient, claudeClient } = {}) {
  const impl = config.geminiKey || geminiClient ? gemini(config, geminiClient)
    : config.aiKey || claudeClient ? claude(config, claudeClient) : null;
  return {
    ready: !!impl,
    provider: impl?.provider ?? null,
    model: impl?.model ?? null,
    dailyLimit: config.aiDailyLimit,
    proDailyLimit: config.aiProDailyLimit,
    ask: (...a) => impl.ask(...a),
    json: (...a) => impl.json(...a),
  };
}

/** API катасын окуучуга түшүнүктүү кодго айлантат. */
export function aiErrorCode(e) {
  if (e instanceof AiBlocked) return 'ai_blocked';
  if (e instanceof SyntaxError) return 'ai_failed'; // JSON бузук келди
  const status = e instanceof ApiError || e instanceof Anthropic.APIError ? e.status : undefined;
  if (status === 401 || status === 403) return 'ai_key';
  if (status === 404) return 'ai_model';
  if (status === 429 || status >= 500) return 'ai_busy';
  if (status === 400 && /api key/i.test(e.message ?? '')) return 'ai_key';
  return 'ai_failed';
}
