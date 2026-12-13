/* AI'дын жөндөөлөрү (админ панелинен өзгөрөт) жана тарифтер.
   Free: freeLimit суроо күнүнө, freeModes режимдери гана. Pro (users.ai_plan = 'pro', мугалим, админ): proLimit, бардык режимдер. */
import { MODES } from './aiPrompts.js';

export const defaults = (config) => ({ enabled: true, freeModes: ['chat', 'solver'], freeLimit: config.aiDailyLimit, proLimit: config.aiProDailyLimit });

export async function getAiSettings(db, config) {
  const r = await db.query("select value from app_settings where key = 'ai'");
  const v = { ...defaults(config), ...(r.rows[0]?.value ?? {}) };
  v.freeModes = v.freeModes.filter((m) => MODES.includes(m));
  return v;
}

export async function saveAiSettings(db, config, patch, adminId) {
  const next = { ...(await getAiSettings(db, config)), ...patch };
  await db.query(`insert into app_settings (key, value, updated_at, updated_by) values ('ai', $1, now(), $2)
    on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`, [JSON.stringify(next), adminId]);
  return next;
}

/** Колдонуучунун AI тарифи: мугалим жана админ дайыма Pro. */
export const planOf = (user) => (!user ? 'free' : user.role === 'teacher' || user.role === 'admin' || user.ai_plan === 'pro' ? 'pro' : 'free');

/** Колдонуучуга ачык режимдер жана күндүк чек. */
export function rightsOf(user, s) {
  const plan = planOf(user);
  const modes = Object.fromEntries(MODES.map((m) => [m, plan === 'pro' || s.freeModes.includes(m)]));
  return { plan, modes, limit: plan === 'pro' ? s.proLimit : s.freeLimit };
}
