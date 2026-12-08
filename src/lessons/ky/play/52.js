/* 52-сабак. Оюн: зымдардын бөлүктөрүн буруп, чынжырды туюктоо. Тажрыйба: эки лампа, эки ачкыч — ырааттуу жана жарыш туташтыруу. */
import { D, R, box, circ, line, path, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { OK, bulb, onOk, panel } from './_kit.js';

/* Бөлүктүн уюлдары: 0 — жогору, 1 — оң, 2 — төмөн, 3 — сол. I — түз зым, L — бурулуш, B — батарея, X — лампа, K — ачкыч (түз), . — бош */
const ENDS = { I: [0, 2], L: [0, 1], B: [0, 2], X: [0, 2], K: [0, 2] };
/* map — туюк чынжырдын бөлүктөрү, rot — башталыш бурулуштары (0…3) */
const ROUNDS = [
  { map: ['LBL', 'I.K', 'LXL'], rot: ['000', '1.1', '000'] },
  { map: ['LBIL', 'K..I', 'LXIL'], rot: ['2010', '1..0', '1100'] },
  { map: ['LBL.', 'I.LL', 'X..I', 'LKIL'], rot: ['100.', '1.03', '1..1', '2010'] },
];
const S = 76;
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const part = (k) => ({
  I: line(0, -38, 0, 38), L: path('M0 -38 V0 H38'),
  B: line(0, -38, 0, -6) + line(0, 6, 0, 38) + line(-18, -6, 18, -6) + line(-9, 6, 9, 6),
  K: line(0, -38, 0, -14) + line(0, 14, 0, 38) + circ(0, -14, 4) + circ(0, 14, 4) + line(0, -12, 0, 12),
})[k];
/** Чынжыр туюкпу: ар бир бөлүктүн эки учу тең кошунасынын учу менен туташканбы. Үзүк клетканы же null кайтарат. */
export const gap = (map, rot) => {
  for (let l = 0; l < map.length; l++) for (let c = 0; c < map[l].length; c++) {
    const k = map[l][c];
    if (k === '.') continue;
    for (const e of ENDS[k]) {
      const d = (e + rot[l][c]) % 4;
      const [x, y] = [c + DIR[d][0], l + DIR[d][1]];
      const o = map[y]?.[x];
      if (!o || o === '.' || !ENDS[o].some((z) => (z + rot[y][x]) % 4 === (d + 2) % 4)) return [c, l];
    }
  }
  return null;
};

export const game = {
  title: 'Чынжырды туюкта',
  rule: 'Ар бир бөлүктү бассаң, ал 90° бурулат. Бардык учтарды туташтырып, <b>туюк чынжыр</b> түз. Схеманын белгилерин тааныдыңбы: батарея, лампа, ачкыч?',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const rot = r.rot.map((s) => [...s].map((x) => +x || 0));
    const w = r.map[0].length, h = r.map.length;
    const x0 = 240 - (w * S) / 2;
    const pic = panel(stage, 'Лампа күйүшү үчүн чынжыр бир да жеринен үзүлбөшү керек.', OK('Токту кошуу'));
    const paint = (on, focus, bad) => {
      pic.innerHTML = scene(h * S + 16, 'Чынжырдын бөлүктөрү', [r.map.map((s, l) => [...s].map((k, c) => {
        if (k === '.') return '';
        const x = x0 + c * S + S / 2, y = 8 + l * S + S / 2;
        const name = { I: 'зым', L: 'бурулган зым', B: 'батарея', X: 'лампа', K: 'ачкыч' }[k];
        return `<g class="hot" tabindex="0" role="button" data-c="${c}" data-l="${l}" aria-label="${name}, ${rot[l][c] * 90} градус">${box(x - 37, y - 37, 74, 74, 'var(--card)', 6)}${bad && bad[0] === c && bad[1] === l ? `<rect x="${x - 34}" y="${y - 34}" width="68" height="68" rx="5" style="stroke:${R}" stroke-width="4"/>` : ''}<g stroke-width="4" ${on ? 'style="color:var(--ok)"' : ''} transform="translate(${x} ${y}) rotate(${rot[l][c] * 90})">${k === 'X' ? line(0, -38, 0, -17) + line(0, 17, 0, 38) : part(k)}</g>${k === 'X' ? bulb(x, y, on ? 1 : 0, 17) : ''}</g>`;
      }))], 'group');
      onPick(pic, '.hot', (g) => { const c = +g.dataset.c, l = +g.dataset.l; rot[l][c] = (rot[l][c] + 1) % 4; paint(false, [c, l]); });
      if (focus) pic.querySelector(`[data-c="${focus[0]}"][data-l="${focus[1]}"]`).focus({ preventScroll: true });
    };
    onOk(stage, () => {
      const bad = gap(r.map, rot);
      if (bad) { paint(false, null, bad); return miss('Кызыл рамкадагы бөлүктүн бир учу бош калган. Ток үзүк чынжырдан өтпөйт.'); }
      paint(true);
      return win('Чынжыр туюк: ток батареядан чыгып, лампа менен ачкыч аркылуу кайра батареяга келет.');
    });
    paint(false);
  },
};

