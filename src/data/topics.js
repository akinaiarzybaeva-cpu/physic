/* Интерактивдүү темалар (түшүнүк + оюн + тажрыйба + текшерүү). Окуу планындагы 68 сабак —
   data/lessons.js; даяр тема сабакка ошол файлдагы topic талаасы аркылуу байланат.
   status: 'ready' — тема даяр (src/topics/<slug>/ папкасы бар), 'soon' — даярдалууда. */
export const TOPICS = [
  { n: 1,  slug: 'fizika',      status: 'soon',  title: 'Физика – табият жөнүндө илим',      short: 'Физикалык чоңдуктар, өлчөө жана бирдиктер' },
  { n: 2,  slug: 'zat',         status: 'soon',  title: 'Заттын түзүлүшү',                    short: 'Молекулалар, диффузия, заттын үч абалы' },
  { n: 3,  slug: 'kyimyl',      status: 'ready', title: 'Механикалык кыймыл',                 short: 'Жол, убакыт, ылдамдык. Оюн: «Ылдамдык жарышы»' },
  { n: 4,  slug: 'inertsiya',   status: 'soon',  title: 'Инерция. Масса',                     short: 'Оюн: «Токтой албаган араба»' },
  { n: 5,  slug: 'tygyzdyk',    status: 'ready', title: 'Заттын тыгыздыгы',                   short: 'Оюн: «Чөгөт же калкыйт?»' },
  { n: 6,  slug: 'kuch',        status: 'soon',  title: 'Күч. Оордук күчү',                   short: 'F = m·g, салмак' },
  { n: 7,  slug: 'guk',         status: 'ready', title: 'Серпилгич күч. Гук закону',          short: 'Оюн: «Пружина мастери»' },
  { n: 8,  slug: 'suruluu',     status: 'soon',  title: 'Сүрүлүү күчү',                       short: 'Оюн: «Тайгак жол»' },
  { n: 9,  slug: 'basym',       status: 'soon',  title: 'Басым',                              short: 'Оюн: «Мык тактай»' },
  { n: 10, slug: 'paskal',      status: 'soon',  title: 'Суюктуктун басымы. Паскаль закону',  short: 'Гидравликалык пресс' },
  { n: 11, slug: 'idishter',    status: 'soon',  title: 'Байланышкан идиштер',                short: 'Оюн: «Суу түтүктөрү»' },
  { n: 12, slug: 'atmosfera',   status: 'soon',  title: 'Атмосфералык басым',                 short: 'Барометр, тоодогу басым' },
  { n: 13, slug: 'arhimed',     status: 'soon',  title: 'Архимед күчү',                       short: 'Оюн: «Кайык куруучу»' },
  { n: 14, slug: 'jumush',      status: 'soon',  title: 'Жумуш жана кубаттуулук',             short: 'A = F·s, N = A/t' },
  { n: 15, slug: 'mehanizm',    status: 'soon',  title: 'Жөнөкөй механизмдер',                short: 'Оюн: «Тең салмак»' },
  { n: 16, slug: 'energiya',    status: 'soon',  title: 'Энергия',                            short: 'Кинетикалык жана потенциалдык' },
];

export const topicBySlug = (slug) => TOPICS.find((t) => t.slug === slug);
