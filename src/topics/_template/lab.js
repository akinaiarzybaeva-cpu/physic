/* ШАБЛОН: 3. Тажрыйба — слайдерлер + натыйжа + график.
   - Слайдерлердин id'си slug менен башталат (бир нече тема бир бетте турушу мүмкүн).
   - plot() графикти чийет; SVG жашырылган болсо, ResizeObserver кийин кайра чийдирет.
   - Натыйжанын астына «Байкап көр: …» деген бир сүйлөм жаз — окуучу эмнеге көңүл бурсун. */
import { fmt, slider, plot } from '../../core/ui.js';

export function mountLab(sec, { slug }) {
  const id = (p) => `${slug}-${p}`;
  // TODO: чоңдуктардын аттары, чектери жана баштапкы маанилери
  sec.innerHTML = `<h2>3. Тажрыйба: TODO</h2>
<div class="two">
<div>
${slider({ id: id('a'), label: 'TODO a', min: 1, max: 10, value: 4 })}
${slider({ id: id('b'), label: 'TODO b', min: 1, max: 10, value: 2 })}
<div class="big" data-ref="res"></div>
<p class="sub" style="font-size:15px">Байкап көр: TODO.</p>
</div>
<div><div class="fig"><svg aria-label="TODO: графиктин аты"></svg></div></div>
</div>`;
  const $ = (s) => sec.querySelector(s);
  const a = $('#' + id('a'));
  const b = $('#' + id('b'));
  const gr = $('.fig svg');

  function update() {
    const A = +a.value;
    const B = +b.value;
    $('#' + id('a-out')).textContent = A + ' TODO';
    $('#' + id('b-out')).textContent = B + ' TODO';
    $('[data-ref="res"]').textContent = `TODO = ${A} / ${B} = ${fmt(A / B)}`; // TODO: формула
    drawGraph();
  }

  function drawGraph() {
    const A = +a.value;
    const B = +b.value;
    // TODO: октор жана көз карандылык. Бул мисалда: y = A / x, x = 0…10 (түз сызык эмес — өзүңө ылайыкта).
    plot(gr, {
      x: { max: 10, step: 2, label: 'x, TODO' },
      y: { max: 10, step: 2, label: 'y, TODO' },
      line: [[0, 0], [10, Math.min(10, A)]],
      point: A / B <= 10 ? [B, A / B] : null,
      overflow: 'TODO: графиктен чыгып кетти',
    });
  }

  a.oninput = update;
  b.oninput = update;
  new ResizeObserver(drawGraph).observe(gr);
  update();
}