const MODE = [[0, 'ырааттуу'], [1, 'жарыш']];
/* Бирдей лампалар: ырааттууда ар бирине булактын жарымы, жарышта — толугу */
const light = (p, m) => (p.s ? [m.a ? 1 : 0, m.b ? 1 : 0] : m.a && m.b ? [0.35, 0.35] : [0, 0]);
export const lab = {
  title: 'эки лампа, эки ачкыч',
  goal: 'Лампаларды эки жол менен туташтыр. Бир ачкычты ачсаң, экинчи лампа эмне болот? Үйдөгү лампалар кайсынысына окшош?',
  model: {
    h: 250, label: 'Эки лампасы жана эки ачкычы бар чынжыр',
    params: [{ k: 's', label: 'Туташуу', options: MODE, value: 0 }],
    mem: () => ({ a: true, b: true }),
    actions: [
      { label: (m) => `K₁: ${m.a ? 'туюк' : 'ачык'}`, run: (p, m) => { m.a = !m.a; } },
      { label: (m) => `K₂: ${m.b ? 'туюк' : 'ачык'}`, run: (p, m) => { m.b = !m.b; } },
    ],
    draw(p, time, m) {
      const [x, y] = light(p, m);
      const key = (kx, ky, on, n) => circ(kx - 18, ky, 4) + circ(kx + 18, ky, 4) + (on ? line(kx - 15, ky - 2, kx + 15, ky - 2) : line(kx - 15, ky - 3, kx + 12, ky - 22)) + t(kx, ky + 26, n, 'currentColor', 17);
      const bat = (bx, by) => line(bx - 6, by - 20, bx - 6, by + 20) + line(bx + 6, by - 10, bx + 6, by + 10) + t(bx - 18, by - 12, '+', R, 18) + t(bx + 20, by - 12, '−', R, 18);
      return p.s === 0
        ? path('M234 40 H60 V200 H92 M128 200 H163 M197 200 H252 M288 200 H333 M367 200 H420 V40 H246') + bat(240, 40) + key(110, 200, m.a, 'K₁') + bulb(180, 200, x) + key(270, 200, m.b, 'K₂') + bulb(350, 200, y) + t(180, 170, 'Л₁', 'currentColor', 17) + t(350, 166, 'Л₂', 'currentColor', 17)
        : path('M234 40 H60 V200 H142 M178 200 H283 M317 200 H420 V40 H246 M60 120 H142 M178 120 H283 M317 120 H420') + circ(60, 120, 4, 'currentColor') + circ(420, 120, 4, 'currentColor') + bat(240, 40) + key(160, 120, m.a, 'K₁') + bulb(300, 120, x) + key(160, 200, m.b, 'K₂') + bulb(300, 200, y) + t(340, 106, 'Л₁', 'currentColor', 17) + t(340, 186, 'Л₂', 'currentColor', 17);
    },
    out: (p, time, m) => light(p, m).map((v, i) => [`${i + 1}-лампа`, v === 1 ? 'жарык' : v ? 'күңүрт' : 'өчүк']),
    note: (p) => (p.s ? 'Жарыш туташтырганда ар бир лампанын өз жолу бар: бири өчсө да, экинчиси күйө берет. Үйдөгү куралдар ушундай туташат.' : 'Ырааттуу чынжырда жол жалгыз: каалаган бир жери үзүлсө, <b>баары</b> өчөт. Лампалар булакты бөлүшүп, күңүртүрөөк күйөт.'),
  },
  tasks: [
    { sort: 'K₁ ачык, K₂ туюк. Экинчи лампа (Л₂) күйөбү?', g: { 'Күйөт': ['жарыш туташканда'], 'Күйбөйт': ['ырааттуу туташканда'] }, h: 'Эки туташууну тең моделде сынап көр.' },
    { num: 'Ырааттуу чынжырда 5 лампа бар, бири күйүп кетти. Канча лампа жанып калат?', a: 0, u: 'лампа', h: 'Жол жалгыз эле.', e: 'Чынжыр үзүлдү: баары өчөт.' },
  ],
};
