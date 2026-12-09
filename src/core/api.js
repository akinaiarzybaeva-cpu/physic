/* Каталар жана серверге суроо. Supabase, сервер же браузердин катасы окуучуга түшүнүктүү текст менен AppError болуп чыгат. */
import { t } from './i18n.js';

const ERRORS = {
  offline: t('Сервер туташкан эмес. Сабак 1, ошондой эле буга чейин ачылган беттер серверсиз да иштейт. Аккаунт жана AI үчүн сайтты «npm start» менен иштетүү керек.'),
  not_configured: t('Аккаунттар азырынча туташтырылган эмес: администратор серверде SUPABASE_URL жана SUPABASE_ANON_KEY жөндөөлөрүн коюшу керек.'),
  auth_unavailable: t('Аккаунттардын кызматы жооп бербей жатат. Бир аздан кийин кайра аракет кыл.'),
  not_saved: t('Прогресс серверге сакталган жок, ошондуктан аккаунттан чыгарган жокпуз. Интернетти текшерип, кайра аракет кыл.'),
  // каттоо жана кирүү
  required: t('Бардык талааларды толтур.'),
  bad_email: t('Email туура эмес жазылган. Мисалы: aida@mail.kg'),
  short_password: t('Пароль кеминде 8 белгиден турсун.'),
  password_mismatch: t('Паролдор дал келбейт.'),
  need_terms: t('Катталуу үчүн эрежелерге макул болушуң керек.'),
  email_taken: t('Бул email менен аккаунт бар. Кир же паролду калыбына келтир.'),
  bad_login: t('Email же пароль туура эмес.'),
  email_not_confirmed: t('Email ырастала элек. Почтаңдагы каттагы шилтемени бас.'),
  weak_password: t('Пароль өтө жөнөкөй. Тамгаларды жана сандарды аралаштырып, узунураак жаз.'),
  same_password: t('Жаңы пароль эскисинен башка болсун.'),
  too_many: t('Аракеттер өтө көп болду. Бир нече мүнөттөн кийин кайра көр.'),
  link_failed: t('Шилтеменин мөөнөтү бүткөн же ал башка браузерде ачылды. Жаңы кат сура жана шилтемени ушул браузерде ач.'),
  need_login: t('Адегенде аккаунтуңа кир.'),
  need_approval: t('Бул бөлүм администратор уруксат бергенден кийин ачылат.'),
  forbidden: t('Бул аракетке укугуң жок.'),
  not_found: t('Табылган жок.'),
  bad_input: t('Маалымат туура эмес. Талааларды текшер.'),
  bad_image: t('Сүрөт PNG, JPG, WEBP же GIF болсун.'),
  too_big: t('Файл өтө чоң.'),
  bad_test: t('Тестти текшер: аталышы, бардык суроолор жана кеминде эки вариант толтурулсун.'),
  already_sent: t('Бул тестти мурун тапшыргансың.'),
  // AI
  ai_off: t('AI жардамчы азырынча туташтырылган эмес.'),
  ai_key: t('AI ачкычы туура эмес же уруксаты жок. Мугалимге айт.'),
  ai_busy: t('AI азыр бош эмес. Бир аздан кийин кайра сура.'),
  ai_limit: t('Бүгүнкү суроолордун чеги бүттү. Эртең кайра кел!'),
  ai_failed: t('AI жооп бере алган жок. Кайра аракет кыл.'),
};
export const errorText = (code) => ERRORS[code] ?? t('Бир нерсе туура эмес болду. Кайра аракет кыл.');

/** Supabase Auth, PostgREST жана Storage каталарынын коддору → биздин коддор. */
const SUPABASE = {
  invalid_credentials: 'bad_login', email_not_confirmed: 'email_not_confirmed', user_already_exists: 'email_taken', email_exists: 'email_taken',
  weak_password: 'weak_password', same_password: 'same_password', email_address_invalid: 'bad_email', validation_failed: 'bad_input',
  over_email_send_rate_limit: 'too_many', over_request_rate_limit: 'too_many', over_sms_send_rate_limit: 'too_many',
  otp_expired: 'link_failed', flow_state_expired: 'link_failed', flow_state_not_found: 'link_failed', bad_code_verifier: 'link_failed',
  session_not_found: 'need_login', no_authorization: 'need_login', '42501': 'forbidden', P0002: 'not_found', '22023': 'bad_input', '23505': 'already_sent',
};

export class AppError extends Error {
  constructor(code) { super(errorText(code)); this.code = code; }
  /** Supabase'тин катасынан. Коду белгисиз болсо, тексти боюнча (функциялар 'forbidden' сыяктуу кодду кабарга жазат). */
  static from(e) {
    if (e instanceof AppError) return e;
    if (e?.name === 'AuthRetryableFetchError' || /fetch|network/i.test(e?.message ?? '')) return new AppError('auth_unavailable'); // Supabase жеткиликсиз
    const byMsg = /^(forbidden|not_found|bad_input|already_sent|need_login|self)$/.exec(e?.message ?? '')?.[1];
    if (e?.status === 429) return new AppError('too_many');
    return new AppError(byMsg === 'self' ? 'forbidden' : byMsg ?? SUPABASE[e?.code] ?? (e?.status === 413 ? 'too_big' : 'unknown'));
  }
}
export { AppError as ApiError };

/** Биздин серверге суроо (AI). Токен болсо, Authorization менен кошо жөнөтүлөт. */
export async function request(method, path, body, opts = {}) {
  const { token, ...rest } = opts;
  let res;
  try {
    res = await fetch('/api/' + path, {
      method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined, ...rest,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new AppError('offline');
  }
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('json')) throw new AppError('offline'); // статикалык хостинг же прокси катасы
  if (!res.ok) throw new AppError((await res.json()).error);
  return res;
}
export const api = async (method, path, body, opts) => (await request(method, path, body, opts)).json();
