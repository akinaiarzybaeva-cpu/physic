/* 59-сабак. Оюн: «ооба/жок» суроолору менен жашырылган планетаны табуу. Тажрыйба: Күн системасынын масштабдуу модели. */
import { B, D, R, Y, circ, ell, line, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { shuffle } from '../../../core/practice.js';
import { num } from '../../../core/board.js';

/* rock — катуу беттүү, near — Жерден жакын, moon — жандоочусу бар, air — калың атмосфера, far — Юпитерден ары, eye — көзгө оңой көрүнөт, lie — капталынан айланат */
export const PLANETS = [
  { n: 'Меркурий', c: '#b9b2a6', r: 10, rock: 1, near: 1, moon: 0, air: 0, far: 0, eye: 1, lie: 0 },
  { n: 'Чолпон', c: '#f0cf8a', r: 16, rock: 1, near: 1, moon: 0, air: 1, far: 0, eye: 1, lie: 0 },
  { n: 'Жер', c: B, r: 17, rock: 1, near: 0, moon: 1, air: 1, far: 0, eye: 0, lie: 0 },
  { n: 'Марс', c: '#e58b63', r: 13, rock: 1, near: 0, moon: 1, air: 0, far: 0, eye: 1, lie: 0 },
  { n: 'Юпитер', c: '#e7b98c', r: 30, rock: 0, near: 0, moon: 1, air: 1, far: 0, eye: 1, lie: 0 },
  { n: 'Сатурн', c: '#ecd59a', r: 25, rock: 0, near: 0, moon: 1, air: 1, far: 1, eye: 1, lie: 0 },
  { n: 'Уран', c: '#a9dfe6', r: 21, rock: 0, near: 0, moon: 1, air: 1, far: 1, eye: 0, lie: 1 },
  { n: 'Нептун', c: '#7fa2ee', r: 21, rock: 0, near: 0, moon: 1, air: 1, far: 1, eye: 0, lie: 0 },
];
export const ASK = [['rock', 'Бети катуубу (Жер тобунанбы)?'], ['near', 'Күнгө Жерден жакынбы?'], ['moon', 'Жандоочусу барбы?'], ['air', 'Калың атмосферасы барбы?'], ['far', 'Юпитерден алысыраакпы?'], ['eye', 'Түнкү асмандан көзгө оңой көрүнөбү?'], ['lie', 'Капталынан жатып айланабы?']];
const LIMIT = 4;

export const game = {
  title: 'Кайсы планетаны ойлодум?',
  rule: `Компьютер бир планетаны жашырды. Суроо тандап, жообуна карап <b>туура келбеген планеталарды басып, сызып сал</b>. Жалгыз планета калганда кадам бүтөт. Суроолордун чеги — ${LIMIT}.`,
  rounds: () => shuffle(PLANETS.map((_, i) => i)).slice(0, 4).map((i) => ({ i })),
  play({ stage, win, miss, say }, r) {
    const me = PLANETS[r.i];
    const out = new Set();
    const asked = [];
    stage.innerHTML = '<p class="q"></p><div data-pic></div><div data-low></div>';
    const pic = stage.querySelector('[data-pic]');
    const fits = (p) => asked.every((k) => p[k] === me[k]);
    const planet = (p, i) => {
      const x = 60 + (i % 4) * 120, y = 46 + Math.floor(i / 4) * 102, no = out.has(i);
      return `<g class="hot" tabindex="0" role="button" data-i="${i}" aria-label="${p.n}${no ? ', сызылган' : ''}"><rect x="${x - 56}" y="${y - 42}" width="112" height="94" rx="8" fill="transparent" stroke="none"/><g opacity="${no ? 0.25 : 1}">${circ(x, y, p.r, p.c)}${p.n === 'Сатурн' ? ell(x, y, 42, 9) : ''}${t(x, y + 46, p.n, 'currentColor', 17)}</g>${no ? `<g style="color:${R}" stroke-width="4">${line(x - 26, y - 26, x + 26, y + 26)}</g>` : ''}</g>`;
    };
    const paint = (focus) => {
      stage.querySelector('.q').innerHTML = `Калган суроо: <b>${LIMIT - asked.length}</b>. Калган планета: <b>${8 - out.size}</b>.`;
      pic.innerHTML = scene(210, 'Сегиз планета', PLANETS.map(planet), 'group');
      stage.querySelector('[data-low]').innerHTML = `<div class="chips" style="margin-top:14px">${ASK.map(([k, q]) => `<button class="chip" data-q="${k}" ${asked.includes(k) || asked.length >= LIMIT ? 'disabled' : ''}>${q}${asked.includes(k) ? ` <b>${me[k] ? 'Ооба' : 'Жок'}</b>` : ''}</button>`).join('')}</div>`;
      onPick(stage, '[data-q]', (b) => {
        const k = b.dataset.q;
        asked.push(k);
        /* Суроолор түгөнүп, бирок бирден көп планета туура келсе, кадам башынан башталат */
        if (asked.length >= LIMIT && PLANETS.filter(fits).length > 1) {
          asked.length = 0;
          out.clear();
          paint('.hot');
          miss('Суроолор түгөндү, бирок бир нече планета калды. Башынан баштап, планеталарды болжол менен <b>жарымына</b> бөлгөн суроолорду танда.');
          return;
        }
        say(`${ASK.find(([x]) => x === k)[1]} — <b>${me[k] ? 'Ооба' : 'Жок'}</b>. Туура келбегендерин сызып сал.`);
        paint('.hot');
      });
      onPick(pic, '.hot', (g) => {
        const i = +g.dataset.i;
        if (out.has(i)) return;
        if (fits(PLANETS[i])) { miss(asked.length ? `${PLANETS[i].n} бардык жоопторго туура келет, аны сызууга эрте.` : 'Адегенде төмөндөгү суроолордун бирин бер.'); return; }
        out.add(i);
        paint(`[data-i="${i}"]`);
        if (out.size === 7) win(`Бул — <b>${me.n}</b>! Берилген суроолор: ${asked.length}.`);
      });
      if (focus) pic.querySelector(focus)?.focus({ preventScroll: true });
    };
    paint();
  },
};

/* Диаметри, миң км; Күндөн аралыгы, млн км */
const DATA = [['Меркурий', 4.88, 57.9], ['Чолпон', 12.1, 108], ['Жер', 12.74, 149.6], ['Марс', 6.78, 228], ['Юпитер', 139.8, 778], ['Сатурн', 116.5, 1433], ['Уран', 50.7, 2872], ['Нептун', 49.2, 4495]];
const SUN = 1391; // Күндүн диаметри, миң км
const size = (p) => { const k = p.s / SUN; return { d: DATA[p.i][1] * k * 10, a: (DATA[p.i][2] * 1000 * k) / 100 }; }; // мм, м
const show = (v, small) => num(v, v < 10 ? small : 0);
export const lab = {
  title: 'масштабдуу модель',
  goal: 'Күндү топко айландырып, планетанын моделин тап: чоңдугу канча болот, аны канча метрге коюу керек?',
  model: {
    h: 240, label: 'Күн менен планета бир масштабда',
    params: [
      { k: 's', label: 'Күн', options: [[1.4, 'мончок — 1,4 см'], [14, 'кичине топ — 14 см'], [140, 'чоң шар — 140 см']], value: 14 },
      { k: 'i', label: 'Планета', options: DATA.map(([n], i) => [i, n]), value: 2 },
    ],
    draw(p) {
      const o = size(p), r = (DATA[p.i][1] / SUN) * 92;
      return circ(110, 110, 92, Y) + t(110, 118, 'Күн', D, 22) + circ(350, 110, Math.max(1.2, r), PLANETS[p.i].c) + (p.i === 5 ? ell(350, 110, r * 2.2, r * 0.5) : '') + t(350, 150, DATA[p.i][0], 'currentColor', 18) + t(350, 70, 'бирдей масштабда', 'currentColor', 15) + line(210, 110, 350 - r * 2.2 - 8, 110, '5 6') + t(240, 232, `Күндөн ${show(o.a, 1)} м алыс — ${Math.max(1, Math.round(o.a / 0.7))} кадамдай`, R, 18);
    },
    out: (p) => { const o = size(p); return [['Планетанын модели', `${show(o.d, 2)} мм`], ['Күндөн аралыгы', `${show(o.a, 1)} м`], ['Чыныгы аралык', `${num(DATA[p.i][2])} млн км`]]; },
    note: () => 'Сүрөттө чоңдуктар бирдей масштабда, бирок <b>аралык экранга батпайт</b>. Китептердеги сүрөттөр да аралыктын масштабын сактабайт: космос дээрлик бош.',
  },
  tasks: [
    { num: 'Күн — 14 см топ. Жердин моделин канча метрге коёбуз? (бүтүн санга чейин)', a: 15, u: 'м', h: 'Моделден оку.', e: 'Болжол менен 15 м, Жердин өзү 1,3 мм.' },
    { num: 'Күн — 14 см топ. Нептун канча метр алыс? (моделдеги сан)', a: 452, u: 'м', h: 'Планетаны алмаштыр.', e: 'Дээрлик жарым километр!' },
  ],
};
