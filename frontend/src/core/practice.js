/* Сабактын интерактивдүү тапшырмалары жана тести.
   Мазмуну src/lessons/<тил>/practice/<бөлүм>.js ичинде:
   { <сабак>: {
       tasks: [
         { num: 'суроо', a: сан, u: 'бирдик', h: 'багыт', e: 'чыгарылышы' },
         { match: 'тапшырма', pairs: [[сол, оң], …], h: 'багыт' },          // оң жактагылар кайталанбайт
         { sort: 'тапшырма', g: { 'Топ': ['нерсе', …], … }, h: 'багыт' } ],
       test: [['суроо', 'ТУУРА жооп', 'ката', 'ката', 'түшүндүрмө'], …] } }  // варианттар экранда аралашат
   Кайталоо жана текшерүү сабактарынын өз суроолору жок: алар мурунку сабактардан кокустан тандалат (POOLS). */
import * as progress from './progress.js';
import { choiceQuiz, feedback } from './ui.js';
import { XP_PER_CORRECT } from './topic.js';
import { SECTIONS } from '../data/lessons.js';
import { t as tr } from './i18n.js';
import { PUBLIC_LESSONS } from './access.js';

const files = import.meta.glob('../lessons/ky/practice/*.js');
// Ачык сабактын тапшырмалары өзүнчө файлда: бөлүмдүн жабык файлы конокко жүктөлбөйт (core/access.js)
const openFile = () => import('../lessons/ky/open/practice.js');
const isOpen = (from, to) => PUBLIC_LESSONS.some((n) => n >= from && n <= to);

export const XP_PER_TASK = 5;
/** Тесттен өтүү үчүн керектүү үлүш. */
export const PASS = 0.6;

const POOLS = { 12: [1, 11], 33: [13, 32], 34: [13, 32], 46: [35, 45], 47: [35, 45], 56: [48, 55], 66: [57, 65], 67: [48, 65], 68: [1, 65] };
const POOL_TASKS = 3;
const POOL_QUESTIONS = 10;

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Бөлүмдүн (же бардык бөлүмдөрдүн) тест суроолору — оюндар үчүн. */
export async function loadTests(sectionId) {
  const list = SECTIONS.filter((s) => !sectionId || s.id === sectionId);
  const mods = await Promise.all([...list.map((s) => files[`../lessons/ky/practice/${s.id}.js`]()), ...(list.some((s) => isOpen(s.from, s.to)) ? [openFile()] : [])]);
  return mods.flatMap((m) => Object.values(m.default)).flatMap((l) => l.test);
}

/** Файлдагы [суроо, туура, ката, ката, түшүндүрмө] → choiceQuiz форматы, варианттары аралаш. */
export function toChoice([q, right, w1, w2, explain]) {
  const options = shuffle([right, w1, w2]);
  return { q, options, answer: options.indexOf(right), explain };
}

/** Сабактын тапшырмалары (ачкычы менен) жана тест суроолорун берүүчү функция. */
export async function loadPractice(n) {
  const [from, to] = POOLS[n] || [n, n];
  // Ачык сабак гана керек болсо, бөлүмдүн жабык файлы жүктөлбөйт
  const onlyOpen = Array.from({ length: to - from + 1 }, (_, i) => from + i).every((k) => PUBLIC_LESSONS.includes(k));
  const mods = await Promise.all([...(onlyOpen ? [] : SECTIONS.filter((s) => s.from <= to && s.to >= from)
    .map((s) => files[`../lessons/ky/practice/${s.id}.js`]())), ...(isOpen(from, to) ? [openFile()] : [])]);
  const lessons = mods.flatMap((m) => Object.entries(m.default)).filter(([k]) => +k >= from && +k <= to).sort(([a], [b]) => a - b);
  const tasks = lessons.flatMap(([k, l]) => l.tasks.map((task, i) => ({ key: `${k}-${i}`, task })));
  const test = lessons.flatMap(([, l]) => l.test);
  return POOLS[n]
    ? { tasks: shuffle(tasks).slice(0, POOL_TASKS), questions: () => shuffle(test).slice(0, POOL_QUESTIONS) }
    : { tasks, questions: () => test };
}

/* ---------- тапшырмалар ---------- */

/** Окуучу жазган санды окуйт: «2 500», «0,5», «-3», «−3». Сан болбосо — NaN. */
export function parseNumber(s) {
  const c = s.replace(/[\s\u00a0]/g, '').replace(',', '.').replace('−', '-');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(c) ? Number(c) : NaN;
}

