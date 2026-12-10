/* 51-сабак. Оюн: батареядан лампага чейин өткөргүчтөрдөн жол салуу. Тажрыйба: суунун өткөрүмдүүлүгү жана туз. */
import { B, C, D, P, R, Y, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { OK, bulb, onOk, panel } from './_kit.js';

/* Материалдар: [кыскача аты, өткөрөбү, түсү] */
const M = {
  ж: ['жез', 1, '#e08a4f'], т: ['темир', 1, '#9aa3b5'], а: ['алю-миний', 1, '#cfd8e6'], г: ['графит', 1, '#6b7280'], с: ['туздуу суу', 1, '#8fc1ee'], к: ['күмүш', 1, '#eef1f5'],
  р: ['резина', 0, '#f5a3ad'], п: ['пласт-масса', 0, '#93d3a2'], й: ['айнек', 0, '#cfe8fb'], ы: ['кургак жыгач', 0, '#d9a441'], ф: ['фарфор', 0, '#ffffff'], б: ['кагаз', 0, '#f3ead0'],
};
/* Торчо 5 × 4. Жол сол жактын каалаган клеткасынан эмес, s сабынан башталып, e сабында бүтөт */
const ROUNDS = [
  { map: ['рпйыб', 'жтагй', 'ырбжт', 'фпйрб'], s: 1, e: 2 },
  { map: ['пжгтр', 'йсрап', 'жтбкс', 'рпфйс'], s: 2, e: 2 },
  { map: ['жтйрф', 'пгсыб', 'рпжйт', 'ыфтак'], s: 0, e: 3 },
];
const CW = 76, CH = 54, X0 = 50, Y0 = 8;

export const game = {
  title: 'Токко жол сал',
  rule: 'Батареядан лампага чейин клеткадан клеткага өтүп, <b>өткөргүчтөрдү</b> гана бас. Кошуна клетка гана болот (капталынан же астынан). Акыркы клетканы бассаң, ал жолдон чыгат.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    const way = [];
    const at = (c, l) => M[r.map[l][c]];
    const pic = panel(stage, 'Батареядан лампага чейин туюк жол керек. Изолятор коюлган жерден ток өтпөйт.', OK('Ачкычты туюктоо'));
    const yOf = (l) => Y0 + l * CH + CH / 2;
    const paint = (on, focus) => {
      pic.innerHTML = scene(286, 'Материалдардын торчосу', [line(20, yOf(r.s), X0, yOf(r.s)), box(4, yOf(r.s) - 22, 22, 44, Y, 3), t(15, yOf(r.s) + 6, '+', D, 18), line(X0 + 5 * CW, yOf(r.e), 442, yOf(r.e)), bulb(456, yOf(r.e), on ? 1 : 0, 14), path(`M456 ${yOf(r.e) + 16} V272 H15 V${yOf(r.s) + 22}`),
        r.map.map((s, l) => [...s].map((k, c) => {
          const i = way.findIndex(([a, b]) => a === c && b === l);
          const words = M[k][0].split(/-| /);
          const x = X0 + c * CW, y = Y0 + l * CH;
          return `<g class="hot" tabindex="0" role="button" data-c="${c}" data-l="${l}" aria-label="${M[k][0].replace('-', '')}${i >= 0 ? `, жолдо ${i + 1}` : ''}">${box(x + 2, y + 2, CW - 4, CH - 4, M[k][2], 6)}${words.map((w, j) => t(x + CW / 2, y + 32 + (j - (words.length - 1) / 2) * 17, w + (words.length > 1 && !j && M[k][0].includes('-') ? '-' : ''), k === 'г' ? '#fff' : D, 14.5)).join('')}${i >= 0 ? `<rect x="${x + 4}" y="${y + 4}" width="${CW - 8}" height="${CH - 8}" rx="5" fill="none" style="stroke:${R}" stroke-width="5"/>` : ''}</g>`;
        }))], 'group');
      onPick(pic, '.hot', (g) => {
        const c = +g.dataset.c, l = +g.dataset.l;
        const last = way.at(-1);
        if (last && last[0] === c && last[1] === l) way.pop();
        else if (way.some(([a, b]) => a === c && b === l)) return;
        else if (last ? Math.abs(last[0] - c) + Math.abs(last[1] - l) !== 1 : c !== 0 || l !== r.s) { miss(last ? 'Акыркы клеткага жанаша турган клетканы бас.' : 'Жолду батареяга тийип турган клеткадан башта.'); return; } else way.push([c, l]);
        paint(false, [c, l]);
      });
      if (focus) pic.querySelector(`[data-c="${focus[0]}"][data-l="${focus[1]}"]`).focus({ preventScroll: true });
    };
    onOk(stage, () => {
      const bad = way.find(([c, l]) => !at(c, l)[1]);
      if (bad) return miss(`«${at(...bad)[0].replace('-', '')}» — изолятор, анда эркин заряддар дээрлик жок. Ток ушул жерде токтойт.`);
      const last = way.at(-1);
      if (!last || last[0] !== 4 || last[1] !== r.e) return miss('Жол лампага жете элек: чынжыр үзүк.');
      paint(true);
      return win(`Лампа күйдү! Жолуң: ${way.map((p) => at(...p)[0].replace('-', '')).join(' → ')}. Металлдарда жана графитте эркин электрондор, туздуу сууда иондор жылат.`);
    });
    paint(false);
  },
};

