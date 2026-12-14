/* Интерфейстин тили: кыргызча (негизги), орусча, англисче.
   Ачкыч — кыргызча тексттин өзү: t('Башкы бет'). Котормолор src/i18n/dict.js ичинде: { кыргызча: [орусча, англисче] }.
   Котормосу жок текст кыргызча көрсөтүлөт. Тил алмашканда баракча кайра жүктөлөт. */
const KEY = 'fizoyun-lang';
export const LANGS = { ky: 'КЫР', ru: 'РУС', en: 'ENG' };

let saved = null;
try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
export const lang = Object.hasOwn(LANGS, saved ?? '') ? saved : 'ky';

let dict = {};
/** Котормолорду жүктөйт. Башка модулдардан мурун чакырылат (boot.js). */
export async function loadLang() {
  document.documentElement.lang = lang;
  if (lang !== 'ky') dict = (await import('../i18n/dict.js')).default;
}

const COL = lang === 'ru' ? 0 : 1;
const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : s);

/* Иштеп чыгуу режиминде (npm run dev) котормосу жок текст консолго бир жолу эскертилет.
   Production build'де import.meta.env.DEV = false, бул текшерүү сайтка кирбейт. */
const warned = new Set();
function missing(where, s) {
  if (import.meta.env?.DEV !== true || lang === 'ky' || warned.has(s)) return;
  warned.add(s);
  console.warn(`[i18n] ${where}: котормосу жок (${lang}): «${s}»`);
}

/** Котормо. {ат} орундары vars маанилерине алмашат: t('{n}-сабак', { n: 5 }). */
export function t(s, vars) {
  if (lang === 'ky') return fill(s, vars);
  const out = dict[s]?.[COL];
  if (!out) missing('dict.js', s);
  return fill(out || s, vars);
}

/**
 * Корголгон мазмундун өз котормосу (темалар): таблица ошол модулдун жанында турат, ачык dict.js'ке кирбейт.
 * table = { 'кыргызча': ['орусча', 'англисче'] } → L('кыргызча', vars).
 */
export function localizer(table, where = 'local') {
  return (s, vars) => {
    if (lang === 'ky') return fill(s, vars);
    const out = table[s]?.[COL];
    if (!out) missing(where, s);
    return fill(out || s, vars);
  };
}

/** Ондук бөлчөктүн белгиси: англисче чекит, кыргызча жана орусча үтүр. */
export const decimal = (s) => (lang === 'en' ? s : s.replace('.', ','));

/** Мазмуну которула элек беттердеги эскертүү (кыргызчада бош). */
export const kyOnly = () => (lang === 'ky' ? '' : `<div class="ex">${t('Бул беттин мазмуну азырынча кыргызча гана бар.')}</div>`);

export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
  location.reload();
}
