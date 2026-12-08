/* Оюндар бөлүмү. Мазмуну games/ky.js жана сабактардын тесттеринен алынат. */
import { t } from '../core/i18n.js';

export const GAMES = [
  { id: 'formula', icon: 'Sigma', title: t('Формуланы тап'), short: t('Суроого туура келген формуланы танда') },
  { id: 'choice', icon: 'Target', title: t('Туура жоопту танда'), short: t('Бардык бөлүмдөрдөн 10 суроо') },
  { id: 'riddle', icon: 'CircleHelp', title: t('Физикалык табышмак'), short: t('Мен киммин? Сүрөттөөсү боюнча тап') },
  { id: 'mistake', icon: 'SearchX', title: t('Катаны тап'), short: t('Чыгарылыштын кайсы кадамы туура эмес?') },
  { id: 'picture', icon: 'Image', title: t('Сүрөт жана түшүнүк'), short: t('Сүрөттү түшүнүк менен дал келтир') },
  { id: 'race', icon: 'Timer', title: t('Убакыт менен жарыш'), short: t('60 секундда канча суроого жооп бересиң?') },
  { id: 'quest', icon: 'Map', title: t('Физикалык квест'), short: t('Беш кулпуну ачып, лабораториядан чык') },
  { id: 'logic', icon: 'Puzzle', title: t('Логикалык оюн'), short: t('Ойлон, салыштыр, катарды улант') },
];
