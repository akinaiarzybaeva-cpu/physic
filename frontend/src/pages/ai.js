/* AI физика мугалими (#ai): түшүндүрүү, маселе чыгаруу, тест жана эксперимент жардамчысы, 7–11-класстар үчүн.
   Жооптор backend'ден келет (backend/src/services/aiService.js → Google Gemini). Gemini ачкычы серверде гана турат.
   Сервер, ачкыч же уруксат жок болсо, бул ачык айтылат — жасалма жооп эч качан чыкпайт.
   Тариф (Free/Pro), күндүк чек жана жабык режимдерди сервер текшерет; бул бет аларды көрсөтөт гана.
   Маектердин тарыхы ушул браузерде, колдонуучунун өз ачкычы менен сакталат жана аккаунттан чыкканда өчөт (core/account.js). */
import { lang, t } from '../core/i18n.js';
import { AppError, errorText } from '../core/api.js';
import { icon } from '../core/icons.js';
import { esc } from '../core/ui.js';
import { renderMd } from '../core/markdown.js';
import { getUser, onUser, restore } from '../core/account.js';
import * as aiApi from '../services/aiService.js';
import '../styles/ai.css';

const MODES = () => [
  { id: 'chat', icon: 'Lightbulb', label: t('Түшүндүрүү'), hint: t('Теманы жөнөкөй сөз менен, мисалдар жана формулалар менен түшүндүрөт.') },
  { id: 'solver', icon: 'Sigma', label: t('Маселе чыгаруу'), hint: t('Маселени кадам-кадам чыгарат: Берилди, Табуу керек, Формула, Чыгаруу, Жооп.') },
  { id: 'quiz', icon: 'CircleHelp', label: t('Тест'), hint: t('Каалаган тема боюнча тест түзөт, жоопторуңду текшерип, каталарды түшүндүрөт.') },
  { id: 'experiment', icon: 'FlaskConical', label: t('Эксперимент'), hint: t('Тажрыйбанын максатын, жабдууларын, жүрүшүн, анализин жана коопсуздугун айтат.') },
];
const SAMPLES = () => ({
  chat: [t('Инерция деген эмне?'), t('Эмнеге кеме сууга чөкпөйт?'), t('Ньютондун экинчи мыйзамын мисал менен түшүндүр.')],
  solver: [t('Машина 100 метрди 5 секундда өттү. Анын ылдамдыгы канча?'), t('Массасы 2 кг дене 4 м/с² ылдамдануу менен кыймылдайт. Күч канча?'), t('Каршылыгы 10 Ом өткөргүчтөн 2 А ток өтөт. Чыңалуу канча?')],
  experiment: [t('Математикалык маятниктин мезгилин өлчөө'), t('Суюктуктун тыгыздыгын аныктоо'), t('Ом мыйзамын текшерүү')],
  quiz: [t('Ылдамдык жана кыймыл'), t('Архимед күчү'), t('Электр тогу'), t('Жарыктын сынуусу')],
});
const LEVELS = () => ({ basic: t('Жөнөкөй'), normal: t('Орто'), advanced: t('Терең') });
const PREFS = 'fizoyun-ai-prefs';
const MAX_CHATS = 20;

function loadJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
}
function saveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}

