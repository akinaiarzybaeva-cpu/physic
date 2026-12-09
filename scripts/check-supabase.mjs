/* Чыныгы Supabase долбоорунда уруксаттарды текшерүү: npm run check:supabase
   Керектүү жөндөөлөр (.env же терминалда):
     SUPABASE_URL, SUPABASE_ANON_KEY  — сайттагыдай эле;
     SUPABASE_SERVICE_ROLE_KEY        — СЫНАК КОЛДОНУУЧУЛАРЫН түзүү жана өчүрүү үчүн гана. Бул ачкыч
                                        сайтка эч качан берилбейт; аны Render'ге коюунун кереги жок.
     SITE_URL (милдеттүү эмес)        — иштеп жаткан сайт, мис. https://fizoyun.onrender.com:
                                        жабык файлдарды сервер чындап бербей турганын текшерет.
   Скрипт fz-check-<убакыт>@example.com деген убактылуу аккаунттарды түзөт (кат жөнөтүлбөйт) жана
   аягында аларды өчүрөт. Негизги колдонуучуларга тийбейт. */
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey = process.env.SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: serviceKey, SITE_URL } = process.env;
if (!url || !anonKey || !serviceKey) {
  console.error('SUPABASE_URL, SUPABASE_ANON_KEY жана SUPABASE_SERVICE_ROLE_KEY керек (.env.example карагыла).');
  process.exit(2);
}
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, serviceKey, opts);
const stamp = Date.now();
const made = [];
let passed = 0;
let failed = 0;

