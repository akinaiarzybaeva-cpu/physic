/* Келген маалыматты zod схемасы менен текшерет. Ката болсо: 400 { error: 'код', fields: { талаа: 'код' } }.
   Схемадагы ката билдирүүсү кыска код болсо (мис. 'short_password'), ал жалпы ката коду болуп кайтат. */
import { fail } from '../utils/httpError.js';

export const validate = (schema, where = 'body') => (req, res, next) => {
  const r = schema.safeParse(req[where] ?? {});
  if (!r.success) {
    const fields = {};
    for (const i of r.error.issues) fields[i.path.join('.') || '_'] ??= i.message;
    const code = r.error.issues.map((i) => i.message).find((m) => /^[a-z_]{3,30}$/.test(m)) ?? 'bad_input';
    fail(400, code, { fields });
  }
  if (where === 'query') Object.defineProperty(req, 'query', { value: r.data }); // Express 5'те req.query getter
  else req[where] = r.data;
  next();
};
