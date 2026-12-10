/* Мугалимдин кабинети: окуучулардын тизмеси жана прогресси, тапшырмалар (тесттер), баалоо, окуу материалдары.
   Мугалим жана админ гана (routes/teacherRoutes.js). Окуучу тапшырманы көрүп, тапшыра алат (уруксаты болсо). */
import * as users from '../models/userModel.js';
import { saveFile, sendFile } from '../services/fileService.js';
import { isStaff } from '../utils/access.js';
import { fail } from '../utils/httpError.js';

/** Тапшыра электе туура жооптор алынып салынат. */
const hideAnswers = (qs) => qs?.map(({ answer, ...q }) => q) ?? null;

export function teacherController({ db }) {
  const taskOf = async (id) => (await db.query('select * from teacher_tasks where id = $1', [id])).rows[0] ?? fail(404, 'not_found');
  const canEdit = (me, ownerId) => ownerId === me.id || me.role === 'admin';

  return {
    /** Окуучулар жана ар биринин жыйынтыгы. */
    async students(req, res) {
      const [people, rows] = await Promise.all([
        db.query(`select u.id, u.email, u.first_name, u.last_name, u.role, u.access_status, u.avatar_file, u.created_at, u.approved_at, u.last_login_at,
            coalesce(s.xp, 0) as xp, s.updated_at as progress_at
          from users u left join progress_state s on s.user_id = u.id where u.role = 'student' order by u.last_name, u.first_name`),
        db.query("select p.user_id, p.lesson_id, p.completed, p.best_ok, p.best_total, p.percent from progress p join users u on u.id = p.user_id where u.role = 'student'"),
      ]);
      const by = new Map();
      rows.rows.forEach((r) => by.set(r.user_id, [...(by.get(r.user_id) ?? []), r]));
      res.json({ students: people.rows.map((p) => ({ ...users.publicUser(p), xp: p.xp, updated: p.progress_at, last_login_at: p.last_login_at, rows: by.get(p.id) ?? [] })) });
    },

    /* ---------- тапшырмалар ---------- */
    async tasks(req, res) {
      const list = (await db.query('select id, teacher_id, title, description, lesson, due, created_at, questions is not null as has_test from teacher_tasks order by created_at desc')).rows;
      const subs = isStaff(req.user)
        ? (await db.query('select task_id, user_id, points from task_submissions')).rows
        : (await db.query('select task_id, points, comment from task_submissions where user_id = $1', [req.user.id])).rows;
      res.json({ tasks: list, submissions: subs });
    },
    async createTask(req, res) {
      const t = req.body;
      const r = await db.query('insert into teacher_tasks (teacher_id, title, description, lesson, questions, due) values ($1, $2, $3, $4, $5, $6) returning id',
        [req.user.id, t.title, t.description, t.lesson, t.questions && JSON.stringify(t.questions), t.due]);
      res.status(201).json({ id: r.rows[0].id });
    },
    async deleteTask(req, res) {
      const t = await taskOf(req.params.id);
      if (!canEdit(req.user, t.teacher_id)) fail(403, 'forbidden');
      await db.query('delete from teacher_tasks where id = $1', [t.id]);
      res.status(204).end();
    },
    async task(req, res) {
      const t = await taskOf(req.params.id);
      const s = (await db.query('select answers, points, comment from task_submissions where task_id = $1 and user_id = $2', [t.id, req.user.id])).rows[0];
      const open = isStaff(req.user) || !!s;
      res.json({ task: { id: t.id, title: t.title, description: t.description, lesson: t.lesson, due: t.due, questions: open ? t.questions : hideAnswers(t.questions),
        answers: s?.answers ?? null, points: s?.points ?? null, comment: s?.comment ?? null } });
    },
    /** Окуучу тапшырат. Тандоо суроолорун сервер текшерет, ачык суроолорду мугалим баалайт. */
    async submit(req, res) {
      if (req.user.role !== 'student') fail(403, 'forbidden');
      const t = await taskOf(req.params.id);
      if (!t.questions) fail(400, 'bad_input');
      const { answers } = req.body;
      if (answers.length !== t.questions.length) fail(400, 'bad_input');
      const clean = [];
      const points = t.questions.map((q, i) => {
        const a = answers[i];
        if (q.type === 'open') {
          const text = typeof a === 'string' ? a.slice(0, 2000) : '';
          clean.push(text);
          return text.trim() ? null : 0;
        }
        const k = Number.isInteger(a) ? a : -1;
        clean.push(k);
        return k === q.answer ? 1 : 0;
      });
      await db.query('insert into task_submissions (task_id, user_id, answers, points) values ($1, $2, $3, $4)', [t.id, req.user.id, JSON.stringify(clean), JSON.stringify(points)])
        .catch((e) => (e.code === '23505' ? fail(409, 'already_sent') : Promise.reject(e)));
      res.status(201).json({ points });
    },
    async submissions(req, res) {
      const t = await taskOf(req.params.id);
      const r = await db.query('select id, user_id, answers, points, comment, created_at from task_submissions where task_id = $1 order by created_at', [t.id]);
      res.json({ submissions: r.rows });
    },
    /** Мугалим ачык суроолорду баалайт (өз тапшырмасын, админ баарын). Тандоо суроолорунун баасы өзгөрбөйт. */
    async grade(req, res) {
      const s = (await db.query('select ts.id, ts.points, t.questions, t.teacher_id from task_submissions ts join teacher_tasks t on t.id = ts.task_id where ts.id = $1', [req.params.id])).rows[0];
      if (!s || !canEdit(req.user, s.teacher_id)) fail(404, 'not_found');
      if (req.body.points.length !== s.questions.length) fail(400, 'bad_input');
      const points = s.questions.map((q, i) => (q.type === 'open' ? req.body.points[i] : s.points[i]));
      await db.query('update task_submissions set points = $2, comment = $3 where id = $1', [s.id, JSON.stringify(points), req.body.comment]);
      res.json({ points });
    },

    /* ---------- материалдар ---------- */
    async materials(req, res) {
      const r = await db.query(`select m.id, m.teacher_id, m.title, m.description, m.lesson, m.created_at, f.name as file_name, f.size as file_size
        from teacher_materials m left join files f on f.id = m.file_id order by m.created_at desc`);
      res.json({ materials: r.rows });
    },
    async createMaterial(req, res) {
      const { title, description, lesson } = req.body;
      const id = await db.tx(async (q) => {
        const fileId = req.file ? await saveFile(q, { ownerId: req.user.id, kind: 'material', file: req.file, mime: req.file.mimetype || 'application/octet-stream' }) : null;
        return (await q.query('insert into teacher_materials (teacher_id, title, description, lesson, file_id) values ($1, $2, $3, $4, $5) returning id',
          [req.user.id, title, description, lesson, fileId])).rows[0].id;
      });
      res.status(201).json({ id });
    },
    async deleteMaterial(req, res) {
      const m = (await db.query('select id, teacher_id, file_id from teacher_materials where id = $1', [req.params.id])).rows[0] ?? fail(404, 'not_found');
      if (!canEdit(req.user, m.teacher_id)) fail(403, 'forbidden');
      await db.tx(async (q) => {
        await q.query('delete from teacher_materials where id = $1', [m.id]);
        if (m.file_id) await q.query('delete from files where id = $1', [m.file_id]);
      });
      res.status(204).end();
    },
    async materialFile(req, res) {
      const f = (await db.query('select f.name, f.mime, f.size, f.data from teacher_materials m join files f on f.id = m.file_id where m.id = $1', [req.params.id])).rows[0];
      sendFile(res, f, { download: true });
    },
  };
}
