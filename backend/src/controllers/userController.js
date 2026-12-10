/* Окуучунун профили: маалыматы, сүрөтү, жыйынтыктары. Рейтинг. Профилдин сүрөтүн көрсөтүү. */
import * as users from '../models/userModel.js';
import * as progress from '../services/progressService.js';
import { IMAGE_TYPES, saveFile, sendFile, sniffImage } from '../services/fileService.js';
import { fail } from '../utils/httpError.js';

export function userController({ db }) {
  return {
    async profile(req, res) {
      res.json({ user: users.publicUser(req.user), results: await progress.resultsOf(db, req.user.id) });
    },
    async update(req, res) {
      res.json({ user: users.publicUser(await users.updateProfile(db, req.user.id, req.body)) });
    },
    async avatar(req, res) {
      const f = req.file ?? fail(400, 'bad_image');
      const mime = sniffImage(f.buffer);
      if (!mime || !IMAGE_TYPES.includes(mime)) fail(400, 'bad_image');
      const old = req.user.avatar_file;
      const id = await db.tx(async (q) => {
        const fileId = await saveFile(q, { ownerId: req.user.id, kind: 'avatar', file: f, mime });
        await users.setAvatar(q, req.user.id, fileId);
        if (old) await q.query("delete from files where id = $1 and kind = 'avatar'", [old]);
        return fileId;
      });
      res.json({ avatar_url: `files/${id}` });
    },
    /** Профилдин сүрөтү гана ачык (id'си кокус uuid). Материалдар бул жол менен берилбейт. */
    async file(req, res) {
      const f = (await db.query("select name, mime, size, data from files where id = $1 and kind = 'avatar'", [req.params.id])).rows[0];
      sendFile(res, f, { cache: 'public, max-age=31536000, immutable' });
    },
    /** Бир окуучунун жыйынтыгы: өзү, мугалим (окуучулардыкын гана) же админ (баарын). */
    async results(req, res) {
      const target = await users.findById(db, req.params.id) ?? fail(404, 'not_found');
      const me = req.user;
      const ok = target.id === me.id || me.role === 'admin' || (me.role === 'teacher' && target.role === 'student');
      if (!ok) fail(404, 'not_found'); // башка бирөөнүн бар-жогун айтпайбыз
      res.json({ user: users.publicUser(target), results: await progress.resultsOf(db, target.id) });
    },
    /** Рейтинг: уруксат алган окуучулардын аты жана фамилиясынын биринчи тамгасы гана (email, id берилбейт). */
    async leaderboard(req, res) {
      const r = await db.query(`with r as (
          select u.id, trim(u.first_name || ' ' || left(u.last_name, 1) || case when u.last_name <> '' then '.' else '' end) as name, coalesce(s.xp, 0) as xp
          from users u left join progress_state s on s.user_id = u.id where u.role = 'student' and u.access_status = 'approved'
        ) select id, name, xp, rank() over (order by xp desc)::int as place from r order by place, name`);
      const me = r.rows.find((x) => x.id === req.user.id);
      res.json({ rows: r.rows.slice(0, 20).map((x) => ({ name: x.name, xp: x.xp, place: x.place, me: x.id === req.user.id })), me: me?.place ?? null, total: r.rows.length });
    },
  };
}
