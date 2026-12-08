/* 56-сабак (кайталоо). Оюн: сынагыч менен үзүлгөн жерди аз текшерүүдө табуу. Тажрыйба: үйдүн электр тармагы жана автомат. */
import { B, C, D, G, P, R, W, Y, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { bulb } from './_kit.js';
import { num } from '../../../core/board.js';

const PART = ['зым', 'ачкыч', 'лампа', 'сактагыч', 'зым', 'мотор', 'коңгуроо', 'зым'];
/* n — бөлүктөрдүн саны, tries — сынагычтын батареясы жеткен текшерүүлөр. Жарымынан бөлүп издесе, дайыма жетет */
const ROUNDS = () => [4, 8, 8].map((n, i) => ({ n, tries: [2, 3, 3][i], bad: Math.floor(Math.random() * n) }));

export const game = {
  title: 'Үзүлгөн жерди тап',
  rule: 'Чынжырдын бир бөлүгү үзүк. <b>Эки чекитти</b> бассаң, сынагыч алардын ортосу ток өткөрөрүн көрсөтөт. Текшерүүлөрдүн саны чектелүү! Табылганда бузук <b>бөлүктү</b> бас.',
  rounds: ROUNDS,
  play({ stage, win, miss, say }, r) {
    const w = 448 / r.n;
    const X = (i) => 16 + i * w;
    let left = r.tries;
    let first = null;
    let last = null; // [a, b, өтөбү]
    stage.innerHTML = '<p class="q"></p><div data-pic></div>';
    const pic = stage.querySelector('[data-pic]');
    const icon = (i) => { const x = X(i) + w / 2; const k = PART[i]; return k === 'лампа' ? bulb(x, 110, 0, 13) : k === 'зым' ? '' : k === 'ачкыч' ? box(x - 14, 98, 28, 24, G, 3) + line(x - 9, 110, x + 9, 110) : k === 'сактагыч' ? box(x - 15, 101, 30, 18, W, 3) : circ(x, 110, 14, k === 'мотор' ? B : P) + t(x, 116, k[0].toUpperCase(), D, 16); };
    const paint = (focus, done) => {
      stage.querySelector('.q').innerHTML = `Калган текшерүү: <b>${left}</b>. Бөлүктөр: ${r.n}.`;
      pic.innerHTML = scene(220, 'Үзүк чынжыр жана сынагыч', [line(16, 110, 464, 110), row(r.n, (i) => `<g class="hot" tabindex="0" role="button" data-p="${i}" aria-label="${i + 1}-бөлүк, ${PART[i]}: бузук деп белгилөө">${box(X(i) + 12, 88, w - 24, 44, done && i === r.bad ? P : 'transparent', 5)}${icon(i)}${t(X(i) + w / 2, i % 2 ? 172 : 154, PART[i], done && i === r.bad ? R : 'currentColor', 14.5)}</g>`), row(r.n + 1, (i) => `<g class="hot" tabindex="0" role="button" data-d="${i}" aria-label="${i + 1}-чекит">${circ(X(i), 110, 11, first === i ? R : Y)}</g>`),
        last ? path(`M${X(last[0])} 98 V44 H${(X(last[0]) + X(last[1])) / 2 - 18} M${(X(last[0]) + X(last[1])) / 2 + 18} 44 H${X(last[1])} V98`) + bulb((X(last[0]) + X(last[1])) / 2, 44, last[2] ? 1 : 0) : t(240, 48, 'эки чекитти танда', 'currentColor', 17), t(240, 208, last ? (last[2] ? 'Бул аралык бүтүн: сынагыч жанды' : 'Бул аралыкта үзүк бар: сынагыч жанбады') : '', last?.[2] ? 'var(--ok)' : R, 17)], 'group');
      onPick(pic, '[data-d]', (g) => {
        const i = +g.dataset.d;
        if (first === null) { first = i; last = null; paint(`[data-d="${i}"]`); return; }
        if (first === i) { first = null; paint(`[data-d="${i}"]`); return; }
        if (!left) { first = null; left = r.tries; paint(`[data-d="${i}"]`); miss('Сынагычтын батареясы түгөндү, жаңысын койдук. Чынжырды ар дайым <b>жарымынан</b> бөлүп текшер.'); return; }
        const [a, b] = [Math.min(first, i), Math.max(first, i)];
        last = [a, b, !(r.bad >= a && r.bad < b)];
        first = null;
        left--;
        say(last[2] ? 'Ток өттү: үзүк жер бул аралыкта эмес.' : 'Ток өткөн жок: үзүк жер ушул аралыкта.');
        paint(`[data-d="${i}"]`);
      });
      onPick(pic, '[data-p]', (g) => {
        if (+g.dataset.p === r.bad) { paint(null, true); win('Чынжыр калыбына келди! Жарымынан бөлүп текшерсең, 8 бөлүккө 3 текшерүү жетет: 8 → 4 → 2 → 1.'); } else miss('Бул бөлүк бүтүн экен. Божомолдобой, сынагычты колдон.');
      });
      if (focus) pic.querySelector(focus)?.focus({ preventScroll: true });
    };
    paint();
  },
};

/* Болжолдуу токтор, 220 В тармакта */
const ITEMS = [['Чайнек', 9], ['Үтүк', 10], ['Кир жуугуч', 8], ['Муздаткыч', 1], ['Сыналгы', 0.5]];
const total = (m) => ITEMS.reduce((s, [, a], i) => s + (m.on[i] ? a : 0), 0);
export const lab = {
  title: 'үйдүн электр тармагы',
  goal: 'Куралдарды бирден кошуп, жалпы токту байка. Автомат качан өчүрөт жана эмнеге?',
  model: {
    h: 250, label: 'Жарыш туташкан тиричилик куралдары жана автомат',
    params: [{ k: 'f', label: 'Автомат', options: [[10, '10 А'], [16, '16 А'], [25, '25 А']], value: 16 }],
    mem: () => ({ on: [false, false, false, false, false] }),
    actions: ITEMS.map(([n], i) => ({ label: (m) => `${m.on[i] ? '●' : '○'} ${n}`, run: (p, m) => { m.on[i] = !m.on[i]; } })),
    draw(p, time, m) {
      const I = total(m), off = I > p.f;
      return box(14, 40, 84, 60, off ? P : G, 6) + t(56, 66, off ? 'өчтү' : 'автомат', D, 16) + t(56, 88, `${p.f} А`, D, 18) + path('M98 70 H452') + ITEMS.map(([n, a], i) => { const x = 130 + i * 76, go = m.on[i] && !off; return circ(x, 70, 4, 'currentColor') + line(x, 70, x, 112) + (m.on[i] ? line(x, 112, x, 134) : line(x, 134, x + 14, 116)) + `${box(x - 34, 134, 68, 44, go ? Y : C, 6)}${t(x, 162, `${num(a, 1)} А`, go ? D : 'currentColor', 17)}${t(x, i % 2 ? 216 : 198, n, 'currentColor', 14.5)}`; }).join('') + t(56, 124, '220 В', R, 17) + t(290, 36, `жалпы ток: ${off ? 0 : num(I, 1)} А`, off ? R : 'currentColor', 19);
    },
    out: (p, time, m) => [['Куралдардын тогу', `${num(total(m), 1)} А`], ['Автомат', total(m) > p.f ? 'өчүрдү' : 'кошулган']],
    note: (p, m) => (total(m) > p.f ? 'Ток чектен ашты, автомат чынжырды үздү: болбосо зым ысып, <b>өрт</b> чыгышы мүмкүн. Бир куралды өчүр.' : 'Жарыш туташкан куралдардын токтору <b>кошулат</b>. Автоматты чоңуна алмаштыруу — чечим эмес: зым ошол токко ылайыкталышы керек.'),
  },
  tasks: [
    { num: 'Чайнек, муздаткыч жана сыналгы иштеп турат. Жалпы ток канча?', a: 10.5, u: 'А', h: 'Үчөөнү моделде кош.', e: '9 + 1 + 0,5 = 10,5 А.' },
    { sort: 'Автомат 16 А. Бул жупту чогуу кошсо болобу?', g: { 'Болот': ['чайнек + муздаткыч', 'үтүк + сыналгы'], 'Болбойт': ['чайнек + үтүк', 'чайнек + кир жуугуч'] }, h: 'Токторун кошуп, 16 менен салыштыр.' },
  ],
};
