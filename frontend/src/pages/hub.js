/* Лабораториялар, симуляторлор жана оюндар бөлүмдөрүнүн тизмеси, ошондой эле бир лабораториянын/симулятордун бети. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import * as progress from '../core/progress.js';
import { mountTasks } from '../core/practice.js';
import { mountSim } from '../core/sim.js';
import { LABS, SIMS } from '../data/labs.js';
import { GAMES } from '../data/games.js';

const labFiles = import.meta.glob('../labs/*.js');
const simFiles = import.meta.glob('../sims/*.js');

const KINDS = {
  labs: { one: 'lab', list: LABS, title: t('Виртуалдык лаборатория'), sub: t('Буюмдарды сүйрөп, өлчөп, өзүң текшер. Бардык жыйынтыктар физиканын формулалары менен эсептелет.') },
  sims: { one: 'sim', list: SIMS, title: t('Симуляторлор'), sub: t('Чоңдуктарды өзгөртүп, кыймылды, сандарды жана графикти бир убакта байка.') },
  games: { one: 'game', list: GAMES, title: t('Физикалык оюндар'), sub: t('Рекордуңду жаңырткан сайын ар бир кошумча туура жооп үчүн +5 XP.') },
};

export function mountHub(root, kind) {
  const k = KINDS[kind];
  root.innerHTML = `<h1 class="ltitle">${k.title}</h1><p class="sub">${k.sub}</p><div class="topics" data-ref="list" style="margin-top:22px"></div>`;
  const paint = () => {
    root.querySelector('[data-ref="list"]').innerHTML = k.list.map((x) => {
      const best = kind === 'games' ? progress.getGame(x.id) : 0;
      const done = kind !== 'games' && progress.taskSolved(`${k.one}-${x.id}-0`);
      return `<a class="tc ready" href="#${k.one}/${x.id}"><span class="n">${icon(x.icon, 30)}</span><h3>${x.title}</h3><p>${x.short}</p><span class="st"><span${done || best ? ' class="done"' : ''}>${best ? `${t('Рекорд')}: ${best}` : done ? `✓ ${t('Аткарылды')}` : ''}</span><span class="play" aria-hidden="true">▶</span></span></a>`;
    }).join('');
  };
  paint();
  progress.onChange(paint);
}

/** Бир лаборатория (kind: 'lab') же симулятор (kind: 'sim'). */
export async function mountExperiment(root, kind, id) {
  const hub = kind === 'lab' ? 'labs' : 'sims';
  const item = KINDS[hub].list.find((x) => x.id === id);
  const x = (await (kind === 'lab' ? labFiles : simFiles)[`../${hub}/${item.file}.js`]())[id];
  root.innerHTML = `<div class="crumbs"><a href="#${hub}">${KINDS[hub].title}</a></div><h1 class="ltitle">${item.title}</h1><p class="sub">${x.goal}</p>
<section class="sec" style="margin-top:20px">${x.steps ? `<ol class="llist" style="margin-bottom:12px">${x.steps.map((s) => `<li>${s}</li>`).join('')}</ol><p class="sub" style="font-size:15px">${t('Буюмду сүйрө. Же аны бас: ар бир басканда ал кийинки орунга өтөт.')}</p><div class="labbox"><div data-ref="stage"></div><div class="labres" role="status" data-ref="res"></div><button class="btn" data-ref="reset">↻ ${t('Башынан')}</button></div>` : '<div data-ref="stage"></div>'}</section>
<section class="sec" data-ref="tasks"></section>
<section><h3>${t('Тиешелүү сабактар')}</h3><div class="steps">${item.lessons.map((n) => `<a href="#lesson/${n}">${t('{n}-сабак', { n })}</a>`).join('')}</div></section>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  if (x.sim) mountSim(ref('stage'), { id, ...x.sim });
  else {
    const board = x.mount(ref('stage'), ref('res'));
    ref('reset').onclick = () => board.reset();
  }
  mountTasks(ref('tasks'), x.tasks.map((task, i) => ({ key: `${kind}-${id}-${i}`, task })));
}
