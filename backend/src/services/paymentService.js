/* Төлөмдүн жөндөөлөрү жана төлөм жазуулары.
   Жөндөөлөр (админ панелинен өзгөрөт, app_settings 'payment'): WhatsApp номери, түшүндүрмө, валюта, тарифтин баасы, QR сүрөтүнүн id'си.
   Тариф бирөө гана: STANDARD (демейки баасы 500 сом) — бардык сабактар, оюндар, лаборатория, симуляторлор, AI мугалимдин Free планы.
   Төлөм тастыкталганда аккаунт ачылат (access_status = 'approved') жана STANDARD тарифи активдүү болот.
   AI мугалимдин Pro планын (users.ai_plan) админ өзүнчө берет — ал төлөмгө байланышкан эмес. */
export const TARIFFS = ['standard'];
export const STATUSES = ['awaiting', 'receipt_sent', 'reviewing', 'confirmed', 'rejected'];
/** Колдонуучу чекти кайра жөнөтө алган абалдар. */
export const OPEN = ['awaiting', 'receipt_sent', 'rejected'];

// Демейки WhatsApp — төлөм QR'ындагы (O!Деньги) номер; админ панелден өзгөрөт
const DEFAULTS = { whatsapp: '996500140478', message: '', currency: 'сом', qr: null, tariffs: { standard: { price: 500 } } };

export async function getPaymentSettings(db) {
  const v = (await db.query("select value from app_settings where key = 'payment'")).rows[0]?.value ?? {};
  return { ...DEFAULTS, ...v, tariffs: { standard: { price: v.tariffs?.standard?.price ?? DEFAULTS.tariffs.standard.price } } };
}

export async function savePaymentSettings(db, patch, adminId) {
  const cur = await getPaymentSettings(db);
  const next = { ...cur, ...patch, tariffs: { standard: { ...cur.tariffs.standard, ...patch.tariffs?.standard } } };
  await db.query(`insert into app_settings (key, value, updated_at, updated_by) values ('payment', $1, now(), $2)
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`, [JSON.stringify(next), adminId]);
  return next;
}

/** Ачык маалымат (катталуу жана төлөм баракчасы үчүн). */
export const publicSettings = (s) => ({
  whatsapp: s.whatsapp, message: s.message, currency: s.currency,
  qr: s.qr ? `payment/qr?v=${s.qr}` : null,
  tariffs: [{ id: 'standard', price: s.tariffs.standard.price }],
});

export const findPayment = async (q, userId) => (await q.query('select * from payments where user_id = $1', [userId])).rows[0] ?? null;

export async function createPayment(q, s, userId) {
  const r = await q.query(`insert into payments (user_id, tariff, amount) values ($1, 'standard', $2)
    on conflict (user_id) do update set updated_at = payments.updated_at returning *`, [userId, s.tariffs.standard.price]);
  return r.rows[0];
}

/** Колдонуучуга көрсөтүлүүчү төлөм (админдин id'си берилбейт). */
export const publicPayment = (p, s) => p && ({
  tariff: p.tariff, amount: p.amount, currency: s.currency, status: p.status, reason: p.reason,
  receipt_sent_at: p.receipt_sent_at, reviewed_at: p.reviewed_at, created_at: p.created_at, updated_at: p.updated_at,
});
