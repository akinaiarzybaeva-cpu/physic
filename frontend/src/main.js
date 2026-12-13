/* ФизОюн — баштоо жана hash-маршрутизация.
   Маршруттар: #home (же бош), #lesson/<n>, #topic/<slug>, #labs, #lab/<id>, #sims, #sim/<id>,
   #games, #game/<id>[/<бөлүм>], #me, #ai, #login, #register, #forgot, #account, #teacher, #admin.
   Ар бир маршруттун уруксаты core/access.js боюнча текшерилет; уруксат жок болсо, беттин ордуна кулпу экраны чыгат.
   Ар бир бет биринчи ачылганда бир жолу курулат, кийин жашырылып/көрсөтүлөт —
   ошондуктан оюндун абалы башка бетке өтүп кайтканда сакталат. */
import * as progress from './core/progress.js';
import { mountHome } from './pages/home.js';
import { mountLesson } from './pages/lesson.js';
import { TOPICS } from './data/topics.js';
import { SECTIONS, lessonByN, lessonByTopic } from './data/lessons.js';
import { LABS, SIMS } from './data/labs.js';
import { GAMES } from './data/games.js';
import { kyOnly, LANGS, lang, setLang, t } from './core/i18n.js';
import { icon } from './core/icons.js';
import { watchGoals } from './core/goals.js';
import * as account from './core/account.js';
import { getToken } from './services/http.js';
import { can } from './core/access.js';

// topics/<slug>/index.js файлдары автоматтык түрдө табылат ("_" менен башталган папкалар — шаблон, кирбейт).
const topicLoaders = import.meta.glob(['./topics/*/index.js', '!./topics/_*/index.js']);

const app = document.getElementById('app');
const views = new Map(); // маршрут ачкычы → <main> элементи

/* Кошумча бөлүмдөр: керек болгондо гана жүктөлөт. mount функция кайтарса, ал бет кайра ачылганда чакырылат. */
const has = (list, id) => list.some((x) => x.id === id);
function pageOf(h) {
  const [name, id, extra] = h.split('/');
  if (['labs', 'sims', 'games'].includes(h)) return { tab: h, mount: async (v) => (await import('./pages/hub.js')).mountHub(v, h) };
  if (!extra && ((name === 'lab' && has(LABS, id)) || (name === 'sim' && has(SIMS, id)))) return { tab: name + 's', mount: async (v) => (await import('./pages/hub.js')).mountExperiment(v, name, id) };
  if (name === 'game' && has(GAMES, id) && (!extra || has(SECTIONS, extra))) return { tab: 'games', mount: async (v) => (await import('./pages/game.js')).mountGame(v, id, extra) };
  if (h === 'me') return { tab: h, mount: async (v) => (await import('./pages/me.js')).mountMe(v) };
  if (h === 'ai') return { tab: h, mount: async (v) => (await import('./pages/ai.js')).mountAi(v) };
  if (['login', 'register', 'forgot'].includes(h)) return { tab: 'account', open: true, mount: async (v) => (await import('./pages/auth.js')).mountAuth(v, h) };
  if (h === 'account') return { tab: h, need: 'account', mount: async (v) => (await import('./pages/account.js')).mountAccount(v) };
  if (h === 'teacher') return { tab: 'account', need: 'teacher', mount: async (v) => (await import('./pages/teacher.js')).mountTeacher(v) };
  if (h === 'payment') return { tab: 'account', open: true, mount: async (v) => (await import('./pages/payment.js')).mountPayment(v) };
  if (h === 'admin/login') return { tab: 'account', open: true, mount: async (v) => (await import('./pages/auth.js')).mountAuth(v, 'admin-login') };
  if (h === 'admin') return { tab: 'account', need: 'admin', mount: async (v) => (await import('./pages/admin.js')).mountAdmin(v) };
  return null;
}

function parseHash() {
  const h = location.hash.slice(1);
  const m = h.match(/^topic\/([\w-]+)$/);
  if (m && topicLoaders[`./topics/${m[1]}/index.js`]) return { key: h, slug: m[1] };
  const l = h.match(/^lesson\/([1-9]\d*)$/);
  if (l && lessonByN(+l[1])) return { key: h, lesson: +l[1] };
  const page = pageOf(h);
  if (page) return { key: h, page };
  return { key: 'home' };
}

/** Маршрутка эмне керек: { lesson: n }, 'learn', 'teacher', 'admin', 'account' же null (баарына ачык). */
function needOf(r) {
  if (r.lesson) return { lesson: r.lesson };
  if (r.slug) return 'learn';
  if (r.page) return r.page.need ?? (r.page.open || ['me'].includes(r.key) ? null : 'learn');
  return null;
}

