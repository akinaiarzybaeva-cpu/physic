/* Production'до backend frontend'дин build'ин (frontend/dist) өзү берет — бир домен, CORS керек эмес.
   Корголгон окуу мазмуну (dist/assets/p/: 1-сабактан башка сабактар, оюндар, лабораториялар) уруксаты барларга гана:
   браузер import() менен жүктөйт, ага Authorization кошууга болбойт, ошондуктан бул жерде httpOnly cookie (fz_token) текшерилет. */
import express from 'express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { hasAccess } from '../utils/access.js';
import { COOKIE } from '../controllers/authController.js';

export function frontendStatic({ dist, auth }) {
  const root = resolve(dist);
  if (!existsSync(join(root, 'index.html'))) return null;
  const r = express.Router();
  r.use('/assets/p', async (req, res, next) => {
    const user = await auth.userFromToken(req.cookies?.[COOKIE]);
    if (!hasAccess(user)) return res.status(user ? 403 : 401).json({ error: user ? 'need_approval' : 'need_login' });
    res.set('Cache-Control', 'private, no-store'); // жалпы кэштерде сакталбайт
    next();
  });
  r.use(express.static(root, {
    index: 'index.html',
    setHeaders(res, path) {
      if (res.get('Cache-Control')) return;
      res.set('Cache-Control', /[\/]assets[\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  }));
  return r;
}
