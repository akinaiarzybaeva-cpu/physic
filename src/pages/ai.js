/* AI физика жардамчысы. Жооптор серверден (server/ai.js) келет. Сервер же ачкыч жок болсо, бул ачык айтылат —
   жасалма жооп эч качан чыкпайт. Сүйлөшүү ушул бетте гана турат, эч жерде сакталбайт. */
import { lang, t } from '../core/i18n.js';
import { api, errorText, request } from '../core/api.js';
import { esc } from '../core/ui.js';
import { accessToken, getUser, onUser, restore } from '../core/account.js';

/** Жооптогу **калың** жазууну гана колдойбуз, калганы таза текст. */
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const SAMPLES = [t('Инерция деген эмне?'), t('Маселе чыгарууга жардам бер: машина 100 метрди 5 секундда өттү.'), t('Эмнеге кеме сууга чөкпөйт?')];

export function mountAi(root) {
  let messages = [];
  let busy = false;
  root.innerHTML = `<h1 class="ltitle">${t('AI физика жардамчысы')}</h1><p class="sub">${t('Түшүнбөгөнүңдү сура. Жардамчы даяр жоопту дароо бербейт: адегенде багыт берип, чогуу ойлонот.')}</p><section class="sec" style="margin-top:20px" data-ref="box"></section>`;
  const box = root.querySelector('[data-ref="box"]');

  async function open() {
    if (busy || messages.length) return;
    box.innerHTML = `<p class="sub">${t('Текшерилүүдө…')}</p>`;
    let s;
    try { await restore(); s = await api('GET', 'ai', null, { token: accessToken() }); } catch (e) { box.innerHTML = `<h2>${t('AI туташкан эмес')}</h2><p>${e.message}</p>`; return; }
    if (!s.ready) {
      box.innerHTML = `<h2>${t('AI азырынча туташтырылган эмес')}</h2><p>${t('Сервер иштеп жатат, бирок AI кызматынын ачкычы коюлган эмес. Аны сайттын администратору туташтырат:')}</p><ol class="llist"><li>${t('.env.example файлын .env деп көчүр.')}</li><li>${t('ANTHROPIC_API_KEY сабына Claude API ачкычын жаз.')}</li><li>${t('Серверди кайра иштет: npm start')}</li></ol>`;
      return;
    }
    if (!getUser() && !s.user) {
      box.innerHTML = `<p>${t('AI жардамчы аккаунту барлар үчүн ачык.')}</p><a class="btn y" href="#login">${t('Кирүү')}</a> <a class="btn" href="#register">${t('Катталуу')}</a>`;
      return;
    }
    if (!s.access) {
      box.innerHTML = `<p>${t('AI жардамчы администратор уруксат берген аккаунттар үчүн ачык.')}</p><a class="btn" href="#account">${t('Аккаунтум')}</a>`;
      return;
    }
    chat(s.limit);
  }

  function chat(limit) {
    box.innerHTML = `<div class="chat" role="log" aria-live="polite"></div><div class="chips" data-ref="samples">${SAMPLES.map((x) => `<button class="chip">${x}</button>`).join('')}</div>
<form class="ask"><textarea rows="2" maxlength="2000" aria-label="${t('Сурооң')}" placeholder="${t('Сурооңду жаз…')}"></textarea><button class="btn y">${t('Жөнөтүү')}</button></form><p class="sub" style="font-size:14px">${t('Күнүнө {n} суроо. AI ката кетириши мүмкүн: маанилүү жоопту мугалимден тактап ал. Атыңды, дарегиңди жана телефонуңду жазба.', { n: limit })}</p>`;
    const log = box.querySelector('.chat');
    const form = box.querySelector('form');
    const input = form.querySelector('textarea');
    const add = (who, html) => {
      const d = document.createElement('div');
      d.className = `msg ${who}`;
      d.innerHTML = html;
      log.append(d);
      log.scrollTop = log.scrollHeight;
      return d;
    };
    async function send(text) {
      if (busy || !text) return;
      busy = true;
      form.querySelector('button').disabled = true;
      box.querySelector('[data-ref="samples"]').hidden = true;
      input.value = '';
      add('you', rich(text));
      messages.push({ role: 'user', content: text });
      const out = add('bot', t('Ойлонуп жатам…'));
      let reply = '';
      let error = '';
      try {
        const res = await request('POST', 'ai', { messages: messages.slice(-19), lang }, { token: accessToken() });
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const lines = (rest + value).split('\n');
          rest = lines.pop();
          for (const l of lines) {
            const x = JSON.parse(l);
            if (x.text) { reply += x.text; out.innerHTML = rich(reply); log.scrollTop = log.scrollHeight; }
            if (x.error) error = errorText(x.error);
            if (x.done === 'refusal') error = t('Бул суроого жооп бере албайм. Физика боюнча башка суроо бер.');
          }
        }
      } catch (e) { error = e.code ? e.message : errorText('ai_failed'); }
      if (!error && !reply.trim()) error = errorText('ai_failed');
      if (error) {
        messages.pop(); // суроону кайра берүүгө болсун
        out.classList.add('err');
        out.innerHTML = `${reply ? `${rich(reply)}<br>` : ''}${error}`;
        if (!input.value) input.value = text;
      } else messages.push({ role: 'assistant', content: reply.slice(0, 4000) });
      busy = false;
      form.querySelector('button').disabled = false;
      input.focus();
    }
    form.onsubmit = (e) => { e.preventDefault(); send(input.value.trim()); };
    input.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
    box.querySelector('[data-ref="samples"]').onclick = (e) => { if (e.target.matches('.chip')) send(e.target.textContent); };
  }
  onUser(() => { if (!root.hidden) open(); });
  open();
  return open; // бет кайра ачылганда абал жаңырат
}
