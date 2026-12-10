/* Прогресс: XP, деңгээл, жылдыздар, күндөр катары. localStorage'де сакталат
   (try/catch менен — жеке режимде же сактагыч толуп калса да сайт иштей берет). */

const KEY = 'fizoyun'; // прототип менен бирдей ачкыч — эски прогресс жоголбойт

/** Бир деңгээл үчүн канча XP керек. */
export const XP_PER_LEVEL = 100;

const fresh = () => ({ xp: 0, done: {}, quiz: {}, lessons: {}, tasks: {}, tests: {}, games: {}, medals: {}, log: [],
  day: { date: null, paid: {} }, owner: null, streak: { last: null, count: 0 } });
const LOG_MAX = 100;

let state = fresh();
try {
  state = Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}'));
} catch (e) { /* бузук маалымат — таза баштайбыз */ }

/* Прототипте тесттин белгиси done.test деп сакталчу, ошондуктан «өтүлдү» эсеби
   бирге көбөйүп кетчү. Эми ал quiz.kyimyl болуп көчөт. */
if (state.done && state.done.test) {
  state.quiz = Object.assign({}, state.quiz, { kyimyl: true });
  delete state.done.test;
  save();
}

const listeners = new Set();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}
function emit() { listeners.forEach((fn) => fn(state)); }

/** Прогресс өзгөргөндө чакырылуучу функцияны каттайт. Өчүрүүчү функция кайтарат. */
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/* Тесттин же оюндун жыйынтыгы (core/account.js аны серверге өзүнчө жөнөтөт):
   { kind: 'test', lesson, ok, total } | { kind: 'game', id, score } */
const results = new Set();
export function onResult(fn) { results.add(fn); return () => results.delete(fn); }
const result = (r) => results.forEach((fn) => fn(r));

/* ---------- күндөр катары 🔥 ---------- */

/** Жергиликтүү убакыт боюнча бүгүнкү күн: 'YYYY-MM-DD'. */
function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 86400000);
}

/** Бүгүн XP алынды — катарды жаңыртат: кечээ ойногон болсо +1, андан эрте болсо 1ден башталат. */
function touchStreak() {
  const today = dayKey();
  const s = state.streak;
  if (s.last === today) return;
  s.count = s.last && daysBetween(s.last, today) === 1 ? s.count + 1 : 1;
  s.last = today;
}

/** Учурдагы катар: бүгүн же кечээ ойносо гана сакталат, болбосо 0. */
export function getStreak() {
  const s = state.streak;
  if (!s.last) return 0;
  return daysBetween(s.last, dayKey()) <= 1 ? s.count : 0;
}
export const playedToday = () => state.streak.last === dayKey();

/* ---------- XP жана деңгээл ---------- */

export const getXP = () => state.xp;

export function addXP(n) {
  const before = getLevel().level;
  state.xp += n;
  today().xp = (today().xp || 0) + n;
  if (getLevel().level > before) note('level', getLevel().level);
  touchStreak();
  save();
  emit();
}

/** Деңгээл: 0–99 XP → 1, 100–199 → 2 ж.б. */
export function getLevel() {
  const level = Math.floor(state.xp / XP_PER_LEVEL) + 1;
  const into = state.xp % XP_PER_LEVEL;
  return { level, into, toNext: XP_PER_LEVEL - into };
}

/* ---------- жылдыздар жана тесттер ---------- */

/** Теманын жылдыздары (0–3). */
export const getStars = (slug) => state.done[slug] || 0;

/** Жылдыздарды сактайт — мурунку мыкты натыйжадан азайбайт. */
export function setStars(slug, stars) {
  state.done[slug] = Math.max(state.done[slug] || 0, stars);
  save();
  emit();
}

/** Канча тема өтүлдү (жок дегенде 1 жылдыз). */
export const doneCount = () => Object.values(state.done).filter((s) => s > 0).length;

/** Тест үчүн XP мурун берилгенби (XP бир жолу гана берилет). */
export const quizRewarded = (slug) => !!state.quiz[slug];
export function markQuizRewarded(slug) {
  state.quiz[slug] = true;
  save();
}

/* ---------- 68 сабак (data/lessons.js) ---------- */

/** Сабактын интерактивдүү оюну өтүлгөнбү (тема сабакты толук камтыса гана эсептелет). */
export const isLessonPassedByGame = (lesson) => !!lesson.topic && !lesson.part && getStars(lesson.topic) > 0;

/** Сабак өтүлдүбү: окуучу өзү белгилеген же теманын оюнунан өткөн. */
export const isLessonDone = (lesson) => !!state.lessons[lesson.n] || isLessonPassedByGame(lesson);

/** Сабакты «өттүм» деп белгилейт же белгини алып салат. XP берилбейт: XP оюн жана тест үчүн. */
export function markLesson(n, done) {
  if (done && !state.lessons[n]) note('lesson', n);
  if (done) state.lessons[n] = true;
  else delete state.lessons[n];
  save();
  emit();
}

/** Практикалык тапшырма мурун аткарылганбы. Ачкычы: '<сабак>-<индекс>'. */
export const taskSolved = (key) => !!state.tasks[key];

/** Тапшырманы аткарылды деп белгилеп, XP кошот. Мурун аткарылган болсо — false. */
export function solveTask(key, xp) {
  if (state.tasks[key]) return false;
  state.tasks[key] = true;
  bump(/^(lab|sim)-/.test(key) ? 'lab' : 'task');
  addXP(xp);
  return true;
}