function check(name, ok, detail = '') {
  if (ok) passed++; else failed++;
  console.log(`${ok ? '✔' : '✖'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
}
/** Сынак колдонуучусу: метаберилмеде өзүн админ деп көрсөтүүгө аракет кылат — бул эске алынбашы керек. */
async function person(name) {
  const email = `fz-check-${stamp}-${name}@example.com`;
  const password = `Fz-${stamp}-${name}!`;
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { first_name: name, last_name: 'Check', role: 'admin', access_status: 'approved' },
  });
  if (error) throw new Error(`createUser: ${error.message}`);
  made.push(data.user.id);
  const sb = createClient(url, anonKey, opts);
  const { data: s, error: e2 } = await sb.auth.signInWithPassword({ email, password });
  if (e2) throw new Error(`signIn: ${e2.message}`);
  return { id: data.user.id, email, sb, token: s.session.access_token };
}
const access = async (p) => (await p.sb.rpc('my_access')).data;
const denied = (r) => !!r.error || (Array.isArray(r.data) && r.data.length === 0);

async function run() {
  const boss = await person('admin');
  // Биринчи админди SQL менен дайындагандай эле: service_role аркылуу (supabase/admin.sql).
  const up = await admin.from('profiles').update({ role: 'admin', access_status: 'approved', approved_at: new Date().toISOString() }).eq('id', boss.id);
  if (up.error) throw new Error(`admin: ${up.error.message}`);

  const ali = await person('ali');
  const aida = await person('aida');
  const tom = await person('teacher');

  // 1–2. Каттоо → student / pending, метаберилмедеги role эске алынбайт
  const a0 = await access(ali);
  check('1. Жаңы колдонуучу: role=student, status=pending (метаберилмедеги admin эске алынган жок)', a0?.role === 'student' && a0?.status === 'pending' && a0?.access === false, JSON.stringify(a0));

  // 3. Өзүнө уруксат же роль бере албайт
  const r1 = await ali.sb.from('profiles').update({ access_status: 'approved' }).eq('id', ali.id).select();
  const r2 = await ali.sb.from('profiles').update({ role: 'admin' }).eq('id', ali.id).select();
  check('2. Окуучу өз статусун жана ролун өзгөртө албайт', denied(r1) && denied(r2) && (await access(ali)).status === 'pending');
  const r3 = await ali.sb.rpc('admin_set_status', { target: ali.id, status: 'approved' });
  const r4 = await ali.sb.rpc('admin_set_role', { target: ali.id, new_role: 'teacher' });
  check('3. Окуучу админдин функцияларын чакыра албайт', !!r3.error && !!r4.error);

  // 4. Аты-жөнүн өзү оңдой алат
  const r5 = await ali.sb.from('profiles').update({ first_name: 'Алибек' }).eq('id', ali.id).select('first_name');
  check('4. Окуучу өз атын өзгөртө алат', !r5.error && r5.data?.[0]?.first_name === 'Алибек', r5.error?.message);

  // 5. Башкалардын профили көрүнбөйт
  const r6 = await ali.sb.from('profiles').select('id');
  check('5. Окуучу өз профилин гана көрөт', !r6.error && r6.data.length === 1 && r6.data[0].id === ali.id, JSON.stringify(r6.data));

  // 6. Анонимге эч нерсе жок
  const anon = createClient(url, anonKey, opts);
  const r7 = await anon.from('profiles').select('id');
  const r8 = await anon.rpc('leaderboard');
  check('6. Аноним профилдерди жана рейтингди окуй албайт', denied(r7) && !!r8.error);

  // 7. Админ уруксат берет
  const st0 = (await boss.sb.rpc('admin_stats')).data;
  const r9 = await boss.sb.rpc('admin_set_status', { target: ali.id, status: 'approved' });
  const a1 = await access(ali);
  check('7. Админ уруксат бергенде окуучуга корголгон мазмун ачылат', !r9.error && a1.access === true && a1.status === 'approved', r9.error?.message);
  check('8. Админдин статистикасы иштейт', st0 && typeof st0.total === 'number' && typeof st0.pending === 'number', JSON.stringify(st0));

  // 9. Четке кагуу жана токтотуу
  await boss.sb.rpc('admin_set_status', { target: aida.id, status: 'rejected' });
  const a2 = await access(aida);
  await boss.sb.rpc('admin_set_status', { target: ali.id, status: 'suspended' });
  const a3 = await access(ali);
  await boss.sb.rpc('admin_set_status', { target: ali.id, status: 'approved' });
  const a4 = await access(ali);
  check('9. Четке кагылган жана токтотулган аккаунтта уруксат жок, калыбына келтиргенде кайтат', !a2.access && !a3.access && a4.access);

  // 10. Журнал
  const log = await boss.sb.from('admin_logs').select('action, target_user_id').eq('target_user_id', ali.id);
  check('10. Админдин аракеттери журналга жазылат', !log.error && log.data.length >= 3, log.error?.message);
  const log2 = await ali.sb.from('admin_logs').select('id');
  check('11. Окуучу журналды көрбөйт', denied(log2));

  // 12. Прогресс жана изоляция
  const r10 = await ali.sb.rpc('sync_progress', { p: { xp: 140, lessons: { 2: true }, tests: { 2: { ok: 4, total: 5 } } } });
  const own = await ali.sb.from('user_progress').select('topic_id, completed');
  const other = await aida.sb.from('user_progress').select('user_id').eq('user_id', ali.id);
  check('12. Прогресс сакталат жана башка окуучуга көрүнбөйт', !r10.error && !own.error && own.data.length > 0 && denied(other), r10.error?.message ?? own.error?.message);

  // 13. Мугалим дайындоо
  await boss.sb.rpc('admin_set_status', { target: tom.id, status: 'approved' });
  const r11 = await boss.sb.rpc('admin_set_role', { target: tom.id, new_role: 'teacher' });
  const seen = await tom.sb.from('user_progress').select('user_id').eq('user_id', ali.id);
  const r12 = await boss.sb.rpc('admin_set_role', { target: tom.id, new_role: 'admin' });
  check('13. Админ мугалим дайындайт; мугалим окуучунун прогрессин көрөт', !r11.error && !seen.error && seen.data.length > 0, r11.error?.message ?? seen.error?.message);
  check('14. RPC аркылуу эч кимди админ кылууга болбойт', !!r12.error);
  const r13 = await tom.sb.rpc('admin_set_status', { target: aida.id, status: 'approved' });
  check('15. Мугалим уруксат бере албайт', !!r13.error);

  // 16. Рейтинг: аты + фамилиянын тамгасы гана
  const lb = await ali.sb.rpc('leaderboard');
  const row = lb.data?.rows?.[0] ?? {};
  check('16. Рейтингде email жана id жок', !lb.error && !('email' in row) && !('id' in row) && Object.keys(row).every((k) => ['name', 'xp', 'place', 'me'].includes(k)), lb.error?.message ?? JSON.stringify(row));

  // 17. Мугалимди кайра окуучу кылуу
  const r14 = await boss.sb.rpc('admin_set_role', { target: tom.id, new_role: 'student' });
  const seen2 = await tom.sb.from('user_progress').select('user_id').eq('user_id', ali.id);
  check('17. Окуучу болгон мугалим башкалардын прогрессин көрбөйт', !r14.error && denied(seen2));

  // 18. Сайттын сервери жабык файлдарды бербейт
  if (SITE_URL) {
    const base = SITE_URL.replace(/\/+$/, '');
    const html = await (await fetch(base + '/')).text();
    const entry = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1];
    const code = entry ? await (await fetch(base + entry)).text() : '';
    const file = /assets\/p\/[\w.-]+\.js/.exec(code)?.[0] ?? /\.\/p\/([\w.-]+\.js)/.exec(code)?.[1]?.replace(/^/, 'assets/p/');
    if (!file) check('18. Жабык файл табылды', false, 'сайттан assets/p/ файлы табылган жок');
    else {
      const get = (token) => fetch(`${base}/${file}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }).then((r) => r.status);
      const [guest, pending, ok] = [await get(), await get(aida.token), await get(ali.token)];
      check(`18. Сайт: конок ${guest}, четке кагылган ${pending}, уруксаты бар ${ok} (күтүлгөн 401 / 403 / 200)`, guest === 401 && pending === 403 && ok === 200);
    }
  } else console.log('— 18. SITE_URL берилген жок: сервердин текшерүүсү өткөрүлдү');
}

try {
  await run();
} catch (e) {
  failed++;
  console.error('✖ Текшерүү токтоду:', e.message);
} finally {
  for (const id of made) await admin.auth.admin.deleteUser(id).catch(() => {});
  console.log(`\nӨттү: ${passed}, өтпөдү: ${failed}. Сынак аккаунттары өчүрүлдү (${made.length}).`);
  process.exitCode = failed ? 1 : 0;
}
