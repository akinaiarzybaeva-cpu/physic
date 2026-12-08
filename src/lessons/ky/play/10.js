/* 10-сабак. Оюн: базардагы тараза жана секундомер. Тажрыйба: көп термелүүнү өлчөө эмнеге такыраак? */
import { B, D, P, R, W, Y, ball, box, circ, line, path, row, scene, t } from '../../art.js';
import { onPick } from '../../../core/play.js';
import { num } from '../../../core/board.js';

const WEIGHTS = [200, 100, 50, 20, 20, 10, 5, 2, 1];
/* Тараза: m — керектүү масса (г). Секундомер: sec — токтото турган убакыт, tol — уруксат берилген айырма. */
const ROUNDS = [
  { q: 'Сатып алуучу <b>0,185 кг</b> курут сурады. Гирлерди танда.', m: 185, hint: '0,185 кг = 185 г. Чоң гирден башта: 100, анан 50…', why: '100 + 50 + 20 + 10 + 5 = 185 г.' },
  { q: 'Зергерге <b>0,072 кг</b> күмүш керек. Гирлерди танда.', m: 72, hint: '0,072 · 1000 канча грамм?', why: '50 + 20 + 2 = 72 г.' },
  { q: 'Идиштин өзү <b>50 г</b>. Ага <b>120 г</b> мейиз салынат. Экинчи табакка канча гир коёсуң?', m: 170, hint: 'Сол табакта идиш да, мейиз да турат. Алардын массасын кош.', why: '50 + 120 = 170 г: 100 + 50 + 20.' },
  { q: 'Секундомерди так <b>5 секундда</b> токтот. 2 секунддан кийин сан жашынат — ичиңден сана.', sec: 5, tol: 0.6, hide: 2, hint: 'Бир секундду «жыйырма бир», «жыйырма эки» деп санасаң жакшы чыгат.', why: 'Адам баскычты болжол менен 0,2 с кечигип басат. Ошондуктан кыска убакытты кол менен так өлчөө кыйын.' },
  { q: 'Маятниктин бир термелүүсү <b>1,2 с</b>. Так <b>5 термелүү</b> өткөндө секундомерди токтот.', sec: 6, tol: 0.5, T: 1.2, hint: 'Шар оң четине ар бир кайтып келгенде бирди сана. Бешинчи кайтышында бас.', why: '5 · 1,2 = 6 с.' },
];

function scales(sum, m, shown) {
  const d = shown ? Math.max(-26, Math.min(26, (sum - m) * 0.8 || 0)) : -26;
  const pan = (x, y) => path(`M${x} ${y} L${x - 46} ${y + 62} H${x + 46} Z`) + line(x - 56, y + 62, x + 56, y + 62);
  return scene(206, shown && sum === m ? 'Тараза тең салмакта' : 'Тараза', [line(240, 40, 240, 190), line(190, 192, 290, 192), path(`M110 ${50 - d} L370 ${50 + d}`), circ(240, 50, 7, R), pan(110, 50 - d), pan(370, 50 + d), path(`M82 ${112 - d} q2 -32 28 -32 q26 0 28 32 Z`, P), sum ? box(340, 84 + d, 60, 28, Y) + t(370, 104 + d, `${sum} г`, D, 16) : '']);
}

