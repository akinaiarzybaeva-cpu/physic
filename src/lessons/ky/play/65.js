/* 65-сабак. Оюн: Жерден Марска карап, анын «илмегин» ай сайын чийүү. Тажрыйба: бир эле кыймыл Күндөн жана Жерден көрүнүшү. */
import { B, D, R, W, Y, circ, ell, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { NIGHT, night, star } from './_sky.js';

/* Күн (110, 150) чекитинде; орбиталардын радиустары чыныгы катышта (1 : 1,52), айына Жер 29,6°, Марс 15,7° жылат */
const S = [110, 150], RE = 58, RM = 88, SKY = 440;
const pos = (R0, w, m) => { const a = (w * m * Math.PI) / 180; return [S[0] + R0 * Math.cos(a), S[1] - R0 * Math.sin(a)]; };
const earth = (m) => pos(RE, 29.6, m), mars = (m) => pos(RM, 15.7, m);
/** Марс жылдыздардын кайсы бийиктигинде көрүнөт */
const seen = (m) => { const [a, b] = earth(m), [c, d] = mars(m); return b + ((d - b) * (SKY - a)) / (c - a); };
const MONTHS = [-2.6, -2, -1, 0, 1, 2, 2.6];
const STARS = Array.from({ length: 12 }, (_, i) => 26 + i * 22.5);
export const starOf = (m) => STARS.reduce((b, y, i) => (Math.abs(y - seen(m)) < Math.abs(STARS[b] - seen(m)) ? i : b), 0);

export const game = {
  title: 'Марстын илмеги',
  rule: 'Жерден Марс аркылуу <b>түз сызык</b> жүргүз: ал оң жактагы кайсы жылдызга барат? Ошол жылдызды бас. Кадам сайын эки планета тең жылат.',
  rounds: MONTHS.map((m, i) => ({ m, i })),
  play({ stage, win, miss }, r) {
    let done = false;
    stage.innerHTML = `<p class="q">${r.i + 1}-байкоо: Марс кайсы жылдыздын жанында көрүнөт?</p><div data-pic></div>`;
    const pic = stage.querySelector('[data-pic]');
    const paint = () => {
      const e = earth(r.m), m = mars(r.m);
      const past = MONTHS.slice(0, r.i + (done ? 1 : 0));
      pic.innerHTML = scene(300, 'Күн, Жер, Марс жана алыскы жылдыздар', [night(480, 300), `<g style="color:#8fa3d8">${ell(...S, RE, RE, 'none', '4 6')}${ell(...S, RM, RM, 'none', '4 6')}</g>`, circ(...S, 16, Y), done ? `<g style="color:${Y}">${line(...e, SKY, seen(r.m), '6 5')}</g>` : '', circ(...e, 10, B), circ(...m, 8, '#e58b63'), t(e[0] - 14, e[1] + 6, 'Жер', W, 15, 'end'), t(m[0] + 12, m[1] + (r.m > 0 ? -8 : 18), 'Марс', W, 15, 'start'),
        past.map((x, i) => { const y = seen(x); return circ(SKY - 34, y, 6, '#e58b63') + t(SKY - 50 - (i % 2) * 14, y + 5, i + 1, W, 14); }), past.length > 1 ? `<path d="M${past.map((x) => `${SKY - 34} ${seen(x).toFixed(1)}`).join(' L')}" style="stroke:#e58b63" fill="none" stroke-width="1.5"/>` : '',
        STARS.map((y, i) => `<g class="hot" tabindex="0" role="button" data-i="${i}" aria-label="${i + 1}-жылдыз"><rect x="${SKY - 16}" y="${y - 11}" width="52" height="22" fill="transparent" stroke="none"/>${star(SKY, y, 5, done && i === starOf(r.m) ? Y : '#fff')}${t(SKY + 22, y + 5, i + 1, W, 14)}</g>`)], 'group');
      if (!done) onPick(pic, '.hot', (g) => {
        const i = +g.dataset.i;
        if (Math.abs(STARS[i] - seen(r.m)) > 14) { miss(`Сызык ${i + 1}-жылдызга барбайт. Жердин жана Марстын борборлорун туташтырып, сызыкты оңго улант: сызгыч же кагаздын чети жардам берет.`); return; }
        done = true;
        paint();
        win(r.i < 3 ? 'Марс жылдыздардын арасында жылып баратат.' : r.i < 4 ? 'Байкадыңбы: Марс <b>артка</b> жыла баштады!' : r.i < 5 ? 'Жер Марсты ички жол менен кууп өтүп жатат, ошондуктан ал артка кеткендей көрүнөт.' : r.i < 6 ? 'Марс кайра мурунку багытына бурулду.' : 'Илмек бүттү! Марс чындыгында бир да жолу артка жүргөн жок. Коперник муну ушинтип жөнөкөй түшүндүргөн.');
      });
    };
    paint();
  },
};

/* Радиусу (а.б.) жана мезгили (жыл) */
const PL = [['Чолпон', 0.723, 0.615, '#f0cf8a'], ['Марс', 1.524, 1.881, '#e58b63'], ['Юпитер', 5.203, 11.86, '#e7b98c']];
const at = (r, T, y) => [r * Math.cos((2 * Math.PI * y) / T), -r * Math.sin((2 * Math.PI * y) / T)];
export const lab = {
  title: 'бир кыймыл, эки көз караш',
  goal: 'Адегенде Күндүн, анан Жердин көз карашын танда. Планетанын жолу кайсынысында жөнөкөй?',
  model: {
    h: 300, live: true, label: 'Планетанын жолу',
    params: [
      { k: 'v', label: 'Борбордо', options: [[0, 'Күн (Коперник)'], [1, 'Жер (Птолемей)']], value: 0 },
      { k: 'i', label: 'Планета', options: PL.map(([n], i) => [i, n]), value: 1 },
      { k: 'y', label: 'Убакыт', min: 1, max: 12, value: 4, unit: 'жыл' },
    ],
    draw(p, time) {
      const [n, r, T, c] = PL[p.i];
      const k = 132 / (p.v ? r + 1 : Math.max(1, r));
      const to = ([x, y]) => [240 + x * k, 150 + y * k];
      const me = (y) => { const a = at(r, T, y), e = at(1, 1, y); return to(p.v ? [a[0] - e[0], a[1] - e[1]] : a); };
      const other = (y) => { const e = at(1, 1, y); return to(p.v ? [-e[0], -e[1]] : e); }; // Жер же Күн
      const N = Math.round(p.y * 60);
      const way = (f) => `M${Array.from({ length: N + 1 }, (_, i) => f((i * p.y) / N).map((v) => v.toFixed(1)).join(' ')).join(' L')}`;
      const now = (time * 0.35) % p.y;
      return night(480, 300) + `<g stroke-width="1.6">${path(way(me), 'none', c)}${path(way(other), 'none', p.v ? Y : B)}</g>` + circ(240, 150, 10, p.v ? B : Y) + circ(...other(now), 7, p.v ? Y : B) + circ(...me(now), 7, c) + t(240, 176, p.v ? 'Жер' : 'Күн', W, 15) + t(12, 24, `${n}: ${num(now, 1)} жыл`, W, 16, 'start') + row(5, (i) => star([30, 450, 440, 24, 60][i], [270, 280, 40, 120, 200][i], 1.6, NIGHT === '#26345c' ? '#fff' : D));
    },
    out: (p) => [['Жолдун формасы', p.v ? 'илмектүү ийри' : 'тегерекке жакын'], [`${PL[p.i][0]}: Күндү айланышы`, `${num(PL[p.i][2], 2)} жыл`]],
    note: (p) => (p.v ? 'Жерден караганда планета илмек чийет. Птолемей муну түшүндүрүү үчүн тегеректерге тегерек кошкон. Байкоо туура, бирок сүрөттөө татаал.' : 'Күндү борборго койсок, ар бир планетанын жолу жөнөкөй. <b>Экөө тең бир эле кыймыл</b>, бирок экинчиси себебин — Күндүн тартуусун — көрсөтөт.') + ' Орбиталар тегерек деп алынды.',
  },
  tasks: [
    { sort: 'Бул көз караш кимдики?', g: { 'Геоборбордук': ['борбордо Жер', 'планета илмек чийет'], 'Гелиоборбордук': ['борбордо Күн', 'жолдор тегерекке жакын'] }, h: '«Борбордо» тандоосун алмаштырып көр.' },
    { num: 'Марс Күндү канча Жер жылында айланат? (жүздөн бирге чейин)', a: 1.88, u: 'жыл', h: 'Моделдин көрсөткүчүн оку.', e: '1,88 жыл ≈ 687 сутка.' },
  ],
};