export function mountAi(root) {
  const prefs = { mode: 'chat', grade: 8, level: 'normal', ...loadJson(PREFS, {}) };
  let s = null; // сервердин жообу: { ready, enabled, plan, modes, limit, used, … }
  let busy = null; // агым жүрүп жатса — AbortController
  let store = null; // { chats: [{ id, mode, title, messages, at }], current: { [mode]: id } }
  const storeKey = () => `fizoyun-ai:${getUser()?.id ?? 'x'}`;

  root.innerHTML = `<div class="aihead"><span class="aimark" aria-hidden="true">${icon('Atom', 30)}</span><div><h1 class="ltitle">${t('AI физика мугалими')}</h1>
<p class="sub">${t('7–11-класстар үчүн: түшүндүрөт, маселе чыгарат, тест түзөт жана тажрыйбага жардам берет.')}</p></div></div>
<section class="sec aibox" data-ref="box"></section>`;
  const box = root.querySelector('[data-ref="box"]');
  const ref = (n) => box.querySelector(`[data-ref="${n}"]`);

  async function open() {
    if (busy) return;
    box.innerHTML = `<p class="sub">${t('Текшерилүүдө…')}</p>`;
    try { await restore(); s = await aiApi.status(); } catch (e) { box.innerHTML = `<h2>${t('AI туташкан эмес')}</h2><p>${AppError.from(e).message}</p>`; return; }
    if (!s.ready) {
      box.innerHTML = `<h2>${t('AI азырынча туташтырылган эмес')}</h2><p>${t('Сервер иштеп жатат, бирок AI кызматынын ачкычы коюлган эмес. Аны сайттын администратору туташтырат:')}</p><ol class="llist"><li>${t('Google AI Studio\'дон Gemini API ачкычын ал.')}</li><li>${t('Серверге GEMINI_API_KEY деген чөйрө өзгөрмөсүн кош (backend/.env же Render → Environment).')}</li><li>${t('Backend\'ди кайра иштет.')}</li></ol>`;
      return;
    }
    if (!s.enabled) { box.innerHTML = `<h2>${t('AI мугалим убактылуу өчүк')}</h2><p>${errorText('ai_disabled')}</p>`; return; }
    if (!getUser() && !s.user) {
      box.innerHTML = `<p>${t('AI мугалим аккаунту барлар үчүн ачык.')}</p><a class="btn y" href="#login">${t('Кирүү')}</a> <a class="btn" href="#register">${t('Катталуу')}</a>`;
      return;
    }
    if (!s.access) {
      box.innerHTML = `<p>${t('AI мугалим администратор уруксат берген аккаунттар үчүн ачык.')}</p><a class="btn" href="#account">${t('Аккаунтум')}</a>`;
      return;
    }
    store = loadJson(storeKey(), { chats: [], current: {} });
    shell();
  }

  /** Жогорку тилке: режимдер, класс, деңгээл, тариф жана калган суроолор. */
  function shell() {
    const grades = [7, 8, 9, 10, 11].map((g) => `<option value="${g}"${g === +prefs.grade ? ' selected' : ''}>${t('{n}-класс', { n: g })}</option>`).join('');
    const levels = Object.entries(LEVELS()).map(([k, v]) => `<option value="${k}"${k === prefs.level ? ' selected' : ''}>${v}</option>`).join('');
    box.innerHTML = `<div class="aimodes" role="tablist" data-ref="modes">${MODES().map((m) => `<button class="aimode" role="tab" data-mode="${m.id}">${icon(m.icon, 20)}<span>${m.label}</span>${s.modes[m.id] ? '' : `<em class="aipro">${icon('Lock', 13)} Pro</em>`}</button>`).join('')}</div>
<div class="aiopts"><label>${t('Класс')} <select data-ref="grade">${grades}</select></label><label>${t('Деңгээл')} <select data-ref="level">${levels}</select></label><span class="aimeta" data-ref="meta"></span></div>
<p class="sub aihint" data-ref="hint"></p><div data-ref="panel"></div>`;
    ref('modes').onclick = (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b || busy) return;
      prefs.mode = b.dataset.mode;
      saveJson(PREFS, prefs);
      paint();
    };
    ref('grade').onchange = (e) => { prefs.grade = +e.target.value; saveJson(PREFS, prefs); };
    ref('level').onchange = (e) => { prefs.level = e.target.value; saveJson(PREFS, prefs); };
    paint();
  }

  function meta() {
    const left = Math.max(0, s.limit - s.used);
    ref('meta').innerHTML = `<b class="aiplan ${s.plan}">${s.plan === 'pro' ? 'AI Pro' : 'Free'}</b> ${t('Бүгүн калды: {n} / {all}', { n: left, all: s.limit })}`;
  }
  async function refresh() {
    try { s = await aiApi.status(); meta(); } catch (e) { /* эсеп кийинки жолу жаңырат */ }
  }

  function paint() {
    if (!MODES().some((m) => m.id === prefs.mode)) prefs.mode = 'chat';
    const mode = MODES().find((m) => m.id === prefs.mode);
    box.querySelectorAll('[data-mode]').forEach((b) => { const on = b.dataset.mode === mode.id; b.setAttribute('aria-selected', on); b.classList.toggle('on', on); });
    ref('hint').textContent = mode.hint;
    meta();
    const panel = ref('panel');
    if (!s.modes[mode.id]) {
      panel.innerHTML = `<div class="ailock">${icon('Lock', 28)}<h3>${t('Бул режим AI Pro тарифинде')}</h3><p>${t('Free тарифте: түшүндүрүү жана маселе чыгаруу (күнүнө чектелген суроо). AI Pro тарифинде: терең түшүндүрмөлөр, тест генератору, эксперимент жардамчысы жана көбүрөөк суроо.')}</p><p class="sub">${t('AI Pro\'ну сайттын администратору берет. Сайтта азырынча онлайн төлөм жок.')}</p></div>`;
      return;
    }
    if (mode.id === 'quiz') quizPanel(panel);
    else chatPanel(panel, mode.id);
  }

  /* ---------- маек: түшүндүрүү, маселе, эксперимент ---------- */
  const persist = () => {
    store.chats = store.chats.slice(0, MAX_CHATS);
    // Орун жетпесе эң эски маектерди өчүрөбүз
    while (!saveJson(storeKey(), store) && store.chats.length > 1) store.chats.pop();
  };
  const currentChat = (mode) => store.chats.find((c) => c.id === store.current[mode] && c.mode === mode);

  function chatPanel(panel, mode) {
    panel.innerHTML = `<div class="aitools"><button class="chip" data-ref="new">+ ${t('Жаңы маек')}</button>
<details class="aihist" data-ref="hist"></details>
<button class="chip" data-ref="clear">${t('Тазалоо')}</button></div>
<div class="chat ailog" role="log" aria-live="polite" data-ref="log"></div>
<form class="ask aiask" data-ref="form"><textarea rows="2" maxlength="2000" aria-label="${t('Сурооң')}" placeholder="${mode === 'solver' ? t('Маселенин шартын жаз…') : mode === 'experiment' ? t('Кандай тажрыйба жасагың келет?') : t('Сурооңду жаз…')}"></textarea><button class="btn aisend" data-ref="send">${t('Жөнөтүү')}</button></form>
<p class="sub aifine">${t('AI ката кетириши мүмкүн: маанилүү жоопту мугалимден тактап ал. Атыңды, дарегиңди жана телефонуңду жазба.')}</p>`;
    const log = ref('log');
    const paintHist = () => {
      const past = store.chats.filter((c) => c.mode === mode);
      ref('hist').innerHTML = `<summary class="chip">${t('Тарых')} (${past.length})</summary><ul>${past.length ? past.map((c) => `<li><button class="lnk" data-chat="${c.id}"${c.id === store.current[mode] ? ' aria-current="true"' : ''}>${esc(c.title)}</button><button class="aidel" data-del="${c.id}" aria-label="${t('Өчүрүү')}">✕</button></li>`).join('') : `<li class="sub">${t('Азырынча бош.')}</li>`}</ul>`;
    };
    const form = ref('form');
    const input = form.querySelector('textarea');
    const sendBtn = ref('send');

    const add = (who, html) => {
      const d = document.createElement('div');
      d.className = `msg ${who}`;
      d.innerHTML = html;
      log.append(d);
      log.scrollTop = log.scrollHeight;
      return d;
    };
    function show() {
      const c = currentChat(mode);
      log.innerHTML = '';
      if (!c?.messages.length) {
        log.innerHTML = `<div class="aiwelcome"><span class="aimark sm" aria-hidden="true">${icon('Atom', 22)}</span><p>${t('Салам! Мен физика боюнча AI мугалиммин. Төмөндөгү мисалдардын бирин танда же өз сурооңду жаз.')}</p><div class="chips">${SAMPLES()[mode].map((x) => `<button class="chip" data-sample>${esc(x)}</button>`).join('')}</div></div>`;
        return;
      }
      for (const m of c.messages) add(m.role === 'user' ? 'you' : 'bot md', m.role === 'user' ? esc(m.content).replace(/\n/g, '<br>') : renderMd(m.content));
    }

    async function send(text) {
      if (busy || !text) return;
      let c = currentChat(mode);
      if (!c) {
        c = { id: crypto.randomUUID?.() ?? String(Date.now()), mode, title: text.slice(0, 60), messages: [], at: Date.now() };
        store.chats.unshift(c);
        store.current[mode] = c.id;
      }
      if (!c.messages.length) log.innerHTML = '';
      input.value = '';
      add('you', esc(text).replace(/\n/g, '<br>'));
      c.messages.push({ role: 'user', content: text });
      const out = add('bot md', '<span class="aidots" aria-label="…"><i></i><i></i><i></i></span>');
      busy = new AbortController();
      sendBtn.textContent = t('Токтотуу');
      box.classList.add('busy');
      let reply = '';
      let error = '';
      let frame = 0;
      const draw = () => { frame = 0; out.innerHTML = renderMd(reply); log.scrollTop = log.scrollHeight; };
      try {
        await aiApi.ask({ messages: c.messages.slice(-20).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })), mode, grade: +prefs.grade, level: prefs.level, lang }, (x) => {
          if (x.text) { reply += x.text; frame ||= requestAnimationFrame(draw); }
          if (x.error) error = errorText(x.error);
          if (x.done === 'max_tokens') reply += `\n\n_${t('(Жооп узун болуп, кесилип калды. «Улант» деп жаз.)')}_`;
        }, busy.signal);
      } catch (e) {
        error = e.name === 'AbortError' ? (reply ? '' : t('Токтотулду.')) : AppError.from(e).message;
      }
      cancelAnimationFrame(frame);
      if (!error && !reply.trim()) error = errorText('ai_failed');
      if (error) {
        c.messages.pop(); // суроону кайра берүүгө болсун
        out.classList.add('err');
        out.innerHTML = `${reply ? renderMd(reply) : ''}<p>${esc(error)}</p>`;
        if (!input.value) input.value = text;
      } else {
        out.innerHTML = renderMd(reply);
        c.messages.push({ role: 'assistant', content: reply.slice(0, 4000) });
      }
      c.at = Date.now();
      if (c.messages.length) { persist(); paintHist(); }
      else { store.chats = store.chats.filter((x) => x !== c); delete store.current[mode]; }
      busy = null;
      box.classList.remove('busy');
      sendBtn.textContent = t('Жөнөтүү');
      input.focus();
      refresh();
    }

    form.onsubmit = (e) => {
      e.preventDefault();
      if (busy) { busy.abort(); return; }
      send(input.value.trim());
    };
    input.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
    panel.onclick = (e) => {
      const sample = e.target.closest('[data-sample]');
      if (sample) { send(sample.textContent); return; }
      const spoiler = e.target.closest('.spoiler');
      if (spoiler) { spoiler.classList.toggle('open'); return; }
      if (busy) return;
      if (e.target.closest('[data-ref="new"]')) { delete store.current[mode]; persist(); chatPanel(panel, mode); input.focus(); return; }
      if (e.target.closest('[data-ref="clear"]')) {
        const c = currentChat(mode);
        if (c && !confirm(t('Бул маек өчүрүлөт. Улантайынбы?'))) return;
        store.chats = store.chats.filter((x) => x !== c);
        delete store.current[mode];
        persist();
        chatPanel(panel, mode);
        return;
      }
      const pick = e.target.closest('[data-chat]');
      if (pick) { store.current[mode] = pick.dataset.chat; persist(); chatPanel(panel, mode); return; }
      const del = e.target.closest('[data-del]');
      if (del) {
        store.chats = store.chats.filter((x) => x.id !== del.dataset.del);
        if (store.current[mode] === del.dataset.del) delete store.current[mode];
        persist();
        chatPanel(panel, mode);
        ref('hist').open = true;
      }
    };
    panel.onkeydown = (e) => { if (e.key === 'Enter' && e.target.matches('.spoiler')) e.target.classList.toggle('open'); };
    paintHist();
    show();
  }

  /* ---------- тест генератору ---------- */
  function quizPanel(panel) {
    let count = 5;
    panel.innerHTML = `<form class="aiquizf" data-ref="qform"><label class="fld"><span>${t('Кайсы тема боюнча тест керек?')}</span><input name="topic" class="txt" maxlength="200" required placeholder="${t('Мисалы: Ньютондун мыйзамдары')}"></label>
<div class="chips">${SAMPLES().quiz.map((x) => `<button type="button" class="chip" data-topic>${esc(x)}</button>`).join('')}</div>
<div class="aiopts"><span>${t('Суроолордун саны')}</span><div class="chips" data-ref="count">${[5, 10, 15].map((n) => `<button type="button" class="chip" data-n="${n}" aria-pressed="${n === count}">${n}</button>`).join('')}</div></div>
<div class="fb" role="alert" data-ref="qfb"></div><button class="btn aisend">${icon('Sparkles', 18)} ${t('Тест түзүү')}</button></form><div data-ref="quiz"></div>`;
    const f = ref('qform');
    const fb = ref('qfb');
    f.onclick = (e) => {
      const tp = e.target.closest('[data-topic]');
      if (tp) f.topic.value = tp.textContent;
      const n = e.target.closest('[data-n]');
      if (n) { count = +n.dataset.n; f.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', b === n)); }
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      const topic = f.topic.value.trim();
      if (topic.length < 2) { fb.className = 'fb show b'; fb.textContent = errorText('required'); return; }
      fb.className = 'fb';
      busy = new AbortController();
      box.classList.add('busy');
      f.querySelector('.aisend').disabled = true;
      ref('quiz').innerHTML = `<div class="ailoading"><span class="aidots"><i></i><i></i><i></i></span> ${t('AI {n} суроо даярдап жатат…', { n: count })}</div>`;
      try {
        const q = await aiApi.quiz({ topic, count, grade: +prefs.grade, level: prefs.level, lang });
        runQuiz(ref('quiz'), q);
      } catch (x) {
        ref('quiz').innerHTML = '';
        fb.className = 'fb show b';
        fb.textContent = AppError.from(x).message;
      }
      busy = null;
      box.classList.remove('busy');
      f.querySelector('.aisend').disabled = false;
      refresh();
    };
  }

  function runQuiz(el, { title, questions }) {
    const picks = new Array(questions.length).fill(null);
    let checked = false;
    const L = 'ABCD';
    function draw() {
      const right = questions.filter((q, i) => picks[i] === q.answer).length;
      const pct = Math.round((right / questions.length) * 100);
      el.innerHTML = `<h3 class="aiqt">${esc(title)}</h3>${checked ? `<div class="aiscore ${pct >= 80 ? 'g' : pct >= 50 ? 'y' : 'b'}"><b>${pct}%</b><span>${t('{n} / {all} туура', { n: right, all: questions.length })}</span><span>${pct >= 80 ? t('Эң сонун!') : pct >= 50 ? t('Жаман эмес! Каталарды карап чык.') : t('Теманы дагы бир жолу кайталап, кайра аракет кыл.')}</span></div>` : ''}
<ol class="aiq">${questions.map((q, i) => `<li class="${checked ? (picks[i] === q.answer ? 'ok' : 'bad') : ''}"><div class="md">${renderMd(q.question)}</div><div class="aiopts4">${q.options.map((o, j) => `<button class="chip${checked && j === q.answer ? ' ok' : ''}${checked && j === picks[i] && j !== q.answer ? ' bad' : ''}" data-q="${i}" data-o="${j}" aria-pressed="${picks[i] === j}"${checked ? ' disabled' : ''}><b>${L[j]}</b> ${renderMd(o, { inline: true })}</button>`).join('')}</div>${checked && picks[i] !== q.answer ? `<div class="aiexp md"><b>${picks[i] === null ? t('Жооп берилген жок.') : t('Туура эмес.')} ${t('Туура жооп: {x}', { x: L[q.answer] })}</b>${renderMd(q.explanation)}</div>` : ''}</li>`).join('')}</ol>
<div class="aiqbar">${checked ? `<button class="btn" data-again>${t('Кайра чечүү')}</button>` : `<button class="btn y" data-check>${t('Текшерүү')}</button><span class="sub">${t('Жооп берилди: {n} / {all}', { n: picks.filter((p) => p !== null).length, all: questions.length })}</span>`}</div>`;
    }
    el.onclick = (e) => {
      const b = e.target.closest('[data-q]');
      if (b && !checked) { picks[+b.dataset.q] = +b.dataset.o; draw(); return; }
      if (e.target.closest('[data-check]')) {
        const left = picks.filter((p) => p === null).length;
        if (left && !confirm(t('{n} суроого жооп бере элексиң. Баары бир текшерейинби?', { n: left }))) return;
        checked = true;
        draw();
        el.querySelector('.aiscore')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (e.target.closest('[data-again]')) { picks.fill(null); checked = false; draw(); el.scrollIntoView({ behavior: 'smooth' }); }
    };
    draw();
  }

  onUser(() => { if (!root.hidden && !busy) open(); });
  open();
  return open; // бет кайра ачылганда абал жаңырат
}
