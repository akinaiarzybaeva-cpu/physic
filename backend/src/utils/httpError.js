/* Кодду кайтаруучу ката: { error: 'need_login' }. Окуучуга көрсөтүлүүчү текст frontend'де (src/core/api.js). */
export class HttpError extends Error {
  constructor(status, code, extra) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
export const fail = (status, code, extra) => { throw new HttpError(status, code, extra); };
