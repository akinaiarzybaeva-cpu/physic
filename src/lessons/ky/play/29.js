/* 29-сабак. Оюн: нерсеге аракет эткен күчтөрдүн чиймесин чогултуу. Тажрыйба: сүрүлүүнү динамометр менен өлчөө. */
import { B, D, G, P, R, W, Y, arrow, box, circ, line, path, row, t } from '../../art.js';
import { block, mountBoard, num } from '../../../core/board.js';
import { shuffle } from '../../../core/practice.js';
import { art, wrap } from './_move.js';

const NAMES = { g: 'оордук', n: 'таяныч', f: 'сүрүлүү', k: 'серпилгич', p: 'тартуу' };
const FILL = { g: P, n: B, f: '#d9a441', k: G, p: Y };
/* need — багыт → күч; more — ашыкча жазуулар; tip — ашыкча коюлса түшүндүрмө */
const ROUNDS = [
  { q: 'Китеп үстөлдө <b>тынч</b> жатат.', pic: box(195, 112, 90, 30, Y) + line(150, 143, 330, 143), need: { down: 'g', up: 'n' }, more: ['f'], tip: 'Китеп жылбайт жана аны эч ким тартпайт — сүрүлүү күчү жок.', why: 'Оордук төмөн, таяныч жогору, алар теңдешкен.' },
  { q: 'Чананы аркан менен <b>оңго</b> тартып баратабыз.', pic: path('M190 138 h100 M200 138 v-14 M280 138 v-14 M190 124 h104 q12 0 14 -12', P) + line(150, 143, 330, 143), need: { down: 'g', up: 'n', right: 'p', left: 'f' }, more: [], tip: '', why: 'Тартуу оңго, сүрүлүү кыймылга каршы — солго.' },
  { q: 'Жүк <b>пружинада</b> тынч илинип турат.', pic: path(`M240 40 ${row(8, (i) => `l${i % 2 ? -20 : 20} 7 `)} V108`) + box(212, 108, 56, 40, B) + line(200, 40, 280, 40), need: { down: 'g', up: 'k' }, more: ['n', 'f'], tip: 'Жүк эч нерсеге таянбайт жана бети менен сүрүлбөйт.', why: 'Созулган пружина жүктү жогору тартат: серпилгич күч оордук күчүн теңдейт.' },
  { q: 'Таякча урган шайба муз үстүндө <b>оңго тайгаланып, акырындап токтоп</b> баратат. Аны азыр эч ким түртпөйт.', pic: box(202, 122, 76, 20, '#9aa3b5', 8) + line(130, 143, 350, 143), need: { down: 'g', up: 'n', left: 'f' }, more: ['p'], tip: 'Шайба инерция боюнча баратат: азыр аны алдыга тарткан күч жок!', why: 'Алдыга күч жок, шайба инерция менен баратат. Сүрүлүү аны жайлатат.' },
  { q: 'Алма бактан <b>түшүп баратат</b> (абаны эске алба).', pic: circ(240, 116, 22, R) + path('M240 94 q4 -12 12 -14'), need: { down: 'g' }, more: ['n', 'f', 'k'], tip: 'Алма эч нерсеге таянбайт, тийбейт. Ага бир гана күч аракет этет.', why: 'Жалгыз күч — оордук. Ошондуктан алма ылдамдап түшөт.' },
];
const ZONES = { up: [165, 4, 150, 78], down: [165, 172, 150, 78], left: [4, 84, 150, 84], right: [326, 84, 150, 84] };
const ARROWS = { up: [240, 98, 240, 60], down: [240, 152, 240, 190], left: [190, 130, 158, 130], right: [290, 130, 322, 130] };
const SIDE = { up: 'жогору', down: 'төмөн', left: 'солго', right: 'оңго' };