async function route() {
  // Эски шилтемелер (#kyimyl, #tygyzdyk …) → #topic/<slug>, #cabinet → #account
  const legacy = location.hash.slice(1);
  if (legacy && topicLoaders[`./topics/${legacy}/index.js`]) history.replaceState(null, '', '#topic/' + legacy);
  if (legacy === 'cabinet') history.replaceState(null, '', '#account');
  await account.restore(); // сессия калыбына келмейинче уруксатты чечпейбиз

  const r = parseHash();
  const need = needOf(r);
  const user = account.getUser();
  if (need === 'account' && !user) { location.replace('#login'); return; }
  if (need === 'admin' && !user) { location.replace('#admin/login'); return; }
  if (need && !can(user, need)) {
    // Уруксат жок: мазмундун модулу жүктөлбөйт, анын ордуна кулпу экраны
    r.key += ':locked';
    r.locked = typeof need === 'string' ? need : 'learn';
  }
  let view = views.get(r.key);
  if (view?.hidden) view.reopen?.();
  if (!view) {
    view = document.createElement('main');
    view.id = 'v-' + r.key.replaceAll('/', '-');
    view.hidden = true;
    app.append(view);
    views.set(r.key, view);
    if (r.locked) {
      view.dataset.locked = '1';
      (await import('./pages/locked.js')).mountLocked(view, r.locked);
    } else if (r.slug) {
      const mod = await topicLoaders[`./topics/${r.slug}/index.js`]();
      mod.default.mount(view);
      view.insertAdjacentHTML('afterbegin', kyOnly());
    } else if (r.lesson) {
      mountLesson(view, r.lesson);
    } else if (r.page) {
      view.reopen = await r.page.mount(view);
    } else {
      mountHome(view);
    }
  }
  if (parseHash().key !== r.key.replace(/:locked$/, '')) return; // жүктөлүп жатканда колдонуучу башка бетке өтүп кетти
  for (const [k, v] of views) v.hidden = k !== r.key;
  document.querySelectorAll('nav a.l').forEach((a) => a.classList.toggle('on', a.dataset.v === (r.page?.tab ?? r.key)));
  menu.classList.toggle('on', !!(r.slug || r.lesson));
  menu.querySelectorAll('.menu-list a').forEach((a) => {
    if (a.getAttribute('href') === '#' + r.key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

/* Беттин каркасынын тили, иконкалары, тема жана тил которгучтары */
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.textContent); });
document.querySelectorAll('[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon, 18)));
document.title = t('ФизОюн – 7-класс физика');
const langSel = document.getElementById('lang');
langSel.innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}"${k === lang ? ' selected' : ''}>${n}</option>`).join('');
langSel.onchange = () => setLang(langSel.value);

const THEMES = { auto: ['SunMoon', t('Түзмөктүкүндөй')], light: ['Sun', t('Жарык')], dark: ['Moon', t('Караңгы')] };
const themeBtn = document.getElementById('theme');
const root = document.documentElement;
function paintTheme() {
  const [ic, name] = THEMES[root.dataset.theme ?? 'auto'];
  themeBtn.innerHTML = icon(ic, 22);
  themeBtn.title = `${t('Тема')}: ${name}`;
  themeBtn.setAttribute('aria-label', themeBtn.title);
}
themeBtn.onclick = () => {
  const order = Object.keys(THEMES);
  const next = order[(order.indexOf(root.dataset.theme ?? 'auto') + 1) % order.length];
  if (next === 'auto') delete root.dataset.theme; else root.dataset.theme = next;
  try { localStorage.setItem('fizoyun-theme', next); } catch (e) { /* ignore */ }
  paintTheme();
};
paintTheme();

/* «Темалар» менюсу: даяр темалар + бардык темалардын тизмеси */
const menu = document.getElementById('topics-menu');
document.getElementById('topics-list').innerHTML = TOPICS.filter((topic) => topic.status === 'ready')
  .map((topic) => `<a href="#topic/${topic.slug}"><b>${lessonByTopic(topic.slug)?.n ?? '▶'}</b>${topic.title}</a>`).join('')
  + '<a href="#home" data-go="temalar"><b>→</b>' + t('Бардык сабактар') + '</a>';
menu.addEventListener('click', (e) => { if (e.target.closest('.menu-list a')) menu.open = false; });
document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
});

/* XP белгиси */
const me = document.getElementById('xp-badge');
const paintMe = () => { me.textContent = '⭐ ' + progress.getXP() + ' XP'; };
progress.onChange(paintMe);
paintMe();

/* Каталогдон сабакка өткөндө ордун эстеп калабыз: браузердин «Артка» баскычы ошол карточкага кайтарат. */
document.addEventListener('click', (e) => {
  if (e.target.closest('a.tc')) history.replaceState({ y: scrollY }, '');
});
addEventListener('hashchange', () => { route(); scrollTo(0, history.state?.y ?? 0); });

/* data-go="<id>" — беттин ичиндеги бөлүмгө жылмакай жылдыруу */
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-go]');
  if (!a) return;
  const id = a.dataset.go;
  const t = document.getElementById(id);
  if (t && !t.closest('[hidden]')) {
    e.preventDefault();
    t.scrollIntoView({ behavior: 'smooth' });
  } else {
    setTimeout(() => {
      const t2 = document.getElementById(id);
      if (t2) t2.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }
});

/* Кирүү же чыгуу: кулпуланган беттер кайра текшерилет, «Кабинет» шилтемеси жаңырат */
const cab = document.querySelector('nav a[data-v="account"]');
const authBtns = document.getElementById('auth-btns');
authBtns.hidden = !!getToken(); // сессия калыбына келгенче баскычтар жалт этип көрүнбөсүн
const paintCab = (u) => { cab.lastChild.textContent = u ? (u.first_name || t('Кабинет')) : t('Кабинет'); authBtns.hidden = !!u; };
let booted = false;
account.onUser((u) => {
  paintCab(u);
  if (!booted) return; // биринчи маршрут сессияны өзү күтөт
  for (const [k, v] of views) if (v.dataset.locked) { v.remove(); views.delete(k); }
  route();
});

watchGoals();
route().then(() => { booted = true; paintCab(account.getUser()); });
