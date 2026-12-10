/* Прогресс, тесттер жана оюндар. */
import * as progress from '../services/progressService.js';
import { canOpenLesson, hasAccess } from '../utils/access.js';
import { fail } from '../utils/httpError.js';

export function progressController({ db }) {
  const lessonOf = async (id) => (await db.query('select id, is_public from lessons where id = $1', [id])).rows[0];
  return {
    async get(req, res) {
      const state = (await db.query('select data, xp, updated_at from progress_state where user_id = $1', [req.user.id])).rows[0];
      const lessons = (await db.query('select lesson_id, completed, stars, best_ok, best_total, percent, updated_at from progress where user_id = $1 order by lesson_id', [req.user.id])).rows;
      res.json({ state: state?.data ?? {}, xp: state?.xp ?? 0, updated_at: state?.updated_at ?? null, lessons });
    },
    async sync(req, res) {
      await progress.syncSnapshot(db, req.user.id, req.body);
      res.json({ ok: true });
    },
    async quiz(req, res) {
      if (!canOpenLesson(req.user, await lessonOf(req.body.lesson))) fail(403, 'need_approval');
      res.status(201).json(await progress.saveQuiz(db, req.user.id, req.body));
    },
    async game(req, res) {
      const lesson = /^lesson-(\d+)$/.exec(req.body.game)?.[1];
      const ok = lesson ? canOpenLesson(req.user, await lessonOf(+lesson)) : hasAccess(req.user); // жалпы оюндар — корголгон бөлүм
      if (!ok) fail(403, 'need_approval');
      res.status(201).json(await progress.saveGame(db, req.user.id, req.body));
    },
    async results(req, res) {
      res.json(await progress.resultsOf(db, req.user.id));
    },
  };
}
