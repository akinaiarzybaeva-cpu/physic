/* ШАБЛОН: жаңы теманын бети.
   Бул папканы src/topics/<slug>/ деп көчүр, анан TODO белгилерин толтур.
   "_" менен башталган папка сайтка кирбейт — шаблон эч качан окуучуга көрүнбөйт.

   Тема бетинин тартиби бардык темаларда бирдей:
   1) Түшүнүк (аныктамалар + формула карточкасы + турмуштан мисал) — ушул файлдагы CONFIG
   2) Оюн        — game.js
   3) Тажрыйба   — lab.js (слайдерлер + график)
   4) Текшерүү   — quiz.js (5 суроо, ар биринде түшүндүрмө) */
import { renderTopicShell } from '../../core/topic.js';
import { mountGame } from './game.js';
import { mountLab } from './lab.js';
import { mountQuiz } from './quiz.js';

const SLUG = 'TODO-slug'; // TODO: папканын аты жана data/topics.js'теги slug менен бирдей

const CONFIG = {
  slug: SLUG,
  n: 0, // TODO: теманын номери (data/topics.js'теги n)
  title: 'TODO: Теманын <u>аты</u>', // <u>…</u> — сары маркер менен белгиленген сөз
  gameName: 'TODO: Оюндун аты',
  concept: {
    // Негизги аныктама — 1–2 сүйлөм, китептегидей так.
    intro: '<b>TODO: Термин</b> — TODO: аныктамасы.',
    // 3–5 аныктама: [терм, жөнөкөй түшүндүрмө]
    defs: [
      ['TODO: Терм 1', 'TODO: 13 жашар окуучу түшүнгөндөй түшүндүрмө.'],
      ['TODO: Терм 2', 'TODO: Түшүндүрмө.'],
    ],
    // Турмуштан мисал: сандар менен, акырында эсептөө.
    example: 'TODO: Мисал. … = <b>жооп</b>.',
    // Формула карточкасы
    formula: 'TODO: a = b / c',
    rows: [
      ['<b>a</b> — TODO', 'TODO бирдик'],
      ['<b>b</b> — TODO', 'TODO бирдик'],
      ['<b>c</b> — TODO', 'TODO бирдик'],
    ],
    tip: 'Эсте: TODO (милдеттүү эмес — керек болбосо бул сапты өчүр).',
  },
};

export default {
  slug: SLUG,
  mount(root) {
    const sec = renderTopicShell(root, CONFIG);
    mountGame(sec.game, { slug: SLUG });
    mountLab(sec.lab, { slug: SLUG });
    mountQuiz(sec.test, { slug: SLUG });
  },
};
