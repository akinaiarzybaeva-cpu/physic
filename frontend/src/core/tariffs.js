/* Тариф: бир гана STANDARD (баасы серверден, демейки 500 сом, админ панелинен өзгөрөт). */
import { lang, t } from './i18n.js';
import { esc } from './ui.js';
import { icon } from './icons.js';

export const tariffName = () => 'STANDARD';
export const tariffFeatures = () => [
  t('Бардык 68 сабак: теория, тест, оюн жана тажрыйба'),
  t('Виртуалдык лаборатория жана симуляторлор'),
  t('AI мугалим: түшүндүрүү жана маселе чыгаруу'),
  t('Прогресс, рейтинг жана мугалимдин тапшырмалары'),
];
/** Валюта: демейки «сом» тандалган тилде (англисчеде som). Админ башкача жазса, жазганы бойдон көрсөтүлөт. */
export const currencyName = (currency) => (currency === 'сом' ? t('сом') : esc(currency));
const num = (n) => Number(n).toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');
export const money = (amount, currency) => (amount > 0 ? `${num(amount)} ${currencyName(currency)}` : t('баасы коюла элек'));

/**
 * Тарифтин карточкасы. button: { label, ref } — «Сатып алуу» баскычы (data-ref менен; аракетин бет өзү берет).
 * state: 'active' — тариф активдүү (төлөм тастыкталган), баскыч жок.
 */
export function tariffCard({ price, currency }, { button, state } = {}) {
  const [whole, unit] = price > 0 ? [num(price), currencyName(currency)] : [null, null];
  return `<article class="tcard1${state === 'active' ? ' active' : ''}" aria-label="${tariffName()}">
<div class="ttop"><span class="tbadge">${icon('Star', 16)} ${tariffName()}</span>${state === 'active' ? `<span class="tactive">${icon('CircleCheck', 16)} ${t('Активдүү')}</span>` : ''}</div>
<div class="tprice1">${whole ? `<b>${whole}</b><span>${unit}</span>` : `<span>${t('баасы коюла элек')}</span>`}</div>
<p class="tnote">${t('Бир жолу төлөйсүз — бардык окуу материалдары ачылат.')}</p>
<ul class="tfeat">${tariffFeatures().map((f) => `<li>${icon('CircleCheck', 18)}<span>${f}</span></li>`).join('')}</ul>
${button ? `<button type="button" class="btn y big tbuy" data-ref="${button.ref}">${icon('Wallet', 20)} ${button.label}</button>` : ''}</article>`;
}
