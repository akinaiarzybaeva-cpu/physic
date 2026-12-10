/* /api/ai — AI жардамчы. Жооп NDJSON агымы менен келет. */
import { api, request } from './http.js';

export const status = () => api('GET', 'ai');
/** Суроо жөнөтөт; ар бир сап onLine'га объект болуп берилет: { text } | { done } | { error }. */
export async function ask(body, onLine) {
  const res = await request('POST', 'ai', body);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (rest + value).split('\n');
    rest = lines.pop();
    for (const l of lines) if (l.trim()) onLine(JSON.parse(l));
  }
}
