/* ШАБЛОН: 4. Текшерүү — так 5 суроо.
   - Ар бир суроодо `explain` болсун: ТУУРА жоопко кантип келерин кадам менен көрсөт.
   - Аралаш болсун: 2 түшүнүк суроо + 2 эсептөө + 1 бирдиктерди которуу же турмуштан.
   - Туура эмес варианттар окуучулардын типтүү каталарынан алынсын
     (мис. көбөйтүүнүн ордуна бөлүү, бирдикти которбой коюу).
   - XP (туура жооп × 10) биринчи тапшырганда гана берилет — mountStandardQuiz өзү эсептейт. */
import { mountStandardQuiz } from '../../core/topic.js';

const QUESTIONS = [
  { q: 'TODO: 1-суроо (түшүнүк)?', options: ['TODO', 'TODO', 'TODO'], answer: 0, explain: 'TODO' },
  { q: 'TODO: 2-суроо (формула)?', options: ['TODO', 'TODO', 'TODO'], answer: 0, explain: 'TODO' },
  { q: 'TODO: 3-суроо (эсептөө)?', options: ['TODO', 'TODO', 'TODO'], answer: 0, explain: 'TODO' },
  { q: 'TODO: 4-суроо (бирдиктер)?', options: ['TODO', 'TODO', 'TODO'], answer: 0, explain: 'TODO' },
  { q: 'TODO: 5-суроо (турмуштан)?', options: ['TODO', 'TODO', 'TODO'], answer: 0, explain: 'TODO' },
];

export function mountQuiz(sec, { slug }) {
  mountStandardQuiz(sec, { slug, questions: QUESTIONS });
}
