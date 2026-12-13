/* /api/ai — AI мугалим (Gemini серверде гана чакырылат; ачкыч браузерге эч качан келбейт). Жооп NDJSON агымы менен келет. */
import { api, request } from './http.js';

export const status = () => api('GET', 'ai');
/** Тест түзөт: { topic, grade, count, lang, level } → { title, questions: [{ question, options[4], answer, explanation }] }. */
export const quiz = (body) => api('POST', 'ai/quiz', body);
/** Суроо жөнөтөт ({ messages, mode, grade, level, lang }); ар бир сап onLine'га объект болуп берилет: { text } | { done } | { error }. */
export async function ask(body, onLine, signal) {
  const res = await request('POST', 'ai', body, { signal });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (rest + value).split('\n');
    rest = lines.pop();
    for (const l of lines) if (l.trim()) onLine(JSON.parse(l));
  }
  if (rest.trim()) onLine(JSON.parse(rest));
}