function weigh({ stage, win, miss }, r) {
  const on = new Set();
  const sum = () => [...on].reduce((s, i) => s + WEIGHTS[i], 0);
  stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div><div class="chips" style="margin:14px 0">${WEIGHTS.map((w, i) => `<button class="chip" data-i="${i}" aria-pressed="false">${w} г</button>`).join('')}</div><button class="btn y" data-ok>Тартуу</button>`;
  const paint = (shown) => { stage.querySelector('[data-pic]').innerHTML = scales(sum(), r.m, shown); };
  onPick(stage, '.chip', (b) => {
    const i = +b.dataset.i;
    if (!on.delete(i)) on.add(i);
    b.setAttribute('aria-pressed', on.has(i));
    paint(false);
  });
  stage.querySelector('[data-ok]').onclick = () => {
    paint(true);
    if (sum() === r.m) return win(r.why);
    return miss(`Гирлер — ${sum()} г, ${sum() > r.m ? 'оң табак оор' : 'сол табак оор'}. ${r.hint}`);
  };
  paint(false);
}

function stopwatch({ stage, win, miss }, r) {
  stage.innerHTML = `<p class="q">${r.q}</p><div data-pic></div><button class="btn y" data-ok style="margin-top:14px">▶ Баштоо</button>`;
  const pic = stage.querySelector('[data-pic]');
  const btn = stage.querySelector('[data-ok]');
  let from = 0; // 0 — токтоп турат
  const draw = (sec, hidden) => {
    const a = r.T ? 0.32 * Math.cos((2 * Math.PI * sec) / r.T) : 0;
    pic.innerHTML = scene(200, 'Секундомер', [circ(130, 108, 76, W), box(120, 12, 20, 18, R), t(130, 120, hidden ? '? ? ?' : `${num(sec, 1)} с`, D, 32), row(12, (i) => { const k = (i * Math.PI) / 6; return `<line x1="${130 + 66 * Math.sin(k)}" y1="${108 - 66 * Math.cos(k)}" x2="${130 + 72 * Math.sin(k)}" y2="${108 - 72 * Math.cos(k)}" stroke="${D}"/>`; }),
      r.T ? line(290, 20, 410, 20) + line(350, 20, 350 + 130 * Math.sin(a), 20 + 130 * Math.cos(a)) + ball(350 + 130 * Math.sin(a), 20 + 130 * Math.cos(a), 16, B) : '']);
  };
  const frame = () => {
    if (!from || !btn.isConnected) return;
    if (btn.closest('[hidden]')) { from = 0; btn.textContent = '▶ Баштоо'; draw(0); return; } // башка бетке өттү
    const sec = (performance.now() - from) / 1000;
    draw(sec, r.T || sec > r.hide);
    requestAnimationFrame(frame);
  };
  btn.onclick = () => {
    if (!from) {
      from = performance.now();
      btn.textContent = '■ Токтотуу';
      requestAnimationFrame(frame);
      return undefined;
    }
    const sec = (performance.now() - from) / 1000;
    from = 0;
    btn.textContent = '▶ Баштоо';
    draw(sec);
    return Math.abs(sec - r.sec) <= r.tol ? win(`Сенин натыйжаң — ${num(sec, 2)} с. ${r.why}`) : miss(`${num(sec, 2)} с болду, керектүүсү ${num(r.sec)} с (±${num(r.tol)} с). ${r.hint}`);
  };
  draw(0);
}

export const game = {
  title: 'Базар таразасы жана секундомер',
  rule: 'Үч жолу массаны гирлер менен тартасың, эки жолу убакытты өлчөйсүң. Таразада бирдиктерди которууну унутпа!',
  rounds: ROUNDS,
  play: (ctx, r) => (r.m ? weigh : stopwatch)(ctx, r),
};

const G = 9.8;
const period = (cm) => 2 * Math.PI * Math.sqrt(cm / 100 / G); // T = 2π·√(L/g)

export const lab = {
  title: 'секундомер жана маятник',
  goal: 'Шар оң четинде турганда секундомерди баштап, бир нече термелүүдөн кийин кайра оң четинде токтот. Адегенде 1, анан 10 термелүүнү өлчө. Кайсынысы такыраак?',
  model: {
    h: 290, live: true, label: 'Маятник жана секундомер',
    params: [{ k: 'L', label: 'Узундук', options: [[36, '36 см'], [81, '81 см']], value: 36 }],
    mem: () => ({ from: null, t: 0, log: [] }),
    onParam: (m) => { m.from = null; m.t = 0; m.log = []; },
    actions: [{
      label: (m) => (m.from === null ? '▶ Секундомерди баштоо' : '■ Токтотуу'),
      run(p, m, time) {
        if (m.from === null) { m.from = time; m.t = 0; return; }
        m.t = time - m.from;
        m.from = null;
        const n = Math.round(m.t / period(p.L));
        if (n) m.log = [...m.log, [n, m.t]].slice(-5);
      },
    }],
    draw(p, time, m) {
      const a = 0.2 * Math.cos((2 * Math.PI * time) / period(p.L));
      const len = 60 + p.L * 2.1;
      const sec = m.from === null ? m.t : time - m.from;
      return line(60, 20, 260, 20) + line(160, 20, 160, 280, '4 7') + line(160, 20, 160 + len * Math.sin(a), 20 + len * Math.cos(a)) + ball(160 + len * Math.sin(a), 20 + len * Math.cos(a), 17, R)
        + circ(370, 150, 76, W) + box(360, 54, 20, 18, R) + t(370, 160, `${num(sec, 1)} с`, D, 30) + t(370, 254, m.from === null ? '' : `термелүү: ${Math.floor(sec / period(p.L))}`, 'currentColor', 18);
    },
    out: (p, time, m) => { const last = m.log.at(-1); return last ? [['Термелүүлөр N', last[0]], ['Убакыт t', `${num(last[1], 2)} с`], ['T = t / N', `${num(last[1] / last[0], 2)} с`]] : [['Жыйынтык', 'өлчөй элексиң']]; },
    note: (p, m) => (m.log.length ? `<table class="tab"><tr><th>N</th><th>t, с</th><th>T = t / N, с</th></tr>${m.log.map(([n, s]) => `<tr><td>${n}</td><td>${num(s, 2)}</td><td>${num(s / n, 2)}</td></tr>`).join('')}</table>` : 'Баскычты басуудагы кечигүү болжол менен 0,2 с. Ал 10 термелүүгө бөлүнгөндө 0,02 с гана калат.'),
  },
  tasks: [
    { num: 'Узундугу 81 см маятниктин бир термелүүсү канча убакыт? 10 термелүүнү өлчөп, жоопту ондук үлүшкө чейин тегеректе.', a: 1.8, u: 'с', h: '10 термелүүнүн убактысын 10го бөл.', e: 'Болжол менен 18 : 10 = 1,8 с.' },
    { num: 'Узундугу 36 см маятникти да ошентип өлчө. Бир термелүүсү канча?', a: 1.2, u: 'с', h: 'Узундукту алмаштырып, кайра 10 термелүүнү өлчө.', e: 'Болжол менен 12 : 10 = 1,2 с.' },
  ],
};
