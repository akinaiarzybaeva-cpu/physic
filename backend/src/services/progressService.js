/* Прогресс. Браузер толук прогрессти (XP, жылдыздар, тесттер, медалдар) жөнөтөт — ал localStorage'дагы эски прогресс
   менен бириктирилген болот, ошондуктан аккаунтсуз топтолгон прогресс да жоголбойт. Мугалим көрүүчү таблицалар
   (progress, game_results, lab_results, achievements) ушул маалыматтан эсептелет.
   Эскертүү: XP'ни браузер эсептейт, ошондуктан ал мотивация үчүн. Баа үчүн мугалимдин тесттери (сервер текшерет) колдонулат. */
import { fail } from '../utils/httpError.js';

const LESSONS = 68;
const MAX_BYTES = 200_000;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);
/** Сабактын жалпы пайызы: өтүлдү 40%, ар бир жылдыз 10%, тесттин эң жакшы жыйынтыгы 30%. */
export const percentOf = ({ completed, stars, ok, total }) => Math.min(100, (completed ? 40 : 0) + 10 * Math.min(3, stars) + (total ? Math.round((30 * ok) / total) : 0));

const PERCENT_SQL = `least(100, (case when p.completed then 40 else 0 end) + 10 * p.stars + coalesce(round(30.0 * p.best_ok / nullif(p.best_total, 0))::int, 0))`;

/** Браузердеги прогресстин сүрөтүн сактайт жана таблицаларды жаңылайт (бир транзакцияда). */
export async function syncSnapshot(db, userId, p) {
  if (Buffer.byteLength(JSON.stringify(p)) > MAX_BYTES) fail(413, 'too_big');
  const xp = Math.min(p.xp, 1_000_000);
  const lessons = isObj(p.lessons) ? p.lessons : {};
  const games = isObj(p.games) ? p.games : {};
  const tests = isObj(p.tests) ? p.tests : {};
  const rows = [];
  for (let n = 1; n <= LESSONS; n++) {
    const completed = lessons[n] === true;
    const stars = int(games[`lesson-${n}`], 0, 3) ?? 0;
    const t = tests[n];
    const total = isObj(t) ? int(t.total, 1, 100) : null;
    const ok = total ? int(t.ok, 0, total) : null;
    if (completed || stars || ok !== null) rows.push({ n, completed, stars, ok, total: ok === null ? null : total });
  }
  const medals = Object.entries(isObj(p.medals) ? p.medals : {}).filter(([k]) => /^[\w-]{1,40}$/.test(k))
    .map(([k, v]) => [k, typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString()]);
  const scores = Object.entries(games).filter(([k, v]) => /^[a-z0-9-]{1,40}$/.test(k) && int(v, 0, 100_000) !== null);
  const labs = new Map();
  for (const k of Object.keys(isObj(p.tasks) ? p.tasks : {})) {
    if (!/^(lab|sim)-/.test(k)) continue;
    const id = k.replace(/-\d+$/, '').slice(0, 40);
    labs.set(id, (labs.get(id) ?? 0) + 1);
  }

  await db.tx(async (q) => {
    await q.query(`insert into progress_state (user_id, data, xp, updated_at) values ($1, $2, $3, now())
      on conflict (user_id) do update set data = excluded.data, xp = excluded.xp, updated_at = now()`, [userId, p, xp]);
    if (rows.length) {
      // Жакшыраак жыйынтык гана жазылат: прогресс эч качан артка кетпейт
      await q.query(`insert into progress as p (user_id, lesson_id, completed, stars, best_ok, best_total)
        select $1, * from unnest($2::int[], $3::bool[], $4::int[], $5::int[], $6::int[])
        on conflict (user_id, lesson_id) do update set
          completed = p.completed or excluded.completed,
          stars = greatest(p.stars, excluded.stars),
          best_ok = case when p.best_total is null or (excluded.best_total is not null and excluded.best_ok::numeric / excluded.best_total > p.best_ok::numeric / p.best_total) then excluded.best_ok else p.best_ok end,
          best_total = case when p.best_total is null or (excluded.best_total is not null and excluded.best_ok::numeric / excluded.best_total > p.best_ok::numeric / p.best_total) then excluded.best_total else p.best_total end,
          updated_at = now()`,
      [userId, rows.map((r) => r.n), rows.map((r) => r.completed), rows.map((r) => r.stars), rows.map((r) => r.ok), rows.map((r) => r.total)]);
      await q.query(`update progress p set percent = ${PERCENT_SQL} where p.user_id = $1`, [userId]);
    }
    if (medals.length) {
      await q.query(`insert into achievements (user_id, code, earned_at) select $1, * from unnest($2::text[], $3::timestamptz[]) on conflict do nothing`,
        [userId, medals.map((m) => m[0]), medals.map((m) => m[1])]);
    }
    if (scores.length) {
      await q.query(`insert into game_results as g (user_id, game, score) select $1, * from unnest($2::text[], $3::int[])
        on conflict (user_id, game) do update set score = greatest(g.score, excluded.score), updated_at = case when excluded.score > g.score then now() else g.updated_at end`,
      [userId, scores.map((s) => s[0]), scores.map((s) => s[1])]);
    }
    if (labs.size) {
      await q.query(`insert into lab_results as l (user_id, lab, tasks_done) select $1, * from unnest($2::text[], $3::int[])
        on conflict (user_id, lab) do update set tasks_done = greatest(l.tasks_done, excluded.tasks_done), updated_at = now()`,
      [userId, [...labs.keys()], [...labs.values()]]);
    }
  });
}

