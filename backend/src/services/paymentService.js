/* Төлөмдүн жөндөөлөрү жана төлөм жазуулары.
   Жөндөөлөр (админ панелинен өзгөрөт, app_settings 'payment'): WhatsApp номери, түшүндүрмө, валюта, тарифтердин баасы, QR сүрөтүнүн id'си.
   Тариф: standard — сабактар, оюндар, лаборатория + AI мугалимдин Free тарифи; pro — ошолор + AI Pro.
   Сабактарга кирүү тарифке көз каранды эмес: төлөм тастыкталганда аккаунт ачылат, тариф AI мүмкүнчүлүгүн аныктайт. */
export const TARIFFS = ['standard', 'pro'];
export const AI_PLAN = { standard: 'free', pro: 'pro' };
export const STATUSES = ['awaiting', 'receipt_sent', 'reviewing', 'confirmed', 'rejected'];
/** Колдонуучу өзү тарифти алмаштырып же чекти кайра жөнөтө алган абалдар. */
export const OPEN = ['awaiting', 'receipt_sent', 'rejected'];

// Демейки WhatsApp — төлөм QR'ындагы (O!Деньги) номер; админ панелден өзгөрөт
const DEFAULTS = { whatsapp: '996500140478', message: '', currency: 'сом', qr: null, tariffs: { standard: { price: 0, enabled: true }, pro: { price: 0, enabled: true } } };

export async function getPaymentSettings(db) {
  const v = (await db.query("select value from app_settings where key = 'payment'")).rows[0]?.value ?? {};
  return { ...DEFAULTS, ...v, tariffs: Object.fromEntries(TARIFFS.map((id) => [id, { ...DEFAULTS.tariffs[id], ...v.tariffs?.[id] }])) };
}

export async function savePaymentSettings(db, patch, adminId) {
  const cur = await getPaymentSettings(db);
  const next = { ...cur, ...patch, tariffs: Object.fromEntries(TARIFFS.map((id) => [id, { ...cur.tariffs[id], ...patch.tariffs?.[id] }])) };
  if (!TARIFFS.some((id) => next.tariffs[id].enabled)) next.tariffs.standard.enabled = true; // жок дегенде бир тариф ачык
  await db.query(`insert into app_settings (key, value, updated_at, updated_by) values ('payment', $1, now(), $2)
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`, [JSON.stringify(next), adminId]);
  return next;
}

/** Ачык маалымат (катталуу жана төлөм баракчасы үчүн). */
export const publicSettings = (s) => ({
  whatsapp: s.whatsapp, message: s.message, currency: s.currency,
  qr: s.qr ? `payment/qr?v=${s.qr}` : null,
  tariffs: TARIFFS.filter((id) => s.tariffs[id].enabled).map((id) => ({ id, price: s.tariffs[id].price, ai_plan: AI_PLAN[id] })),
});

/** Тандалган тариф өчүк болсо — биринчи ачык тариф. */
export const pickTariff = (s, wanted) => (wanted && s.tariffs[wanted]?.enabled ? wanted : TARIFFS.find((id) => s.tariffs[id].enabled));

export const findPayment = async (q, userId) => (await q.query('select * from payments where user_id = $1', [userId])).rows[0] ?? null;

export async function createPayment(q, s, userId, wanted) {
  const tariff = pickTariff(s, wanted);
  const r = await q.query(`insert into payments (user_id, tariff, amount) values ($1, $2, $3)
    on conflict (user_id) do update set updated_at = payments.updated_at returning *`, [userId, tariff, s.tariffs[tariff].price]);
  return r.rows[0];
}

/** Колдонуучуга көрсөтүлүүчү төлөм (админдин id'си берилбейт). */
export const publicPayment = (p, s) => p && ({
  tariff: p.tariff, amount: p.amount, currency: s.currency, status: p.status, reason: p.reason,
  receipt_sent_at: p.receipt_sent_at, reviewed_at: p.reviewed_at, created_at: p.created_at, updated_at: p.updated_at,
});
