/* Күн системасы: планеталарды орбиталарга жайгаштыруу. */
import { t } from '../core/i18n.js';
import { mountBoard, num, txt } from '../core/board.js';
import { PLANETS } from '../data/planets.js';

const MIX = [4, 1, 6, 3, 0, 7, 2, 5]; // текчедеги ирети

export const planets = {
  goal: t('Планеталардын Күндөн эсептегендеги иретин жана айлануу мезгилдерин үйрөнөсүң.'),
  steps: [t('Планетаны орбитага сүйрө. 1 — Күнгө эң жакын орбита.'), t('Планетанын аралыгын жана жылынын узундугун оку.'), t('Сегиз планетаны тең туура жайгаштыр.')],
  mount(box, res) {
    const tokens = MIX.map((i) => ({ id: String(i), i, name: PLANETS[i].name, svg: `<circle r="${PLANETS[i].r}" fill="${PLANETS[i].c}" stroke="#1d2b4f" stroke-width="2"/>${i === 5 ? '<ellipse rx="25" ry="7" fill="none" stroke="#b8935a" stroke-width="4"/>' : ''}<circle r="25" fill="transparent"/>` }));
    const x = (k) => 92 + k * 51;
    const home = (j) => [62 + (j % 4) * 118, 282 + Math.floor(j / 4) * 72];
    const b = mountBoard(box, {
      h: 410, label: t('Күн системасынын орбиталары'), tokens,
      home: (k, j) => home(j),
      zones: PLANETS.map((_, i) => ({ id: 'o' + i, x: x(i) - 25, y: 0, w: 51, h: 250, max: 1 })),
      place: (z) => [x(+z.slice(1)), 120],
      draw: (at) => `<circle cx="-30" cy="120" r="85" fill="#ffd84d" stroke="#e09a1a" stroke-width="3"/>${txt(24, 126, t('Күн'), 'style="fill:#1d2b4f;font-weight:700"')}${PLANETS.map((q, i) => {
        const inside = tokens.find((k) => at.get(k.id) === 'o' + i);
        return `<path d="M${x(i) - 14} 20 Q${x(i) + 14} 120 ${x(i) - 14} 220" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="2" stroke-dasharray="5 5"/>${txt(x(i) - 10, 243, inside ? (inside.i === i ? '✓' : '✗') : i + 1, inside ? `style="font-weight:700;fill:var(--${inside.i === i ? 'ok' : 'red'})"` : '')}`;
      }).join('')}${tokens.map((k, j) => (at.has(k.id) ? '' : txt(home(j)[0], home(j)[1] + 37, k.name, 'style="font-size:15px"'))).join('')}`,
      onChange: (at) => {
        const last = [...at.keys()].at(-1);
        const q = last === undefined ? null : PLANETS[last];
        const n = tokens.filter((k) => at.get(k.id) === 'o' + k.i).length;
        res.innerHTML = `${q ? `<b>${q.name}:</b> ${t('Күндөн')} ${num(q.au, 2)} ${t('а.б.')}, ${t('жылы')} ${q.days < 1000 ? `${Math.round(q.days)} ${t('сутка')}` : `${num(q.days / 365.25, 1)} ${t('Жер жылы')}`}.<br>` : ''}${t('Туура коюлду')}: <b>${n} / 8</b>${n === 8 ? ` — ${t('Күн системасы чогулду!')} <a href="#sim/orbits">${t('Кыймылын көрүү')} →</a>` : ''}`;
      },
    });
    res.textContent = t('1 а.б. (астрономиялык бирдик) — Жерден Күнгө чейинки орточо аралык, болжол менен 150 млн км.');
    return b;
  },
  tasks: [
    { num: t('Жер Күндөн эсептегенде нечинчи планета?'), a: 3, u: '', h: t('Меркурий, Чолпон, …'), e: t('Меркурий, Чолпон, Жер — 3-планета.') },
    { sort: t('Жылы Жердикинен кыскабы же узунбу?'), g: { [t('Кыска')]: [PLANETS[0].name, PLANETS[1].name], [t('Узун')]: [PLANETS[3].name, PLANETS[4].name, PLANETS[7].name] }, h: t('Күнгө жакын планета тезирээк айланат.') },
  ],
};