/** Сабактын тестинин эң жакшы жыйынтыгы: { ok, total } же undefined. */
export const getTest = (n) => state.tests[n];
export function saveTest(n, ok, total) {
  const b = state.tests[n];
  if (!b || ok / total > b.ok / b.total) state.tests[n] = { ok, total };
  if (ok / total >= 0.6) bump('test');
  note('test', n, `${ok} / ${total}`);
  save();
  emit();
  result({ kind: 'test', lesson: +n, ok, total });
}

/* ---------- оюндар бөлүмү (pages/game.js) ---------- */

/** Оюндагы эң жакшы жыйынтык (туура жооптордун саны). */
export const getGame = (id) => state.games[id] || 0;
/** Жыйынтыкты сактайт. XP рекорд жаңырганда гана: ар бир кошумча туура жооп үчүн 5. Кайтарат: алынган XP. */
export function saveGame(id, score) {
  const gain = Math.max(0, score - getGame(id)) * 5;
  state.games[id] = Math.max(getGame(id), score);
  if (score > 0) bump('game');
  note('game', id, score);
  if (gain) addXP(gain);
  else { save(); emit(); }
  result({ kind: 'game', id, score });
  return gain;
}

/* ---------- сабактын өз оюну (core/play.js) ---------- */

/** Ар бир жаңы жылдыз үчүн XP. Кайра ойногондо мурунку жылдыздар үчүн кайра берилбейт. */
export const XP_PER_STAR = 10;
const isLessonGame = (id) => id.startsWith('lesson-');
export const getLessonGame = (n) => state.games[`lesson-${n}`] || 0;
/** Жылдыздарды (1–3) сактайт. Кайтарат: алынган XP. */
export function saveLessonGame(n, stars) {
  const id = `lesson-${n}`;
  const gain = Math.max(0, stars - getLessonGame(n)) * XP_PER_STAR;
  state.games[id] = Math.max(getLessonGame(n), stars);
  bump('game');
  note('game', id, stars);
  if (gain) addXP(gain);
  else { save(); emit(); }
  result({ kind: 'game', id, score: stars });
  return gain;
}

/* ---------- күндүк эсеп, тарых, медалдар ---------- */

/** Бүгүнкү эсептегичтер: { xp, task, lab, test, game, paid }. */
export function today() {
  if (state.day.date !== dayKey()) state.day = { date: dayKey(), paid: {} };
  return state.day;
}
function bump(kind) { today()[kind] = (today()[kind] || 0) + 1; }
/** Жетишкендиктердин тарыхына жазат: k — түрү, n — эмне, v — жыйынтыгы. */
function note(k, n, v) {
  state.log.push({ at: new Date().toISOString(), k, n, ...(v === undefined ? {} : { v }) });
  state.log = state.log.slice(-LOG_MAX);
}
export const getLog = () => [...state.log].reverse();
/** Күндүк максат үчүн XP: бир күндө бир жолу. */
export function payDaily(id, xp) {
  if (today().paid[id]) return;
  today().paid[id] = true;
  addXP(xp);
}
export const hasMedal = (id) => !!state.medals[id];
export function giveMedal(id) {
  if (state.medals[id]) return;
  state.medals[id] = new Date().toISOString();
  note('medal', id);
  save();
  emit();
}
export const counts = () => ({
  tasks: Object.keys(state.tasks).length,
  labs: Object.keys(state.tasks).filter((k) => /^(lab|sim)-/.test(k)).length,
  tests: Object.keys(state.tests).length,
  perfect: Object.values(state.tests).filter((x) => x.ok === x.total).length,
  games: Object.entries(state.games).filter(([id, s]) => s > 0 && !isLessonGame(id)).length, // жалпы оюндар гана
});

/* ---------- аккаунт менен шайкештирүү (core/account.js → backend /api/progress) ---------- */

export const snapshot = () => structuredClone(state);
/** Сервердеги прогрессти ушул браузердегиси менен бириктирет: эч нерсе жоголбойт.
    Бул браузерде башка окуучунун прогресси калган болсо, ал кошулбайт. */
export function mergeFrom(remote, owner) {
  const a = state.owner && state.owner !== owner ? fresh() : state;
  const b = Object.assign(fresh(), remote);
  const best = (x, y, better) => {
    const out = { ...x };
    for (const k of Object.keys(y)) if (!(k in out) || better(y[k], out[k])) out[k] = y[k];
    return out;
  };
  const more = (x, y) => x > y;
  const seen = new Set();
  state = {
    ...b, ...a, owner,
    xp: Math.max(a.xp, b.xp),
    done: best(a.done, b.done, more),
    quiz: { ...b.quiz, ...a.quiz },
    lessons: { ...b.lessons, ...a.lessons },
    tasks: { ...b.tasks, ...a.tasks },
    tests: best(a.tests, b.tests, (x, y) => x.ok / x.total > y.ok / y.total),
    games: best(a.games, b.games, more),
    medals: { ...a.medals, ...b.medals },
    log: [...a.log, ...b.log].filter((x) => { const k = x.at + x.k + x.n; return !seen.has(k) && seen.add(k); }).sort((x, y) => (x.at < y.at ? -1 : 1)).slice(-LOG_MAX),
    day: a.day.date === b.day.date ? { ...b.day, ...a.day, paid: { ...b.day.paid, ...a.day.paid } } : [a.day, b.day].sort((x, y) => ((x.date || '') < (y.date || '') ? 1 : -1))[0],
    streak: (a.streak.last || '') === (b.streak.last || '') ? (a.streak.count > b.streak.count ? a.streak : b.streak) : (a.streak.last || '') > (b.streak.last || '') ? a.streak : b.streak,
  };
  save();
  emit();
}

/** Бардык прогрессти тазалайт (мисалы, мектептин жалпы компьютеринде). */
export function reset() {
  state = fresh();
  save();
  emit();
}
