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

/** Котормо. {ат} орундары vars маанилерине алмашат: t('{n}-сабак', { n: 5 }). */
export function t(s, vars) {
  const out = (lang !== 'ky' && dict[s]?.[lang === 'ru' ? 0 : 1]) || s;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : out;
}

/** Ондук бөлчөктүн белгиси: англисче чекит, кыргызча жана орусча үтүр. */
export const decimal = (s) => (lang === 'en' ? s : s.replace('.', ','));

/** Мазмуну которула элек беттердеги эскертүү (кыргызчада бош). */
export const kyOnly = () => (lang === 'ky' ? '' : `<div class="ex">${t('Бул беттин мазмуну азырынча кыргызча гана бар.')}</div>`);

export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
  location.reload();
}