const WATER = [['дистилденген суу', 0], ['чорго суусу', 0.5]];
/* Эритменин өткөрүмдүүлүгү тузга болжол менен пропорциялуу — шарттуу бирдик */
const cur = (p) => Math.min(60, (WATER[p.w][1] + p.s * 1.1) * 10);
export const lab = {
  title: 'суу ток өткөрөбү?',
  goal: 'Стаканга эки электрод салынган. Таза сууга туз кошуп, лампанын жарыгын байка. Токту суунун өзү өткөрөбү же андагы иондорбу?',
  model: {
    h: 240, live: true, label: 'Суудагы электроддор, батарея жана лампа',
    params: [
      { k: 'w', label: 'Суу', options: WATER.map(([n], i) => [i, n]), value: 0 },
      { k: 's', label: 'Туз', min: 0, max: 5, step: 0.5, value: 0, unit: 'г' },
    ],
    draw(p, time) {
      const I = cur(p), k = I / 60;
      const n = Math.round(p.s * 4 + WATER[p.w][1] * 2);
      const ion = row(n, (i) => { const s = i % 2 ? 1 : -1; const x = ((((i * 47 + s * time * 18) % 150) + 150) % 150); return circ(166 + x, 130 + ((i * 29) % 70), 8, s > 0 ? B : P) + t(166 + x, 135 + ((i * 29) % 70), s > 0 ? '−' : '+', D, 15); });
      return path('M140 90 V224 H340 V90') + box(143, 112, 194, 110, '#bfe0f7', 2) + ion + box(152, 70, 10, 130, '#6b7280', 2) + box(318, 70, 10, 130, '#6b7280', 2) + path('M157 70 V30 H225 M251 30 H290 M324 30 V30 H323 V70') + line(225, 14, 225, 46) + line(251, 22, 251, 38) + t(214, 18, '−', R, 20, 'end') + t(262, 18, '+', R, 20, 'start') + bulb(307, 30, k, 17) + t(392, 120, p.s ? `туз: ${num(p.s)} г` : 'туз жок', 'currentColor', 16) + t(74, 120, WATER[p.w][0].split(' ')[0], 'currentColor', 16) + t(74, 140, 'суу', 'currentColor', 16);
    },
    out: (p) => [['Ток күчү', `${num(cur(p))} мА`], ['Лампа', cur(p) < 2 ? 'күйбөйт' : cur(p) < 25 ? 'араң жанат' : 'жарык']],
    note: (p) => (!p.s && !p.w ? 'Дистилденген сууда иондор өтө аз — ал дээрлик ток өткөрбөйт.' : 'Туз сууда иондорго ажырайт, алар токту ташыйт. <b>Чорго суусунда да</b> иондор бар: суу колуң менен электр куралдарга тийбе! Сандар шарттуу.'),
  },
  tasks: [
    { num: 'Дистилденген сууга 2 г туз салынды. Ток күчү канча миллиампер?', a: 22, u: 'мА', h: 'Моделге коюп, көрсөтүүнү оку.', e: 'Моделде 22 мА: иондор пайда болду.' },
    { sort: 'Токту кайсы бөлүкчөлөр ташыйт?', g: { 'Электрондор': ['жез зымда', 'темир мыкта'], 'Иондор': ['туздуу сууда', 'чорго суусунда'] }, h: 'Металлда эркин электрондор, эритмеде иондор бар.' },
  ],
};