/** Тесттин бир аракети: сервер пайызды эсептейт, тарыхка жазат жана эң жакшысын жаңылайт. */
export async function saveQuiz(db, userId, { lesson, correct, total }) {
  const score = Math.round((100 * correct) / total);
  return db.tx(async (q) => {
    await q.query('insert into quiz_results (user_id, lesson_id, correct, total, score) values ($1, $2, $3, $4, $5)', [userId, lesson, correct, total, score]);
    await q.query(`insert into progress as p (user_id, lesson_id, best_ok, best_total) values ($1, $2, $3, $4)
      on conflict (user_id, lesson_id) do update set
        best_ok = case when p.best_total is null or $3::numeric / $4 > p.best_ok::numeric / p.best_total then $3 else p.best_ok end,
        best_total = case when p.best_total is null or $3::numeric / $4 > p.best_ok::numeric / p.best_total then $4 else p.best_total end,
        updated_at = now()`, [userId, lesson, correct, total]);
    const r = await q.query(`update progress p set percent = ${PERCENT_SQL} where user_id = $1 and lesson_id = $2 returning best_ok, best_total, percent`, [userId, lesson]);
    const best = r.rows[0];
    return { score, passed: score >= 60, best: { correct: best.best_ok, total: best.best_total }, percent: best.percent };
  });
}

/** Оюндун жыйынтыгы: эң жакшысы сакталат. 'lesson-N' — сабактын оюну, упай = жылдыздар (0–3). */
export async function saveGame(db, userId, { game, score }) {
  const lesson = /^lesson-(\d+)$/.exec(game)?.[1];
  const value = lesson ? Math.min(3, score) : score;
  return db.tx(async (q) => {
    const r = await q.query(`insert into game_results as g (user_id, game, score) values ($1, $2, $3)
      on conflict (user_id, game) do update set score = greatest(g.score, excluded.score), plays = g.plays + 1, updated_at = now()
      returning score, plays`, [userId, game, value]);
    if (lesson) {
      await q.query(`insert into progress as p (user_id, lesson_id, stars) values ($1, $2, $3)
        on conflict (user_id, lesson_id) do update set stars = greatest(p.stars, excluded.stars), updated_at = now()`, [userId, +lesson, value]);
      await q.query(`update progress p set percent = ${PERCENT_SQL} where user_id = $1 and lesson_id = $2`, [userId, +lesson]);
    }
    return { best: r.rows[0].score, plays: r.rows[0].plays, record: r.rows[0].score === value };
  });
}

/** Бир колдонуучунун бардык жыйынтыгы (кабинет, мугалимдин жана админдин панели). */
export async function resultsOf(db, userId) {
  const [lessons, games, labs, medals, state] = await Promise.all([
    db.query('select lesson_id, completed, stars, best_ok, best_total, percent, updated_at from progress where user_id = $1 order by lesson_id', [userId]),
    db.query('select game, score, plays, updated_at from game_results where user_id = $1 order by game', [userId]),
    db.query('select lab, tasks_done from lab_results where user_id = $1 order by lab', [userId]),
    db.query('select code, earned_at from achievements where user_id = $1 order by earned_at', [userId]),
    db.query('select xp, updated_at from progress_state where user_id = $1', [userId]),
  ]);
  const quizzes = await db.query('select lesson_id, correct, total, score, created_at from quiz_results where user_id = $1 order by created_at desc limit 50', [userId]);
  return { lessons: lessons.rows, games: games.rows, labs: labs.rows, medals: medals.rows, quizzes: quizzes.rows,
    xp: state.rows[0]?.xp ?? 0, updated: state.rows[0]?.updated_at ?? null };
}
