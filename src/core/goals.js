/* Күндүк тапшырмалар жана медалдар. Прогресс өзгөргөн сайын текшерилет. */
import { t } from './i18n.js';
import * as progress from './progress.js';
import { LESSONS, SECTIONS, lessonsIn } from '../data/lessons.js';

export const DAILY_XP = 10;
const GOALS = [
  { id: 'task', need: 3, title: t('3 практикалык тапшырма аткар'), href: '#home' },
  { id: 'test', need: 1, title: t('Бир сабактын тестинен өт'), href: '#home' },
  { id: 'game', need: 1, title: t('Бир оюн ойно'), href: '#games' },
  { id: 'lab', need: 1, title: t('Лаборатория же симулятордун тапшырмасын аткар'), href: '#labs' },
  { id: 'xp', need: 50, title: t('50 XP топто'), href: '#games' },
];

/** Бүгүнкү үч максат: датага жараша алмашып турат. */
export function dailyGoals() {
  const day = progress.today();
  const shift = Math.floor(Date.parse(day.date) / 86_400_000) % GOALS.length;
  return [0, 1, 2].map((i) => GOALS[(shift + i) % GOALS.length])
    .map((g) => ({ ...g, have: Math.min(g.need, day[g.id] || 0), done: !!day.paid[g.id] || (day[g.id] || 0) >= g.need }));
}

const lessons = () => LESSONS.filter(progress.isLessonDone).length;
export const MEDALS = [
  { id: 'first', icon: 'Star', title: t('Биринчи кадам'), text: t('Биринчи сабакты өт'), ok: () => lessons() >= 1 },
  { id: 'ten', icon: 'Award', title: t('Он сабак'), text: t('10 сабакты өт'), ok: () => lessons() >= 10 },
  { id: 'half', icon: 'Trophy', title: t('Жарым жол'), text: t('34 сабакты өт'), ok: () => lessons() >= 34 },
  { id: 'all', icon: 'GraduationCap', title: t('Физика билгичи'), text: t('68 сабактын баарын өт'), ok: () => lessons() >= 68 },
  { id: 'section', icon: 'Target', title: t('Бөлүм чебери'), text: t('Бир бөлүмдүн бардык сабактарын өт'), ok: () => SECTIONS.some((s) => lessonsIn(s).every(progress.isLessonDone)) },
  { id: 'perfect', icon: 'Brain', title: t('Катасыз'), text: t('5 тестти катасыз тапшыр'), ok: () => progress.counts().perfect >= 5 },
  { id: 'labs', icon: 'FlaskConical', title: t('Лаборант'), text: t('Лабораторияларда 10 тапшырма аткар'), ok: () => progress.counts().labs >= 10 },
  { id: 'games', icon: 'Gamepad2', title: t('Оюнчу'), text: t('Сегиз оюндун баарын ойно'), ok: () => progress.counts().games >= 8 },
  { id: 'streak', icon: 'Flame', title: t('Бир жума'), text: t('7 күн катары менен XP топто'), ok: () => progress.getStreak() >= 7 },
  { id: 'xp', icon: 'Zap', title: t('Миң XP'), text: t('1000 XP топто'), ok: () => progress.getXP() >= 1000 },
];

function check() {
  dailyGoals().filter((g) => g.done).forEach((g) => progress.payDaily(g.id, DAILY_XP));
  MEDALS.filter((m) => !progress.hasMedal(m.id) && m.ok()).forEach((m) => progress.giveMedal(m.id));
}
export function watchGoals() {
  progress.onChange(check);
  check();
}
