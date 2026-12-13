/* JWT: { sub: колдонуучунун id'си, tv: token_version }. Ролу жана статусу токенге жазылбайт —
   ар бир суроодо базадан окулат, ошондуктан админ уруксатты алса, ал дароо күчүнө кирет. */
import jwt from 'jsonwebtoken';

export function signToken(user, { jwtSecret, jwtTtl }) {
  return jwt.sign({ sub: user.id, tv: user.token_version }, jwtSecret, { algorithm: 'HS256', expiresIn: jwtTtl });
}
/** Төлөм токени: уруксат күткөн колдонуучуга төлөм баракчасы үчүн гана (scope: 'pay'). Кадимки API аны колдонуучу катары тааныбайт. */
export function signPayToken(user, { jwtSecret }) {
  return jwt.sign({ sub: user.id, tv: user.token_version, scope: 'pay' }, jwtSecret, { algorithm: 'HS256', expiresIn: '14d' });
}
/** Туура болсо payload, болбосо null. */
export function verifyToken(token, { jwtSecret }) {
  try {
    const p = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    return typeof p.sub === 'string' && Number.isInteger(p.tv) ? p : null;
  } catch {
    return null;
  }
}
/** Токендин мөөнөтү секунд менен (cookie үчүн). */
export const tokenMaxAge = (token) => Math.max(60, (jwt.decode(token)?.exp ?? 0) - Math.floor(Date.now() / 1000));
