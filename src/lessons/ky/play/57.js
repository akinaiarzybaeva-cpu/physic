/* 57-сабак. Оюн: асман картасынан топ жылдыздарды жана Темир казыкты табуу. Тажрыйба: асмандын түнкү айланышы жана кеңдик. */
import { R, W, Y, box, line, path, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { CASSIOPEIA, CASS_LINES, DIPPER, DIPPER_LINES, figure, night, skyAt, star } from './_sky.js';

/* c — Темир казыктын орду, k — бир градустун пиксели, lst — асмандын бурулушу, kind: set — топ жылдызды табуу, pole — Темир казыкты, north — түндүк багытты табуу */
const ROUNDS = [
  { q: '<b>Жетигенди</b> тап: сол бурчтагы үлгүгө карап, анын 7 жылдызын бас.', kind: 'set', stars: DIPPER, lines: DIPPER_LINES, c: [500, 190], k: 6.5, lst: 17, why: 'Жетиген — Чоң Аюу топ жылдызынын эң жарык жети жылдызы. Үлгү бурулуп турганы менен, формасы өзгөрбөйт.' },
  { q: '<b>Кассиопеяны</b> тап: W тамгасына окшош 5 жылдыз.', kind: 'set', stars: CASSIOPEIA, lines: CASS_LINES, c: [110, 130], k: 6.5, lst: 19, why: 'Кассиопея Темир казыктын Жетигенге карама-каршы жагында турат.' },
  { q: 'Жетигендин <b>четки эки жылдызынан</b> сызык созуп, аралыгын 5 эсе көбөйт. <b>Темир казыкты</b> бас.', kind: 'pole', c: [90, 150], k: 4.5, lst: 6.6, why: 'Эки четки жылдыздын арасы болжол менен 5°, Темир казык алардан 28° алыс.' },
  { q: 'Адашып калдың. Адегенде Темир казыкты тап, анан горизонттогу <b>түндүк</b> багытты бас.', kind: 'north', c: [340, 120], k: 4.5, lst: 18.5, why: 'Темир казыктан горизонтко тик түшүрсөң, ошол жер — түндүк.' },
];
/* Фондогу жылдыздар: туруктуу «кокустук» */
const back = (r, main) => Array.from({ length: 60 }, (_, i) => [((i * 173 + r.lst * 31) % 464) + 8, ((i * 97 + r.lst * 53) % 270) + 8]).filter(([x, y]) => main.every(([a, b]) => Math.hypot(x - a, y - b) > 30) && !(x < 150 && y > 190));

export const game = {
  title: 'Асман картасы',
  rule: 'Жылдыздуу асманды изилде. Жылдызды бассаң, ал белгиленет. Чыныгы координаттар колдонулган: ушул фигураларды түнкү асмандан да табасың.',
  rounds: ROUNDS,
  play({ stage, win, miss, say }, r) {
    const at = (s) => skyAt(s, r.lst, r.c, r.k);
    const dip = DIPPER.map(at), cas = CASSIOPEIA.map(at);
    const main = [...dip, ...cas, r.c].filter(([x, y]) => x > 10 && x < 470 && y > 10 && y < (r.kind === 'north' ? 240 : 280) && !(r.kind === 'set' && x < 150 && y > 186));
    const want = r.kind === 'set' ? r.stars.map(at) : [];
    const dust = back(r, main).filter((_, i) => i < 40);
    const decoy = dust.filter((_, i) => i % 5 === 0);
    const got = new Set();
    let done = false;
    let pole = r.kind === 'set';
    stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div>`;
    const pic = stage.querySelector('[data-pic]');
    const key = ([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`;
    const NORTH = [60, 150, 240, 340, 430];
    const paint = (focus) => {
      const pts = [...main, ...decoy];
      const u = r.kind === 'set' && r.stars.map((s) => skyAt(s, r.stars === DIPPER ? 12.5 : 1, [0, 0], r.stars === DIPPER ? 3.2 : 5));
      const [mx, my] = u ? [0, 1].map((k) => (Math.min(...u.map((p) => p[k])) + Math.max(...u.map((p) => p[k]))) / 2) : [];
      const small = u && u.map(([x, y]) => [72 + x - mx, 240 + y - my]);
      pic.innerHTML = scene(290, 'Түнкү асман', [night(480, 290), dust.map(([x, y], i) => (i % 5 ? star(x, y, 1.6, '#c8d3f2') : '')), r.kind !== 'set' ? figure(dip, DIPPER_LINES) : '', done && r.kind === 'set' ? figure(want, r.lines, Y) : '', done && r.kind === 'pole' || r.kind === 'north' && pole ? `<g style="stroke:${Y}" stroke-dasharray="5 6">${line(...dip[5], ...r.c)}</g>` : '', done && r.kind === 'north' ? `<g style="stroke:${Y}" stroke-dasharray="5 6">${line(...r.c, r.c[0], 262)}</g>` : '',
        pts.map((p) => `<g class="hot" tabindex="0" role="button" data-k="${key(p)}" aria-label="жылдыз"><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="13" fill="transparent" stroke="${got.has(key(p)) ? Y : 'none'}"/>${star(p[0], p[1], 4.5, '#fff')}</g>`),
        small ? `<rect x="6" y="196" width="134" height="88" rx="6" fill="#18234a" stroke="#8fa3d8"/>${figure(small, r.lines)}${small.map(([x, y]) => star(x, y, 3.5)).join('')}${t(72, 212, 'үлгү', W, 14)}` : '',
        r.kind === 'north' ? `<rect x="0" y="262" width="480" height="28" fill="#1c5b3a" stroke="none"/>${NORTH.map((x) => `<g class="hot" tabindex="0" role="button" data-n="${x}" aria-label="горизонттогу багыт"><circle cx="${x}" cy="262" r="11" style="fill:${Y}" stroke="#1d2b4f"/></g>`).join('')}` : '', done && r.kind !== 'set' ? t(r.c[0] + 12, r.c[1] - 12, 'Темир казык', Y, 17, 'start') : '', done && r.kind === 'north' ? t(r.c[0], 250, 'түндүк', Y, 18) : ''], 'group');
      if (done) return;
      onPick(pic, '[data-k]', (g) => {
        const k = g.dataset.k;
        if (r.kind === 'set') {
          if (got.has(k)) return;
          if (!want.some((p) => key(p) === k)) { miss('Бул жылдыз үлгүдө жок. Үлгүнү ойлонуп буруп, асмандагы жылдыздар менен салыштыр.'); return; }
          got.add(k);
          if (got.size === want.length) { done = true; paint(); win(r.why); return; }
        } else if (k !== key(r.c)) { miss('Бул Темир казык эмес. Чөмүчтүн <b>сабына карама-каршы</b> четиндеги эки жылдыздан түз сызык соз: түбүнөн оозун көздөй, 5 аралык.'); return; } else if (r.kind === 'pole') { got.add(k); done = true; paint(); win(r.why); return; } else { got.add(k); pole = true; say('Темир казык табылды! Эми горизонттогу түндүктү бас.'); }
        paint(`[data-k="${k}"]`);
      });
      onPick(pic, '[data-n]', (g) => {
        if (!pole) { miss('Адегенде Темир казыкты тап.'); return; }
        if (+g.dataset.n !== r.c[0]) { miss('Темир казыктан горизонтко <b>тик</b> сызык түшүр.'); return; }
        done = true;
        paint();
        win(r.why);
      });
      if (focus) pic.querySelector(focus)?.focus({ preventScroll: true });
    };
    paint();
  },
};

const PLACE = [[0, 'Экватор, 0°'], [43, 'Бишкек, 43°'], [60, 'Осло, 60°'], [90, 'Түндүк уюл, 90°']];
export const lab = {
  title: 'асман түнү бою айланат',
  goal: 'Саатты жылдыр: кайсы жылдыз ордунда калат? Анан башка шаарга «учуп» бар: Темир казыктын бийиктиги эмнеге барабар?',
  model: {
    h: 280, label: 'Түндүктү караган байкоочунун асманы',
    params: [
      { k: 'h', label: 'Саат өттү', min: 0, max: 12, step: 0.5, value: 0, unit: 'с', d: 1 },
      { k: 'f', label: 'Жер', options: PLACE, value: 43 },
    ],
    draw(p) {
      const c = [240, 124], k = 2.6, hy = c[1] + p.f * k;
      const put = (s) => skyAt(s, 10 + p.h, c, k);
      const arcs = [DIPPER[0], DIPPER[6], CASSIOPEIA[4], CASSIOPEIA[1]].map((s) => { if (!p.h) return ''; const r = (90 - s[1]) * k; const a = skyAt(s, 10, c, k), b = put(s); return `<path d="M${a.map((v) => v.toFixed(1)).join(' ')} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 ${b.map((v) => v.toFixed(1)).join(' ')}" fill="none" stroke="#8fa3d8" stroke-dasharray="3 5"/>`; }).join('');
      const d = DIPPER.map(put), s = CASSIOPEIA.map(put);
      return night(480, 280) + arcs + figure(d, DIPPER_LINES) + figure(s, CASS_LINES) + [...d, ...s].map(([x, y]) => star(x, y, 4.5, '#fff')).join('') + star(c[0], c[1], 7) + t(c[0] + 14, c[1] - 8, 'Темир казык', Y, 16, 'start')
        + (hy < 280 ? box(-4, hy, 488, 300, '#1c5b3a', 0) + t(240, Math.min(272, hy + 24), 'түндүк', W, 17) + (p.f ? `<g style="stroke:${R}">${path(`M${c[0]} ${c[1] + 12} V${hy - 2}`)}</g>${t(c[0] + 10, (c[1] + hy) / 2 + 8, `${p.f}°`, '#ffb3bb', 20, 'start')}` : '') : t(240, 268, 'Темир казык төбөңдө: 90°', W, 17));
    },
    out: (p) => [['Темир казыктын бийиктиги', `${p.f}°`], ['Асман бурулду', `${p.h * 15}°`]],
    note: (p) => (p.f === 0 ? 'Экватордо Темир казык так горизонтто турат, топ жылдыздардын баары чыгып, батат.' : p.f === 43 ? 'Бишкекте Жетиген эч качан толук батпайт: аны жыл бою көрөсүң. Асман бир суткада бир айланат: <b>саатына 15°</b>, анткени Жер айланат.' : 'Темир казыктын горизонттон бийиктиги ошол жердин <b>географиялык кеңдигине</b> барабар.') + ' Чийме жалпакташтырылган.',
  },
  tasks: [
    { num: 'Асман 6 саатта канча градуска бурулат?', a: 90, u: '°', h: 'Саатты 6га кой.', e: '15° · 6 = 90°.' },
    { num: 'Деңизчи Темир казыкты горизонттон 60° бийиктикте көрдү. Ал кайсы түндүк кеңдикте?', a: 60, u: '°', h: 'Осло шаарын тандап кара.', e: 'Бийиктик кеңдикке барабар: 60°.' },
  ],
};
