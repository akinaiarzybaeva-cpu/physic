/* AI физика жардамчысы: Claude API'ге суроо жөнөтөт. Ачкыч айлана-чөйрө өзгөрмөсүнөн гана окулат (ANTHROPIC_API_KEY),
   браузерге эч качан берилбейт. Ачкыч жок болсо, ready = false жана сайт муну ачык айтат. */
import Anthropic from '@anthropic-ai/sdk';

const LANG = { ky: 'Kyrgyz', ru: 'Russian', en: 'English' };

const SYSTEM = `You are the physics tutor of «ФизОюн», a site for 7th-grade students (12-14 years old) in Kyrgyzstan.

How you teach:
- Help the student think. When they ask you to solve a problem, first reply with one or two short guiding questions or the first step, and wait for their attempt. Do not give the final answer in the first reply to a problem.
- When they have tried, say what is right, point to the exact mistake and give the next hint. Give the full solution after they have made a real attempt or have asked again after your hints.
- Plain "what is" and "why" questions get a direct short explanation with one everyday example, and may end with one question that checks understanding.
- Keep replies short: usually under 120 words. Simple words, no lecture.
- Use the school notation: v = s/t, ρ = m/V, F = m·g, A = F·s, N = A/t (power), E = m·g·h, I = q/t. Always write units. Use plain text and **bold** only: no LaTeX, no tables, no headings.

Limits:
- Topics: school physics, astronomy and the maths needed for them. For anything else, say kindly that you only help with physics and offer a physics question.
- Never ask for personal information. If the student writes about danger, violence or feeling very bad, tell them to talk to a parent, a teacher or another trusted adult right away.
- Experiments you suggest must be safe at home: no mains electricity, fire, chemicals or heights.
- If you are not sure about a fact, say so.`;

export function createAi(env = process.env, client) {
  const ready = !!client || !!env.ANTHROPIC_API_KEY;
  const api = client ?? (ready ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }) : null);
  return {
    ready,
    dailyLimit: Math.max(1, Number(env.AI_DAILY_LIMIT) || 30),
    /** Жооптун тексти бөлүк-бөлүгү менен onText'ке берилет. Кайтарат: stop_reason. */
    async ask({ messages, lang, lesson, signal }, onText) {
      const stream = api.beta.messages.stream({
        model: env.AI_MODEL || 'claude-opus-5-5',
        max_tokens: 8000,
        output_config: { effort: 'low' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: `${SYSTEM}\n\nReply in ${LANG[lang] ?? LANG.ky}, unless the student writes in another language.${lesson ? `\nThe student has this lesson open: ${lesson}` : ''}`,
        messages,
      }, { signal });
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') onText(event.delta.text);
      }
      return (await stream.finalMessage()).stop_reason;
    },
  };
}

/** API катасын окуучуга түшүнүктүү кодго айлантат. */
export function aiErrorCode(e) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'ai_key';
  if (e instanceof Anthropic.RateLimitError) return 'ai_busy';
  if (e instanceof Anthropic.APIError && e.status >= 500) return 'ai_busy';
  return 'ai_failed';
}