export const game = {
  title: 'Күчтөрдүн чиймеси',
  rule: 'Нерсеге чындап аракет эткен күчтөрдү гана багыты боюнча жайгаштыр: сүйрөп кой же бас. <b>Ашыкча</b> күчтү текчеде калтыр.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div><button class="btn y" data-ok style="margin-top:14px">Текшерүү</button>`;
    const pic = stage.querySelector('[data-pic]');
    const ids = shuffle([...Object.values(r.need), ...r.more]);
    const b = mountBoard(pic, {
      h: 300, label: 'Нерсе жана күчтөрдүн жазуулары',
      tokens: ids.map((id) => ({ id, name: `${NAMES[id]} күчү`, svg: block(108, 34, FILL[id], NAMES[id]) })),
      home: (k, i) => [240 + (i - (ids.length - 1) / 2) * 116, 276],
      zones: Object.entries(ZONES).map(([id, [x, y, w, h]]) => ({ id, x, y, w, h, max: 1 })),
      place: (z) => { const [x, y, w] = ZONES[z]; return [x + w / 2, { up: y + 26, down: y + 54, left: y + 46, right: y + 46 }[z]]; },
      draw: (at) => art(r.pic, Object.entries(ZONES).map(([z, [x, y, w, h]]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" stroke-width="1.2" stroke-opacity=".5" stroke-dasharray="5 6"/>${[...at.values()].includes(z) ? arrow(...ARROWS[z]) : ''}`), line(10, 254, 470, 254)),
    });
    stage.querySelector('[data-ok]').onclick = () => {
      if (!b.at.size) return miss('Жок дегенде бир күчтү багытына кой.');
      const extra = [...b.at.keys()].find((id) => r.more.includes(id));
      if (extra) return miss(`«${NAMES[extra]}» бул жерде ашыкча. ${r.tip}`);
      const bad = Object.entries(r.need).find(([z, id]) => b.at.has(id) && b.at.get(id) !== z);
      if (bad) return miss(`«${NAMES[bad[1]]}» күчү ${SIDE[b.at.get(bad[1])]} багытталбайт. ${{ g: 'Жер бардыгын өзүнө тартат.', n: 'Таяныч нерсени өзүнөн түртөт.', f: 'Сүрүлүү кыймылга каршы.', k: 'Созулган пружина кайра жыйрылууга умтулат.', p: 'Арканды кайсы жакка тартабыз?' }[bad[1]]}`);
      const left = Object.values(r.need).filter((id) => !b.at.has(id)).length;
      if (left) return miss(`Дагы ${left} күч жетишпейт. Нерсе эмнеге тийип турат? Аны эмне тартат?`);
      pic.inert = true;
      return win(r.why);
    };
  },
};

const g = 10;
const FACES = [['муз', 0.1, '#cfe8fb'], ['тактай', 0.3, '#d9a441'], ['килем', 0.5, '#e58f9b']];
const drag = (p) => { const N = p.m * g, top = FACES[p.s][1] * N; return { N, top, f: Math.min(p.F, top), go: p.F >= top && p.F > 0, a: Math.max(0, p.F - top) / p.m }; };

export const lab = {
  title: 'сүрүлүүнү динамометр менен өлчөө',
  goal: 'Жыгач кесегин динамометр менен тарт. Күчтү акырын көбөйт: кесек качан козголот? Бетти жана массаны алмаштырып, салыштыр.',
  model: {
    h: 220, live: true, label: 'Динамометр менен тартылган жыгач кесеги',
    params: [
      { k: 'F', label: 'Тартуу күчү', min: 0, max: 25, step: 0.5, value: 3, unit: 'Н' },
      { k: 'm', label: 'Масса', min: 1, max: 5, value: 2, unit: 'кг' },
      { k: 's', label: 'Бет', options: FACES.map(([n], i) => [i, n]), value: 1 },
    ],
    mem: () => ({ last: 0, x: 0 }),
    draw(p, time, m) {
      const o = drag(p);
      if (o.go) m.x += (time - m.last) * (30 + o.a * 40);
      m.last = time;
      return box(0, 150, 480, 24, FACES[p.s][2], 0) + row(13, (i) => `<path d="M${wrap(i * 40 - m.x, 520) - 20} 174 l10 -24" stroke="${D}" stroke-opacity=".5"/>`)
        + box(130, 96, 110, 54, Y) + row(p.m - 1, (i) => box(148 + (i % 2) * 38, 78 - Math.floor(i / 2) * 18, 36, 18, '#9aa3b5', 2)) + t(185, 130, `${p.m} кг`, D, 18)
        + line(240, 122, 262 + p.F, 122) + box(262 + p.F, 106, 150, 32, W) + row(6, (i) => `<line x1="${274 + p.F + i * 25}" x2="${274 + p.F + i * 25}" y1="106" y2="115" stroke="${D}"/>`) + `<line x1="${274 + p.F + p.F * 5}" x2="${274 + p.F + p.F * 5}" y1="108" y2="136" stroke="#c8102e" stroke-width="4"/>` + t(337 + p.F, 98, `${num(p.F)} Н`, 'currentColor', 17)
        + (o.f ? arrow(130, 140, 118 - o.f * 4, 140, '#2f6fd6') + t(60, 118, 'сүрүлүү', 'currentColor', 15) : '') + t(240, 30, !o.go ? 'кесек тынч турат' : o.a ? 'кесек ылдамдап жылат' : 'кесек бир калыпта жылат', R, 19) + t(240, 204, FACES[p.s][0], 'currentColor', 16);
    },
    out: (p) => { const o = drag(p); return [['Тартуу күчү', `${num(p.F)} Н`], ['Сүрүлүү күчү', `${num(o.f)} Н`], ['Таяныч күчү', `${o.N} Н`]]; },
    note: (p) => { const o = drag(p); return (!o.go ? 'Кесек жылбайт: сүрүлүү тартуу күчүнө <b>барабар</b>. Тартуу өссө, сүрүлүү да өсөт, бирок анын чеги бар.' : o.a ? 'Тартуу күчү сүрүлүүнүн чегинен ашты — кесек ылдамдайт.' : 'Чегине жетти: тартуу = сүрүлүү, кесек бир калыпта жылат. Ушул учурда динамометр сүрүлүүнү көрсөтөт.') + ' <small>g ≈ 10 Н/кг.</small>'; },
  },
  tasks: [
    { num: 'Тактай, масса 2 кг, тартуу күчү 4 Н. Сүрүлүү күчү канча?', a: 4, u: 'Н', h: 'Кесек жылдыбы? Жылбаса, күчтөр теңдешкен.', e: 'Кесек тынч, демек сүрүлүү тартууга барабар: 4 Н.' },
    { num: 'Тактайда массасы 2 кг кесек бир калыпта жылышы үчүн канча күч керек?', a: 6, u: 'Н', h: 'Күчтү 0,5 Н дон көбөйтүп, «бир калыпта» деген жазууну күт.', e: 'Сүрүлүүнүн чеги 6 Н.' },
    { num: 'Массаны 4 кг кылсаң, ошол эле тактайда канча күч керек?', a: 12, u: 'Н', h: 'Массасы 2 эсе чоң — беттер катуураак басылат.', e: 'Сүрүлүү да 2 эсе чоңойду: 12 Н.' },
  ],
};
