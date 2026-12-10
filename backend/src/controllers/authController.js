/* Каттоо, кирүү, чыгуу, өзүм жөнүндө, паролду алмаштыруу. */
import * as users from '../models/userModel.js';
import { checkPassword, DUMMY_HASH, hashPassword } from '../utils/password.js';
import { signToken, tokenMaxAge } from '../utils/jwt.js';
import { fail } from '../utils/httpError.js';

export const COOKIE = 'fz_token';

export function authController({ db, config }) {
  /** Токен JSON'до (API үчүн Authorization: Bearer) жана httpOnly cookie'де (корголгон сабак файлдары үчүн гана). */
  function session(res, user, remember = true) {
    const token = signToken(user, { ...config, jwtTtl: remember ? config.jwtTtl : '12h' });
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: config.production, path: '/', ...(remember ? { maxAge: tokenMaxAge(token) * 1000 } : {}) });
    return { token, user: users.publicUser(user) };
  }
  return {
    async register(req, res) {
      const { first_name, last_name, email, password } = req.body;
      if (await users.findByEmail(db, email)) fail(409, 'email_taken');
      const user = await users.create(db, { email, first_name, last_name, passwordHash: await hashPassword(password, config.bcryptRounds) })
        .catch((e) => (e.code === '23505' ? fail(409, 'email_taken') : Promise.reject(e)));
      res.status(201).json(session(res, user));
    },
    async login(req, res) {
      const { email, password, remember = true } = req.body;
      const user = await users.findByEmail(db, email);
      const ok = await checkPassword(password, user?.password_hash ?? DUMMY_HASH);
      if (!user || !ok) fail(401, 'bad_login');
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
