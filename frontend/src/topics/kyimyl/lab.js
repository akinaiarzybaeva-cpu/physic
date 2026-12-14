/* Тажрыйба: s = v · t. Ылдамдык жана убакыт слайдерлери + s(t) графиги. */
import { fmt, slider, plot } from '../../core/ui.js';
import { L } from './text.js';

export function mountLab(sec, { slug }) {
  const id = (p) => `${slug}-${p}`;
  sec.innerHTML = `<h2>3. ${L('Тажрыйба: жол = ылдамдык × убакыт')}</h2>
<div class="two">
<div>
${slider({ id: id('v'), label: L('Ылдамдык'), min: 1, max: 30, value: 10 })}
${slider({ id: id('t'), label: L('Убакыт'), min: 1, max: 20, value: 8 })}
<div class="big" data-ref="s"></div>
<p class="sub" style="font-size:15px" data-ref="k"></p>
<p class="sub" style="font-size:15px">${L('Байкап көр: ылдамдык эки эсе көбөйсө, ошол эле убакытта жол да эки эсе көбөйөт. Графиктеги сызык тикирээк болот.')}</p>
</div>
<div><div class="fig"><svg aria-label="${L('Жолдун убакытка көз карандылык графиги')}"></svg></div></div>
</div>`;
  const $ = (s) => sec.querySelector(s);
  const lv = $('#' + id('v'));
  const lt = $('#' + id('t'));
  const gr = $('.fig svg');

  function update() {
    const v = +lv.value;
    const t = +lt.value;
    $('#' + id('v-out')).textContent = `${v} ${L('м/с')}`;
    $('#' + id('t-out')).textContent = `${t} ${L('с')}`;
    $('[data-ref="s"]').textContent = `s = ${v} · ${t} = ${v * t} ${L('м')}`;
    $('[data-ref="k"]').textContent = `${L('{v} м/с — бул {k} км/саат.', { v, k: fmt(v * 3.6) })} ${v <= 2 ? L('Жөө басуунун ылдамдыгы.') : v <= 8 ? L('Велосипеддин ылдамдыгы.') : v <= 20 ? L('Шаардагы машинанын ылдамдыгы.') : L('Трассадагы машинанын ылдамдыгы.')}`;
    drawGraph();
  }

  function drawGraph() {
    const v = +lv.value;
    const t = +lt.value;
    const te = Math.min(20, 600 / v); // сызык графиктин чегинен чыкпашы үчүн
    plot(gr, {
      x: { max: 20, step: 5, label: L('t, с') },
      y: { max: 600, step: 150, label: L('s, м') },
      line: [[0, 0], [te, v * te]],
      point: v * t <= 600 ? [t, v * t] : null,
      overflow: L('{s} м — графиктен чыгып кетти', { s: v * t }),
    });
  }

  lv.oninput = update;
  lt.oninput = update;
  new ResizeObserver(drawGraph).observe(gr);
  update();
}
