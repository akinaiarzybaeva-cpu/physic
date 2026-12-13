/* Жөндөөлөр .env файлынан (же хостингдин Environment Variables бөлүмүнөн). Купуя маанилер кодго жазылбайт. */

const list = (v) => (v ?? '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

export function loadConfig(env = process.env) {
  // Render RENDER=true коёт: NODE_ENV коюлбаса да, хостингде production эрежелери иштейт
  const production = env.NODE_ENV === 'production' || env.RENDER === 'true';
  const jwtSecret = env.JWT_SECRET ?? '';
  // Production'до алсыз же мисалдагы ачкыч менен сервер иштебейт: ким болбосун токен жасап албасын
  if (production && (jwtSecret.length < 32 || jwtSecret === 'change_this_secret')) {
    throw new Error('JWT_SECRET .env ичинде кеминде 32 белгиден турган кокус сап болушу керек (мисалы: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))")');
  }
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL жок. backend/.env.example файлын .env деп көчүрүп, PostgreSQL дарегин жаз.');
  return {
    production,
    port: Number(env.PORT) || 5000,
    databaseUrl: env.DATABASE_URL,
    databaseSsl: env.DATABASE_SSL,
    jwtSecret: jwtSecret || 'dev-only-secret-not-for-production',
    jwtTtl: env.JWT_EXPIRES_IN || '7d',
    clientUrls: list(env.CLIENT_URL || 'http://localhost:5173'),
    frontendDist: env.FRONTEND_DIST ?? '',
    trustProxy: env.TRUST_PROXY ? Number(env.TRUST_PROXY) || env.TRUST_PROXY : production ? 1 : false,
    runMigrations: env.RUN_MIGRATIONS !== 'false',
    bcryptRounds: Math.min(14, Math.max(10, Number(env.BCRYPT_ROUNDS) || 12)),
    aiKey: env.ANTHROPIC_API_KEY ?? '',
    aiModel: env.AI_MODEL || 'claude-opus-5-5',
    aiDailyLimit: Math.max(1, Number(env.AI_DAILY_LIMIT) || 30),
    aiProDailyLimit: Math.max(1, Number(env.AI_PRO_DAILY_LIMIT) || 150),
    geminiKey: env.GEMINI_API_KEY ?? '',
    geminiModel: env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    telegramToken: env.TELEGRAM_BOT_TOKEN ?? '',
    adminEmail: env.ADMIN_EMAIL ?? '',
    adminPassword: env.ADMIN_PASSWORD ?? '',
    telegramAdminChat: env.TELEGRAM_ADMIN_CHAT_ID ?? '',
  };
}
