/* Окуу планы: бөлүмдөр (topics) жана 68 сабак (lessons). Тизме баарына ачык; ар бир сабакта locked белгиси —
   ушул колдонуучу аны ача алабы. Жабык сабактын мазмуну (интерактивдүү бөлүгү) берилбейт. */
import { canOpenLesson } from '../utils/access.js';
import { fail } from '../utils/httpError.js';

const view = (l, user) => ({ id: l.id, topic_id: l.topic_id, title: l.title, note: l.note, short: l.short, is_public: l.is_public, locked: !canOpenLesson(user, l),
  ...(canOpenLesson(user, l) ? { interactive: l.interactive } : {}) });

export function lessonController({ db }) {
  return {
    async topics(req, res) {
      const r = await db.query(`select t.id, t.slug, t.title, t.position, t.lesson_from, t.lesson_to, count(l.id)::int as lessons
        from topics t left join lessons l on l.topic_id = t.id group by t.id order by t.position`);
      res.json({ topics: r.rows });
    },
    async list(req, res) {
      const { topic } = req.query;
      const r = await db.query(`select * from lessons ${topic ? 'where topic_id = $1' : ''} order by id`, topic ? [topic] : []);
      // Кирген окуучуга өз прогресси кошо
      const mine = req.user ? new Map((await db.query('select lesson_id, completed, percent from progress where user_id = $1', [req.user.id])).rows.map((p) => [p.lesson_id, p])) : new Map();
      res.json({ lessons: r.rows.map((l) => ({ ...view(l, req.user), ...(req.user ? { completed: !!mine.get(l.id)?.completed, percent: mine.get(l.id)?.percent ?? 0 } : {}) })) });
    },
    async one(req, res) {
      const r = await db.query('select l.*, t.title as topic_title, t.slug as topic_slug from lessons l join topics t on t.id = l.topic_id where l.id = $1', [req.params.id]);
      const l = r.rows[0] ?? fail(404, 'not_found');
      if (!canOpenLesson(req.user, l)) fail(req.user ? 403 : 401, req.user ? 'need_approval' : 'need_login', { lesson: { id: l.id, title: l.title, locked: true } });
      const p = req.user ? (await db.query('select completed, stars, best_ok, best_total, percent from progress where user_id = $1 and lesson_id = $2', [req.user.id, l.id])).rows[0] : null;
      res.json({ lesson: { ...view(l, req.user), topic: { id: l.topic_id, slug: l.topic_slug, title: l.topic_title }, progress: p ?? null } });
    },
  };
}
