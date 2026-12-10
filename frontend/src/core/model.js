/* Сабактын ичиндеги виртуалдык тажрыйба: слайдерлер → чийме жана сандар (баары формула менен эсептелет).
   lab = {
     title, goal, tasks: [...],                        // тапшырмалар — core/practice.js форматында
     model: {
       h, label, params,                               // params — core/sim.js'тегидей
       live: true,                                     // чийме тынымсыз кыймылда (маятник, бөлүкчөлөр)
       mem: () => ({}),                                // баскычтар өзгөртө турган абал
       draw: (p, time, mem) => 'svg',                  // 480 × h, art.js куралдары менен
       out: (p, time, mem) => [[аты, мааниси]],
       note: (p, mem) => 'html',                       // жыйынтыктын сөз менен түшүндүрмөсү
       actions: [{ label: (mem) => 'текст', run: (p, mem, time) => {} }],
     } же mount(box)                                   // өзгөчө тажрыйба үчүн
   } */
import { t } from './i18n.js';
import { mountTasks } from './practice.js';
import { paramFields, readParams } from './sim.js';

export function mountLab(sec, n, lab, links) {
  sec.innerHTML = `<h2>${t('Виртуалдык тажрыйба')}: ${lab.title}</h2><p>${lab.goal}</p><div data-ref="stage"></div><div data-ref="tasks" class="ltasks"></div>${links}`;
  const stage = sec.querySelector('[data-ref="stage"]');
  if (lab.mount) lab.mount(stage);
  else mountModel(stage, `l${n}`, lab.model);
  if (lab.tasks) mountTasks(sec.querySelector('[data-ref="tasks"]'), lab.tasks.map((task, i) => ({ key: `lab-l${n}-${i}`, task })), t('Тажрыйбанын тапшырмалары'), 3);
}

function mountModel(box, prefix, o) {
  const id = (k) => `${prefix}-${k}`;
  box.innerHTML = `<div class="two"><div><svg class="dboard" viewBox="0 0 480 ${o.h}" role="img" aria-label="${o.label}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></svg></div>
<div>${paramFields(o.params, id)}${o.actions ? `<div class="row" style="margin-top:14px">${o.actions.map(() => '<button class="btn y"></button>').join('')}</div>` : ''}<dl class="outs"></dl>${o.note ? '<div class="labres" role="status"></div>' : ''}</div></div>`;
  const svg = box.querySelector('svg');
  const outs = box.querySelector('.outs');
  const note = box.querySelector('.labres');
  const inputs = o.params.map((q) => [q, box.querySelector('#' + id(q.k))]);
  const buttons = [...box.querySelectorAll('.row .btn')];
  const mem = o.mem?.() ?? {};
  let time = 0;
  let p = {};
  const put = (el, html) => { if (el.dataset.was !== html) { el.dataset.was = html; el.innerHTML = html; } };
  function paint() {
    svg.innerHTML = o.draw(p, time, mem);
    put(outs, o.out(p, time, mem).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''));
    if (note) put(note, o.note(p, mem));
    buttons.forEach((b, i) => put(b, o.actions[i].label(mem)));
  }
  const update = () => { p = readParams(inputs); paint(); };
  inputs.forEach(([, el]) => { el.oninput = () => { o.onParam?.(mem); update(); }; });
  buttons.forEach((b, i) => { b.onclick = () => { o.actions[i].run(p, mem, time); paint(); }; });
  update();
  if (!o.live) return;
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    if (!box.isConnected) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!box.closest('[hidden]')) { // башка бетте — эсептөө токтоп турат
      time += dt;
      paint();
    }
    requestAnimationFrame(frame);
  });
}