function mountNum(box, t, done) {
  let tries = 0;
  box.insertAdjacentHTML('beforeend', `<form class="inrow"><input class="num" inputmode="decimal" autocomplete="off" aria-label="${tr('Жообуң')}${t.u ? `, ${t.u}` : ''}"><span>${t.u}</span><button class="btn y">${tr('Текшерүү')}</button></form><div class="fb" role="status"></div>`);
  const form = box.querySelector('form');
  const input = form.querySelector('input');
  const fb = box.querySelector('.fb');
  const lock = () => form.querySelectorAll('input, button').forEach((x) => (x.disabled = true));
  form.onsubmit = (e) => {
    e.preventDefault();
    const v = parseNumber(input.value);
    if (Number.isNaN(v)) return feedback(fb, false, tr('Жоопту сан менен жаз. Мисалы: 2,5'));
    if (Math.abs(v - t.a) <= Math.abs(t.a) * 0.01 + 1e-9) {
      lock();
      return done(fb, true, t.e);
    }
    tries++;
    feedback(fb, false, `<b>${tr('Азырынча туура эмес.')}</b> ${t.h}`, tries < 2 ? null : {
      label: tr('Чыгарылышын көрүү'),
      onClick: () => { lock(); done(fb, false, t.e); },
    });
  };
}

export function mountMatch(box, t, done) {
  const btn = (side, i, text) => `<button class="opt" data-side="${side}" data-i="${i}">${text}</button>`;
  const ids = t.pairs.map((_, i) => i);
  box.insertAdjacentHTML('beforeend', `<div class="pmatch"><div>${shuffle(ids).map((i) => btn('l', i, t.pairs[i][0])).join('')}</div><div>${shuffle(ids).map((i) => btn('r', i, t.pairs[i][1])).join('')}</div></div><div class="fb" role="status"></div>`);
  const fb = box.querySelector('.fb');
  const picked = { l: null, r: null };
  let left = t.pairs.length;
  let mistakes = 0;
  box.querySelector('.pmatch').onclick = (e) => {
    const b = e.target.closest('.opt');
    if (!b) return;
    const side = b.dataset.side;
    box.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
    if (picked[side]) { picked[side].classList.remove('pick'); picked[side].setAttribute('aria-pressed', 'false'); }
    picked[side] = b;
    b.classList.add('pick');
    b.setAttribute('aria-pressed', 'true');
    const { l, r } = picked;
    if (!l || !r) return;
    picked.l = picked.r = null;
    const ok = l.dataset.i === r.dataset.i;
    [l, r].forEach((x) => {
      x.classList.remove('pick');
      x.removeAttribute('aria-pressed');
      x.classList.add(ok ? 'good' : 'bad');
      if (ok) x.disabled = true;
    });
    if (!ok) {
      mistakes++;
      feedback(fb, false, `<b>${tr('Бул жуп туура келбейт.')}</b> ${t.h}`);
    } else if (--left === 0) done(fb, mistakes <= 1, '', mistakes);
    else feedback(fb, true, tr('Туура! Дагы {n} жуп калды.', { n: left }));
  };
}

function mountSort(box, t, done) {
  const groups = Object.keys(t.g);
  const queue = shuffle(groups.flatMap((g) => t.g[g].map((item) => [item, g])));
  const total = queue.length;
  box.insertAdjacentHTML('beforeend', `<p class="pitem" aria-live="polite"></p><div class="opts">${groups.map((g) => `<button class="opt" data-g="${g}">${g}</button>`).join('')}</div><div class="pgroups">${groups.map((g) => `<div><b>${g}</b><ul></ul></div>`).join('')}</div><div class="fb" role="status"></div>`);
  const fb = box.querySelector('.fb');
  const item = box.querySelector('.pitem');
  const lists = box.querySelectorAll('.pgroups ul');
  let mistakes = 0;
  const show = () => { item.innerHTML = `<span>${total - queue.length + 1} / ${total}</span> ${queue[0][0]}`; };
  box.querySelector('.opts').onclick = (e) => {
    const b = e.target.closest('.opt');
    if (!b) return;
    const [name, g] = queue[0];
    if (b.dataset.g !== g) {
      mistakes++;
      return feedback(fb, false, `<b>${tr('Дагы ойлон.')}</b> ${t.h}`);
    }
    lists[groups.indexOf(g)].insertAdjacentHTML('beforeend', `<li>${name}</li>`);
    queue.shift();
    if (queue.length) {
      fb.className = 'fb';
      return show();
    }
    item.remove();
    box.querySelector('.opts').remove();
    done(fb, mistakes <= 1, '', mistakes);
  };
  show();
}

