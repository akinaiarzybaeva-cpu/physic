/* Тарифтердин аталышы жана мүмкүнчүлүктөрү (баасы серверден, админ панелинен өзгөрөт). */
import { t } from './i18n.js';
import { esc } from './ui.js';

export const tariffName = (id) => ({ standard: t('Стандарт'), pro: 'Pro' })[id] ?? id;
export const tariffFeatures = (id) => [
  t('Бардык 68 сабак, оюндар, лаборатория жана симуляторлор'),
  id === 'pro' ? t('AI мугалим Pro: тест генератору, эксперимент жардамчысы, күнүнө көбүрөөк суроо') : t('AI мугалим Free: түшүндүрүү жана маселе чыгаруу'),
];
export const money = (amount, currency) => (amount > 0 ? `${Number(amount).toLocaleString('ru-RU')} ${esc(currency)}` : t('баасы коюла элек'));

/** Тариф тандоо карточкалары (радио баскычтар). */
export function tariffCards(tariffs, currency, selected, name = 'tariff') {
  return `<div class="tariffs" role="radiogroup">${tariffs.map((x) => `<label class="tcard"><input type="radio" name="${name}" value="${x.id}"${x.id === selected ? ' checked' : ''}>
<span class="tname">${tariffName(x.id)}</span><b class="tprice">${money(x.price, currency)}</b><ul>${tariffFeatures(x.id).map((f) => `<li>${f}</li>`).join('')}</ul></label>`).join('')}</div>`;
}
