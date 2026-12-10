/* Бардык каталар бир форматта: { error: 'код' }. Белгисиз ката логго жазылат, колдонуучуга 'server_error' гана. */
import { HttpError } from '../utils/httpError.js';

export function notFound(req, res) {
  res.status(404).json({ error: 'not_found' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let body = { error: 'server_error' };
  if (err instanceof HttpError) {
    status = err.status;
    body = { error: err.code, ...err.extra };
  } else if (err.type === 'entity.parse.failed') {
    status = 400; body = { error: 'bad_input' };
  } else if (err.type === 'entity.too.large' || err.code === 'LIMIT_FILE_SIZE') {
    status = 413; body = { error: 'too_big' };
  } else if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.name === 'MulterError') {
    status = 400; body = { error: 'bad_input' };
  } else if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === '57P01' || /connect|terminat/i.test(err.message ?? '') && !err.status) {
    status = 503; body = { error: 'db_unavailable' };
    console.error('PostgreSQL:', err.message);
  } else {
    console.error(err);
  }
  if (res.headersSent) return res.end();
  res.status(status).json(body);
}