/** Тапшырмалардын тизмесин sec бөлүмүнө чийет. level — аталыштын деңгээли. */
export function mountTasks(sec, tasks, title = tr('Практикалык тапшырмалар'), level = 2) {
  sec.innerHTML = `<h${level}>${title}</h${level}><p class="sub">${tr('Ар бир туура аткарылган тапшырма — +{n} XP (биринчи жолу гана).', { n: XP_PER_TASK })}</p>${tasks.map(() => '<div class="lex"></div>').join('')}`;
  sec.querySelectorAll('.lex').forEach((box, i) => {
    const { key, task } = tasks[i];
    const start = () => {
      box.innerHTML = `<p class="q">${i + 1}. ${task.num || task.match || task.sort}${progress.taskSolved(key) ? ` <span class="done">✓ ${tr('аткарылган')}</span>` : ''}</p>`;
      const mount = task.num ? mountNum : task.match ? mountMatch : mountSort;
      mount(box, task, (fb, ok, text, mistakes) => {
        const first = ok && progress.solveTask(key, XP_PER_TASK);
        const msg = ok ? `<b>${tr('Туура!')}</b> ${text}${first ? ` <b>+${XP_PER_TASK} XP</b>` : ''}`
          : mistakes ? tr('Бүттү, бирок {n} ката кетти. Бирден көп эмес ката менен аткарсаң, XP аласың.', { n: mistakes })
          : `<b>${tr('Чыгарылышы:')}</b> ${text} ${tr('Түшүнгөн болсоң, кайра өзүң чыгарып көр.')}`;
        feedback(fb, ok, msg, ok ? null : { label: `↻ ${tr('Кайра аткаруу')}`, onClick: () => { start(); box.querySelector('input, button').focus(); } });
      });
    };
    start();
  });
}

/* ---------- тест ---------- */

/** Сабактын тести. XP биринчи тапшырганда гана берилет, эң жакшы жыйынтык сакталат. */
export function mountTest(sec, n, getQuestions) {
  const key = `lesson-${n}`;
  sec.innerHTML = `<h2>${tr('Тест')}</h2><p class="sub" data-ref="best"></p><div class="tbox"></div>`;
  const box = sec.querySelector('.tbox');
  const paintBest = () => {
    const b = progress.getTest(n);
    sec.querySelector('[data-ref="best"]').textContent = b ? `${tr('Эң жакшы жыйынтыгың')}: ${b.ok} / ${b.total}`
      : tr('Ар бир туура жооп — +{n} XP (биринчи тапшырганда гана).', { n: XP_PER_CORRECT });
  };
  function start() {
    const questions = shuffle(getQuestions()).map(toChoice);
    choiceQuiz(box, questions, {
      onFinish(ok, total) {
        const first = !progress.quizRewarded(key);
        const passed = ok / total >= PASS;
        progress.saveTest(n, ok, total);
        if (passed) progress.markLesson(n, true);
        if (first) {
          progress.markQuizRewarded(key);
          if (ok) progress.addXP(ok * XP_PER_CORRECT);
        }
        paintBest();
        const msg = ok === total ? tr('Эң сонун! Сабак толук өздөштүрүлдү.')
          : passed ? tr('Жакшы! Сабак өтүлдү деп белгиленди. Ката кеткен суроолорду кайра карап чык.')
          : tr('Теорияны жана мисалдарды дагы бир карап, кайра аракет кыл.');
        box.innerHTML = `<div class="win"><div class="stars">${ok} / ${total}</div><p class="sub" style="margin:6px auto">${msg}${first && ok ? ` +${ok * XP_PER_CORRECT} XP` : ''}</p><div class="row" style="justify-content:center"><button class="btn y">↻ ${tr('Кайра тапшыруу')}</button>${passed ? '' : `<a class="btn" href="#lesson/${n}" data-go="lesson-${n}-teo">${tr('Теорияга кайтуу')}</a>`}</div></div>`;
        box.querySelector('button').onclick = start;
      },
    });
  }
  paintBest();
  start();
}
