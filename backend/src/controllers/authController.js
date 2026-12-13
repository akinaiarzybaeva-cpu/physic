/* Каттоо, кирүү, чыгуу, өзүм жөнүндө, паролду алмаштыруу. */
import * as users from '../models/userModel.js';
import { checkPassword, DUMMY_HASH, hashPassword } from '../utils/password.js';
import { signPayToken, signToken, tokenMaxAge } from '../utils/jwt.js';
import { createPayment, getPaymentSettings, publicPayment } from '../services/paymentService.js';
import { fail } from '../utils/httpError.js';
import { canSignIn, statusError } from '../utils/access.js';

export const COOKIE = 'fz_token';

export function authController({ db, config, notify }) {
  /** Токен JSON'до (API үчүн Authorization: Bearer) жана httpOnly cookie'де (корголгон сабак файлдары үчүн гана). */
  function session(res, user, remember = true) {
    const token = signToken(user, { ...config, jwtTtl: remember ? config.jwtTtl : '12h' });
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: config.production, path: '/', ...(remember ? { maxAge: tokenMaxAge(token) * 1000 } : {}) });
    return { token, user: users.publicUser(user) };
  }
  return {
    /** Ачык каттоо: дайыма role = 'user', status = 'pending' (базанын демейки маанилери; башка талаалар схемада жок, zod аларды алып салат).
        Токен берилбейт — админ кабыл алмайынча колдонуучу кире албайт. */
    async register(req, res) {
      const { first_name, last_name, email, phone, password, tariff } = req.body;
      if (await users.findByEmail(db, email)) fail(409, 'email_taken');
      const passwordHash = await hashPassword(password, config.bcryptRounds);
      const s = await getPaymentSettings(db);
      const { user, payment } = await db.tx(async (q) => {
        const u = await users.create(q, { email, phone, first_name, last_name, passwordHash })
          .catch((e) => (e.code === '23505' ? fail(409, 'email_taken') : Promise.reject(e)));
        return { user: u, payment: await createPayment(q, s, u.id, tariff) };
      });
      notify?.newRequest(user); // күтүлбөйт: Telegram иштебесе да каттоо бүтөт
      // Кадимки сессия жок; төлөм баракчасы үчүн гана токен (scope: 'pay')
      res.status(201).json({ status: user.access_status, user: users.publicUser(user), payment: publicPayment(payment, s), payment_token: signPayToken(user, config) });
    },
    async login(req, res) {
      const { email, password, remember = true } = req.body;
      const user = await users.findByEmail(db, email);
      const ok = await checkPassword(password, user?.password_hash ?? DUMMY_HASH);
      if (!user || !ok) fail(401, 'bad_login');
      // Пароль туура, бирок өтүнүч кабыл алына элек / четке кагылган / бөгөттөлгөн — токен берилбейт
      // Уруксат күткөн окуучу төлөм баракчасына гана өтө алат (төлөм токени менен)
      if (!canSignIn(user)) fail(403, statusError(user), user.access_status === 'pending' && user.role === 'user' ? { payment_token: signPayToken(user, config) } : undefined);
      await users.touchLogin(db, user.id);
      res.json(session(res, user, remember));
    },
    /** Админдин өзүнчө кирүүсү (#admin/login): пароль туура болсо да, админ эмес адамга токен берилбейт. */
    async adminLogin(req, res) {
      const { email, password, remember = true } = req.body;
      const user = await users.findByEmail(db, email);
      const ok = await checkPassword(password, user?.password_hash ?? DUMMY_HASH);
      if (!user || !ok) fail(401, 'bad_login');
      if (user.role !== 'admin') fail(403, 'not_admin');
      if (!canSignIn(user)) fail(403, statusError(user));
      await users.touchLogin(db, user.id);
      res.json(session(res, user, remember));
    },
    logout(req, res) {
      res.clearCookie(COOKIE, { path: '/' });
      res.status(204).end();
    },
    me(req, res) {
      res.json({ user: users.publicUser(req.user) });
    },
    async changePassword(req, res) {
      if (!(await checkPassword(req.body.current_password, req.user.password_hash))) fail(400, 'bad_current_password');
      if (req.body.current_password === req.body.password) fail(400, 'same_password');
      const user = await users.setPassword(db, req.user.id, await hashPassword(req.body.password, config.bcryptRounds));
      res.json(session(res, user)); // эски токендер жараксыз болду, бул түзмөккө жаңысы
    },
  };
}
