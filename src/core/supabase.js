/* Supabase кардары. Дареги жана ачык (anon) ачкычы серверден келет (/api/config, .env файлындагы SUPABASE_URL жана
   SUPABASE_ANON_KEY). service_role ачкычы браузерге эч качан берилбейт: укуктарды маалымат базасындагы RLS текшерет.
   Китепкана керек болгондо гана жүктөлөт, ошондуктан аккаунтсуз окуган окуучунун баракчасы жеңил бойдон калат. */

/** «Мени эстеп кал» белгиленбесе, сессия ушул өтмөк жабылганча гана сакталат (sessionStorage). */
const REMEMBER = 'fizoyun-remember';
export function setRemember(on) { try { localStorage.setItem(REMEMBER, on ? '1' : '0'); } catch (e) { /* ignore */ } }
const remember = () => { try { return localStorage.getItem(REMEMBER) !== '0'; } catch (e) { return true; } };

// PKCE коду каттагы шилтеме жаңы өтмөктө ачылганда да керек, ошондуктан ал дайыма localStorage'де турат
const storage = {
  getItem: (k) => { try { return sessionStorage.getItem(k) ?? localStorage.getItem(k); } catch (e) { return null; } },
  setItem: (k, v) => {
    try {
      const keep = remember() || k.includes('code-verifier');
      (keep ? localStorage : sessionStorage).setItem(k, v);
      (keep ? sessionStorage : localStorage).removeItem(k);
    } catch (e) { /* ignore */ }
  },
  removeItem: (k) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

let client;
/** Supabase кардары же null (сервер жок же Supabase жөндөлгөн эмес). */
export function getClient() {
  client ??= (async () => {
    let cfg = {};
    try {
      const r = await fetch('/api/config');
      if ((r.headers.get('content-type') ?? '').includes('json')) cfg = await r.json();
    } catch (e) { /* сервер жок (мис. npm run dev гана) */ }
    // Сервер бербесе — build учурундагы VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (ачык ачкычтар гана)
    const env = import.meta.env ?? {};
    cfg.supabaseUrl ||= env.VITE_SUPABASE_URL;
    cfg.anonKey ||= env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!cfg.supabaseUrl || !cfg.anonKey) return null;
    const { createClient } = await import('@supabase/supabase-js');
    return createClient(cfg.supabaseUrl, cfg.anonKey, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage, storageKey: 'fizoyun-auth' },
    });
  })();
  return client;
}
