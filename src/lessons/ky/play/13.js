/* 13-сабак. Оюн: атомдордон молекула чогултуу. Тажрыйба: бөлүкчөлөрдүн кыймылы жана диффузия. */
import { B, P, R, line, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';
import { ATOMS, MOLS, atom, molecule } from './_mol.js';

const ROUNDS = [
  [MOLS.O2, 'Дем алганда керек болгон газ.', 'Кичине 2 саны бир молекулада кычкылтектин эки атому бар экенин айтат.'],
  [MOLS.H2O, 'Турмуштагы эң тааныш суюктук.', 'Суутектин 2 атому жана кычкылтектин 1 атому: формулада 1 саны жазылбайт.'],
  [MOLS.CO2, 'Биз дем чыгарганда бул газ көбөйөт, өсүмдүктөр аны сиңирет.', 'Көмүртектин 1 атому жана кычкылтектин 2 атому.'],
  [MOLS.NH3, 'Өткүр жыттуу газ, жер семирткич жасоодо колдонулат.', 'Азоттун 1 атому жана суутектин 3 атому.'],
  [MOLS.CH4, 'Үйдө газ плитасында күйгөн табигый газдын негизги бөлүгү.', 'Көмүртектин 1 атому жана суутектин 4 атому — бардыгы 5 атом.'],
];
const MAX = 8;

export const game = {
  title: 'Молекула куруучу',
  rule: 'Атомдорду басып, идишке сал. Формулага так туура келгенде молекуланы бириктир. Ашыкча атомду идиштин өзүнөн басып чыгар.',
  rounds: ROUNDS,
  play({ stage, win, miss }, [m, about, why]) {
    let tray = [];
    stage.innerHTML = `<p class="q">${m.f} — ${m.name}. ${about}</p><div data-pic></div><div class="chips" style="margin:14px 0">${Object.entries(ATOMS).map(([e, [name]]) => `<button class="chip" data-e="${e}">+ ${e}, ${name}</button>`).join('')}</div><button class="btn y" data-ok>Бириктирүү</button>`;
    const pic = stage.querySelector('[data-pic]');
    const paint = () => {
      pic.innerHTML = scene(130, `Идиште ${tray.length} атом`, [`<rect x="14" y="16" width="452" height="98" rx="14" stroke-dasharray="6 7" stroke-opacity=".6"/>`, tray.length ? '' : t(240, 71, 'Атомдорду ушул жерге сал', 'currentColor', 17), tray.map((e, i) => `<g class="hot" data-i="${i}" tabindex="0" role="button" aria-label="${ATOMS[e][0]}: чыгаруу">${atom(e, 46 + i * 55, 65)}</g>`)], 'group');
      onPick(pic, '.hot', (g) => { tray.splice(+g.dataset.i, 1); paint(); });
    };
    onPick(stage, '.chip', (b) => { if (tray.length < MAX) { tray.push(b.dataset.e); paint(); } });
    stage.querySelector('[data-ok]').onclick = () => {
      const have = (e) => tray.filter((x) => x === e).length;
      const bad = Object.keys(ATOMS).find((e) => have(e) !== (m.n[e] ?? 0));
      if (bad) {
        const n = m.n[bad] ?? 0;
        return miss(n ? `${m.f} формуласында ${bad} (${ATOMS[bad][0]}) канча? Сен ${have(bad)} атом салдың. Тамгадан кийинки кичине санды кара.` : `${m.f} молекуласында ${ATOMS[bad][0]} жок.`);
      }
      pic.innerHTML = scene(130, `${m.name} молекуласы`, [`<g class="pop">${molecule(m, 240, 65, 1.2)}</g>`]);
      return win(why);
    };
    paint();
  },
};

const N = 24; // ар бир түстөн
const W = 440, H = 210, X = 20, Y = 20, S = 5;
const K = (p) => p.T + 273.15;
/** Азоттун молекулаларынын орточо квадраттык ылдамдыгы: v = √(3RT/M). */
const speed = (p) => Math.sqrt((3 * 8.314 * K(p)) / 0.028);
const fresh = () => Array.from({ length: 2 * N }, (_, i) => {
  const a = Math.random() * 2 * Math.PI;
  const left = i < N;
  return { left, x: (left ? 0 : W / 2) + 10 + Math.random() * (W / 2 - 20), y: 10 + Math.random() * (H - 20), dx: Math.cos(a), dy: Math.sin(a) };
});
function step(m, dt, v) {
  for (const q of m.p) {
    const was = q.x;
    if (Math.random() < dt * 2.5) { const a = Math.random() * 2 * Math.PI; q.dx = Math.cos(a); q.dy = Math.sin(a); } // башка бөлүкчө менен кагылышуу
    q.x += q.dx * v * dt;
    q.y += q.dy * v * dt;
    if (q.x < S || q.x > W - S) { q.dx = q.x < S ? Math.abs(q.dx) : -Math.abs(q.dx); q.x = Math.min(W - S, Math.max(S, q.x)); }
    if (q.y < S || q.y > H - S) { q.dy = q.y < S ? Math.abs(q.dy) : -Math.abs(q.dy); q.y = Math.min(H - S, Math.max(S, q.y)); }
    const mid = W / 2;
    if (!m.open && (was < mid) !== (q.x < mid)) { q.dx = was < mid ? -Math.abs(q.dx) : Math.abs(q.dx); q.x = was < mid ? mid - S : mid + S; }
  }
}
const crossed = (m) => m.p.filter((q) => q.left !== q.x < W / 2).length;

export const lab = {
  title: 'диффузия',
  goal: 'Идиштин эки жагында эки башка газ бар. Тосмону алып, бөлүкчөлөр өзүнөн өзү кантип аралашаарын байка. Температураны өзгөртүп, кайра салыштыр.',
  model: {
    h: 250, live: true, label: 'Кыймылдап жаткан эки түстөгү бөлүкчөлөр',
    params: [{ k: 'T', label: 'Темпера&shy;тура', min: -100, max: 300, step: 10, value: 20, unit: '°C', d: 0 }],
    mem: () => ({ p: fresh(), open: false, at: 0, last: 0, half: 0 }),
    actions: [
      { label: (m) => (m.open ? 'Тосмо алынды' : 'Тосмону алуу'), run: (p, m, time) => { if (!m.open) { m.open = true; m.at = time; } } },
      { label: () => '↻ Башынан', run: (p, m) => { m.p = fresh(); m.open = false; m.half = 0; } },
    ],
    draw(p, time, m) {
      step(m, Math.max(0, time - m.last), (speed(p) / 500) * 90);
      m.last = time;
      if (m.open && !m.half && crossed(m) >= N * 0.8) m.half = time - m.at;
      return `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="6"/>` + (m.open ? '' : `<line x1="${X + W / 2}" x2="${X + W / 2}" y1="${Y}" y2="${Y + H}" stroke-width="6" style="stroke:${R}"/>`)
        + m.p.map((q) => `<circle cx="${(X + q.x).toFixed(1)}" cy="${(Y + q.y).toFixed(1)}" r="${S + 1}" stroke-width="1.5" style="fill:${q.left ? P : B}"/>`).join('');
    },
    out: (p, time, m) => [['Молекуланын ылдамдыгы', `${num(speed(p), 0)} м/с`], ['Башка жакка өткөнү', `${crossed(m)} / ${2 * N}`], ['Аралашууга кеткен убакыт', m.half ? `${num(m.half)} с` : '—']],
    note: () => 'Ылдамдык азот үчүн v = √(3RT/M) боюнча эсептелди (орточо квадраттык). Экранда кыймыл миллиарддаган эсе жайлатылган, бөлүкчөлөр чоңойтулган.',
  },
  tasks: [
    { num: 'Температураны 100 °C кыл. Азоттун молекуласы болжол менен кандай ылдамдык менен кыймылдайт?', a: 576.5, u: 'м/с', h: 'Температура слайдерин 100 °Cге коюп, көрсөтүүнү оку.', e: 'Болжол менен 577 м/с — үндөн да ылдам.' },
    { sort: 'Диффузия тездейби же жайлайбы?', g: { 'Тездейт': ['температура көтөрүлсө', 'чай ысык болсо'], 'Жайлайт': ['температура түшсө', 'туздалган бадыраң муздаткычта турса'] }, h: 'Температура өссө, бөлүкчөлөр тезирээк кыймылдайт.' },
  ],
};
