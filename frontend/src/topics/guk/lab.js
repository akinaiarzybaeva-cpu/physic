/* Тажрыйба: F = k · x. Катуулук жана жүктүн массасы слайдерлери,
   созулган пружина (сызгыч менен) жана F(x) графиги. Бул жерде g = 9,8 Н/кг. */
import { slider, plot } from '../../core/ui.js';
import { decimal } from '../../core/i18n.js';
import { L } from './text.js';

const G = 9.8;
const num = (x, d) => decimal((Math.round(x * 10 ** d) / 10 ** d).toString());

// Пружинанын сүрөтү: viewBox 0 0 300 340, 1 см = 10 px
const TOP = 20;
const L0 = 60;
const S = 10;
const CX = 120;
const RX = 190; // сызгыч

function springPath(len, w = 16, n = 9) {
  const y1 = TOP + 6;
  const y2 = TOP + len - 6;
  const h = (y2 - y1) / (2 * n);
  let d = `M${CX} ${TOP} V${y1}`;
  for (let j = 1; j < 2 * n; j++) d += ` L${CX + (j % 2 ? w : -w)} ${y1 + j * h}`;
  return d + ` L${CX} ${y2} V${TOP + len}`;
}

export function mountLab(sec, { slug }) {
  const id = (p) => `${slug}-${p}`;
  let ruler = '';
  for (let cm = 0; cm <= 20; cm++) {
    const y = TOP + L0 + cm * S;
    ruler += `<line x1="${RX}" y1="${y}" x2="${RX + (cm % 2 ? 7 : 13)}" y2="${y}" stroke="currentColor" stroke-width="1.5"/>`;
    if (cm % 4 === 0) ruler += `<text x="${RX + 36}" y="${y + 4}" text-anchor="end" font-size="11" fill="currentColor">${cm}</text>`;
  }
  sec.innerHTML = `<h2>3. ${L('Тажрыйба: пружинаны соз')}</h2>
<div class="two">
<div>
${slider({ id: id('k'), label: L('Катуулук'), min: 50, max: 300, step: 10, value: 100 })}
${slider({ id: id('m'), label: L('Жүк'), min: 0, max: 1000, step: 50, value: 300 })}
<div class="big" data-ref="x"></div>
<p class="sub" style="font-size:15px;margin:0" data-ref="calc"></p>
<svg class="mini" viewBox="0 0 300 340" aria-hidden="true">
<path d="M60 ${TOP} H240" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
<rect x="${RX}" y="${TOP + L0 - 8}" width="40" height="${20 * S + 16}" rx="3" style="fill:light-dark(#fff9d6,#2b2a1c)" stroke="currentColor" stroke-width="2"/>
${ruler}
<text x="${RX + 20}" y="${TOP + L0 - 14}" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="18" fill="currentColor">${L('см')}</text>
<g data-ref="spring"></g>
</svg>
</div>
<div><div class="fig"><svg aria-label="${L('Серпилгич күчтүн узаруудан көз карандылык графиги')}"></svg></div>
<p class="sub" style="font-size:15px">${L('Байкап көр: катуулук k эки эсе чоң болсо, ошол эле жүк менен пружина эки эсе аз созулат — графиктеги сызык тикирээк болот. Жүк эки эсе оор болсо, узаруу да эки эсе көбөйөт.')}</p></div>
</div>`;
  const $ = (s) => sec.querySelector(s);
  const kEl = $('#' + id('k'));
  const mEl = $('#' + id('m'));
  const gr = $('.fig svg');
  const springG = $('[data-ref="spring"]');

  const read = () => {
    const k = +kEl.value;
    const m = +mEl.value / 1000; // кг
    const F = m * G;
    const xcm = (F / k) * 100;
    return { k, m, F, xcm };
  };

  function update() {
    const { k, m, F, xcm } = read();
    $('#' + id('k-out')).textContent = `${k} ${L('Н/м')}`;
    $('#' + id('m-out')).textContent = `${mEl.value} ${L('г')}`;
    $('[data-ref="x"]').textContent = `x = ${num(xcm, 1)} ${L('см')}`;
    $('[data-ref="calc"]').textContent = L('F = m · g = {m} кг · 9,8 Н/кг = {F} Н. x = F / k = {F} Н : {k} Н/м = {x} м.', { m: num(m, 2), F: num(F, 2), k, x: num(xcm / 100, 3) });
    const end = TOP + L0 + xcm * S;
    springG.innerHTML = `<line x1="${CX + 20}" y1="${end}" x2="${RX}" y2="${end}" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="4 4"/>`
      + `<path d="${springPath(L0 + xcm * S)}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`
      + (m > 0 ? `<line x1="${CX}" y1="${end}" x2="${CX}" y2="${end + 8}" stroke="currentColor" stroke-width="3"/><rect x="${CX - 30}" y="${end + 8}" width="60" height="38" rx="5" fill="#c8102e" stroke="#1d2b4f" stroke-width="2.5"/><text x="${CX}" y="${end + 33}" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="15" fill="#fff">${mEl.value} ${L('г')}</text>` : '');
    drawGraph();
  }

  function drawGraph() {
    const { k, F, xcm } = read();
    const xe = Math.min(20, 1000 / k); // сызык графиктин чегинен чыкпашы үчүн (F ≤ 10 Н)
    plot(gr, {
      x: { max: 20, step: 5, label: L('x, см') },
      y: { max: 10, step: 2, label: L('F, Н') },
      line: [[0, 0], [xe, (k * xe) / 100]],
      point: [xcm, F],
    });
  }

  kEl.oninput = update;
  mEl.oninput = update;
  new ResizeObserver(drawGraph).observe(gr);
  update();
}
