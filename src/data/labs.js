/* Виртуалдык лабораториялар жана симуляторлор. lessons — тиешелүү сабактардын номерлери:
   ошол сабактардын бетинде шилтеме өзү чыгат. Файлдары: labs/<file>.js, sims/<file>.js (id — export'тун аты). */
import { t } from '../core/i18n.js';

export const LABS = [
  { id: 'massa', file: 'measure', icon: 'Scale', title: t('Масса жана көлөм'), short: t('Рычагдуу тараза жана мензурка менен өлчө'), lessons: [8, 9, 10, 11] },
  { id: 'tygyz', file: 'measure', icon: 'Droplets', title: t('Белгисиз металлды тап'), short: t('Массаны, көлөмдү өлчөп, тыгыздыкты эсепте'), lessons: [23, 24, 25] },
  { id: 'dinamo', file: 'measure', icon: 'Gauge', title: t('Динамометр'), short: t('Жүктөрдү ил, салмакты Жерде жана Айда өлчө'), lessons: [21, 29, 30, 31] },
  { id: 'newton', file: 'motion', icon: 'Rocket', title: t('Ньютондун закондору'), short: t('Күчтү жана массаны өзгөртүп, ылдамданууну тап'), lessons: [26, 27, 28] },
  { id: 'inertia', file: 'motion', icon: 'Car', title: t('Инерция'), short: t('Араба токтоду, ал эми жүгү эмне болот?'), lessons: [22] },
  { id: 'lever', file: 'motion', icon: 'Weight', title: t('Жөнөкөй механизм: рычаг'), short: t('Жүктөрдү илип, рычагды тең салмакка келтир'), lessons: [35, 36, 44] },
  { id: 'chain', file: 'electric', icon: 'CircuitBoard', title: t('Электр чынжыры'), short: t('Батареяны, лампаны, ачкычты жана амперметрди туташтыр'), lessons: [52, 53, 54, 55] },
  { id: 'conduct', file: 'electric', icon: 'Lightbulb', title: t('Өткөргүчтөр жана изоляторлор'), short: t('Кайсы материал лампаны күйгүзөт?'), lessons: [51] },
  { id: 'planets', file: 'solar', icon: 'Orbit', title: t('Күн системасын чогулт'), short: t('Планеталарды өз орбиталарына кой'), lessons: [58, 59, 65] },
];

export const SIMS = [
  { id: 'force', file: 'mechanics', icon: 'MoveRight', title: t('Күч жана кыймыл'), short: t('Тартуу күчү, сүрүлүү жана ылдамдык'), lessons: [20, 21, 28, 29] },
  { id: 'accel', file: 'mechanics', icon: 'Car', title: t('Масса жана ылдамдануу'), short: t('Бирдей күч, ар башка масса'), lessons: [22, 26] },
  { id: 'gravity', file: 'mechanics', icon: 'ArrowDown', title: t('Гравитация'), short: t('Ар кайсы планетада эркин түшүү'), lessons: [30, 31, 32] },
  { id: 'work', file: 'energy', icon: 'Activity', title: t('Жумуш'), short: t('Күч, жол жана аткарылган жумуш'), lessons: [35, 36] },
  { id: 'power', file: 'energy', icon: 'Timer', title: t('Кубаттуулук'), short: t('Эки мотор бир жүктү көтөрөт'), lessons: [37, 38] },
  { id: 'energy', file: 'energy', icon: 'Zap', title: t('Потенциалдык жана кинетикалык энергия'), short: t('Маятниктеги энергиянын айланышы'), lessons: [39, 40, 43, 45] },
  { id: 'current', file: 'energy', icon: 'CircuitBoard', title: t('Электр тогу'), short: t('Чыңалуу, каршылык жана өткөн заряд'), lessons: [52, 53, 55] },
  { id: 'orbits', file: 'mechanics', icon: 'Globe', title: t('Күн системасынын кыймылы'), short: t('Планеталардын айлануу мезгилдерин салыштыр'), lessons: [59, 60, 63] },
];
