/* Серверге суроо (server/app.js). Ката болсо, окуучуга түшүнүктүү текст менен ApiError ыргытылат. */
import { t } from './i18n.js';

const ERRORS = {
  offline: t('Сервер туташкан эмес. Сабактар, оюндар жана лабораториялар серверсиз да иштейт, ал эми кабинет жана AI үчүн сайтты «npm start» менен иштетүү керек.'),
  not_saved: t('Прогресс серверге сакталган жок, ошондуктан аккаунттан чыгарган жокпуз. Интернетти текшерип, кайра аракет кыл.'),
  bad_login: t('Логин же пароль туура эмес.'),
  bad_name: t('Атыңды жаз (60 тамгага чейин).'),
  bad_login_format: t('Логин: 3–30 белги, латын тамгалары, сандар, чекит, сызыкча.'),
  bad_password: t('Пароль кеминде 8 белгиден турсун.'),
  bad_class_code: t('Мындай класс коду жок. Кодду мугалимден тактап ал.'),
  bad_teacher_code: t('Мугалимдин коду туура эмес.'),
  teacher_closed: t('Мугалимдердин катталуусу жабык: администратор серверде TEACHER_CODE жөндөөсүн коюшу керек.'),
  login_taken: t('Бул логин бош эмес, башкасын танда.'),
  too_many: t('Аракеттер өтө көп болду. 10 мүнөттөн кийин кайра көр.'),
  need_login: t('Адегенде аккаунтуңа кир.'),
  class_not_empty: t('Класста окуучулар бар, ошондуктан өчүрүүгө болбойт.'),
  test_used: t('Бул тест класска берилген. Адегенде тапшырманы өчүр.'),
  bad_test: t('Тестти текшер: аталышы, бардык суроолор жана кеминде эки вариант толтурулсун.'),
  already_sent: t('Бул тестти мурун тапшыргансың.'),
  ai_off: t('AI жардамчы азырынча туташтырылган эмес.'),
  ai_key: t('AI ачкычы туура эмес же уруксаты жок. Мугалимге айт.'),
  ai_busy: t('AI азыр бош эмес. Бир аздан кийин кайра сура.'),
  ai_limit: t('Бүгүнкү суроолордун чеги бүттү. Эртең кайра кел!'),
  ai_failed: t('AI жооп бере алган жок. Кайра аракет кыл.'),
};
export const errorText = (code) => ERRORS[code] ?? t('Бир нерсе туура эмес болду. Кайра аракет кыл.');

export class ApiError extends Error {
  constructor(code) { super(errorText(code)); this.code = code; }
}

export async function request(method, path, body, opts = {}) {
  let res;
  try {
    res = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, ...opts });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('offline');
  }
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('json')) throw new ApiError('offline'); // статикалык хостинг же прокси катасы
  if (!res.ok) throw new ApiError((await res.json()).error);
  return res;
}
export const api = async (method, path, body) => (await request(method, path, body)).json();
