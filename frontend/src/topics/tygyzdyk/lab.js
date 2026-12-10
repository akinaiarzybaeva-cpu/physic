/* Тажрыйба: ρ = m / V. Масса жана көлөм слайдерлери, тыгыздык, «чөгөт/калкыйт»,
   суудагы кубик жана m(V) графиги (суунун сызыгы менен салыштыруу). */
import { slider, plot } from '../../core/ui.js';

const fmt2 = (x) => (Math.round(x * 100) / 100).toString().replace('.', ',');
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// Салыштыруу үчүн заттар (г/см³) — китептеги таблица боюнча
const MATERIALS = [
  [0.24, 'тыгындын (пробканын)'], [0.4, 'кургак карагайдын'], [0.9, 'муздун'], [1, 'суунун'],
  [1.8, 'кирпичтин'], [2.7, 'алюминийдин'], [7.8, 'темирдин'], [11.3, 'коргошундун'], [19.3, 'алтындын'],
];

// Кичинекей идиш: viewBox 0 0 300 190, суунун бети y=70, түбү y=178
const SURFACE = 70;
const BOTTOM = 178;

export function mountLab(sec, { slug }) {
  const id = (p) => `${slug}-${p}`;
  sec.innerHTML = `<h2>3. Тажрыйба: тыгыздык = масса : көлөм</h2>
<div class="two">
<div>
${slider({ id: id('m'), label: 'Масса', min: 10, max: 1000, step: 10, value: 450 })}
${slider({ id: id('V'), label: 'Көлөм', min: 10, max: 1000, step: 10, value: 500 })}
<div class="big" data-ref="rho"></div>
<p style="font-size:18px;font-weight:500;margin:6px 0" data-ref="verdict" aria-live="polite"></p>
<p class="sub" style="font-size:15px;margin:0" data-ref="near"></p>
<svg class="mini" viewBox="0 0 300 190" aria-hidden="true">
<path d="M40 20 V180 H260 V20" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
<g class="cube"><rect fill="#ffd84d" stroke="#1d2b4f" stroke-width="2.5" rx="3"/></g>
<rect x="42" y="${SURFACE}" width="216" height="${BOTTOM + 1 - SURFACE}" fill="#2f6fd6" fill-opacity=".28"/>
<line x1="42" y1="${SURFACE}" x2="258" y2="${SURFACE}" stroke="#2f6fd6" stroke-width="2"/>
</svg>
</div>
<div><div class="fig"><svg aria-label="Массанын көлөмгө көз карандылык графиги"></svg></div>
<p class="sub" style="font-size:15px">Байкап көр: массаны да, көлөмдү да эки эсе көбөйтсөң, тыгыздык өзгөрбөйт. Кызыл сызык суунун пунктир сызыгынан тик болсо — нерсе чөгөт, жантык болсо — калкыйт.</p></div>
</div>`;
  const $ = (s) => sec.querySelector(s);
  const mEl = $('#' + id('m'));
  const vEl = $('#' + id('V'));
  const gr = $('.fig svg');
  const cube = $('.mini .cube');
  const cubeRect = cube.querySelector('rect');

  function update() {
    const m = +mEl.value;
    const V = +vEl.value;
    const rho = m / V; // г/см³
    $('#' + id('m-out')).textContent = m + ' г';
    $('#' + id('V-out')).textContent = V + ' см³';
    $('[data-ref="rho"]').innerHTML = `ρ = ${m} : ${V} = <span style="white-space:nowrap">${fmt2(rho)} г/см³</span>`;

    const same = Math.abs(rho - 1) < 0.005;
    $('[data-ref="verdict"]').textContent = `= ${thousands(Math.round(rho * 1000))} кг/м³. `
      + (same ? '↔ Суунун ичинде асылып турат: тыгыздыгы суунукундай.'
        : rho > 1 ? `⬇ Чөгөт: ${fmt2(rho)} г/см³ > 1 г/см³ (суу).`
          : `⬆ Калкыйт: ${fmt2(rho)} г/см³ < 1 г/см³ (суу).`);

    const near = MATERIALS.find(([r]) => Math.abs(rho - r) / r < 0.1);
    $('[data-ref="near"]').textContent = near ? `Бул ${near[1]} тыгыздыгына жакын (${fmt2(near[0])} г/см³).` : '';

    // Кубиктин өлчөмү көлөмгө жараша, абалы тыгыздыкка жараша
    const s = Math.round(20 + 50 * Math.cbrt(V / 1000));
    const y = same ? SURFACE + (BOTTOM - SURFACE - s) / 2
      : rho > 1 ? BOTTOM - s
        : SURFACE - s * (1 - rho); // суу астындагы бөлүгү = ρ / ρсуу
    cubeRect.setAttribute('width', s);
    cubeRect.setAttribute('height', s);
    cube.style.transform = `translate(${150 - s / 2}px, ${y}px)`;

    drawGraph();
  }

  function drawGraph() {
    const m = +mEl.value;
    const V = +vEl.value;
    const rho = m / V;
    const Ve = Math.min(1000, 1000 / rho); // сызык графиктин чегинен чыкпашы үчүн
    plot(gr, {
      x: { max: 1000, step: 250, label: 'V, см³' },
      y: { max: 1000, step: 250, label: 'm, г' },
      ref: { line: [[0, 0], [1000, 1000]], label: 'суу: 1 г/см³' },
      line: [[0, 0], [Ve, rho * Ve]],
      point: [V, m],
    });
  }

  mEl.oninput = update;
  vEl.oninput = update;
  new ResizeObserver(drawGraph).observe(gr);
  update();
}
