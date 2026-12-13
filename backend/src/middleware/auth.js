/* Авторизация: Authorization: Bearer <JWT>. Ар бир суроодо колдонуучу базадан кайра окулат,
   ошондуктан админ уруксатты алса же пароль алмашса, эски токен дароо күчүн жоготот.
   Cookie (fz_token, httpOnly) API үчүн колдонулбайт — ал корголгон сабак файлдары үчүн гана (middleware/static.js),
   ошондуктан CSRF коркунучу жок: API'ге башка сайт колдонуучунун атынан суроо жөнөтө албайт. */
import { verifyToken } from '../utils/jwt.js';
import { fail } from '../utils/httpError.js';
import { canSignIn, hasAccess, statusError } from '../utils/access.js';
import * as users from '../models/userModel.js';

const bearer = (req) => /^Bearer ([\w.-]{20,4096})$/.exec(req.headers.authorization ?? '')?.[1] ?? null;

export function createAuth({ db, config }) {
  /** Токен туура жана колдонуучу бар болсо — колдонуучу, болбосо null. */
  async function userFromToken(token) {
    const p = token && verifyToken(token, config);
    if (!p || p.scope) return null; // төлөм токени (scope: 'pay') сессия эмес
    const u = await users.findById(db, p.sub).catch(() => null);
    return u && u.token_version === p.tv ? u : null;
  }
  return {
    userFromToken,
    /** req.user коюлат (конок болсо null). Токен жиберилип, бирок жараксыз болсо req.badToken = true.
        Токен туура, бирок аккаунт бөгөттөлгөн же уруксаты алынган болсо — ар кандай API суроосу 401 менен токтойт
        (frontend муну көрүп, колдонуучуну чыгарат жана себебин айтат). */
    async authenticate(req, res, next) {
      const token = bearer(req);
      const user = await userFromToken(token);
      if (user && !canSignIn(user)) fail(401, statusError(user));
      req.user = user;
      req.badToken = !!token && !user;
      next();
    },
    requireUser(req, res, next) {
      if (!req.user) fail(401, req.badToken ? 'session_expired' : 'need_login');
      next();
    },
    /** Корголгон мазмун: уруксат алган окуучу, мугалим же админ. */
    requireAccess(req, res, next) {
      if (!req.user) fail(401, req.badToken ? 'session_expired' : 'need_login');
      if (!hasAccess(req.user)) fail(403, 'need_approval');
      next();
    },
    requireRole: (...roles) => (req, res, next) => {
      if (!req.user) fail(401, req.badToken ? 'session_expired' : 'need_login');
      if (!roles.includes(req.user.role)) fail(403, 'forbidden');
      next();
    },
  };
}
