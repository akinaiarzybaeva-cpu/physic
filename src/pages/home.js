/* Башкы бет: hero, 68 сабактын каталогу, «тема кантип өтөт». */
import { LESSONS } from '../data/lessons.js';
import { mountCatalog } from '../core/catalog.js';
import * as progress from '../core/progress.js';
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { dailyGoals } from '../core/goals.js';
import { LABS, SIMS } from '../data/labs.js';
import { GAMES } from '../data/games.js';

const HERO_ART = `
<div class="board" aria-hidden="true">
<svg viewBox="0 0 560 420" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
<path d="M70 330 L280 300 L490 270"/><path d="M280 300 L255 360 L305 360 Z" fill="#ffd84d" stroke="#1d2b4f"/>
<g transform="rotate(-8 127 297)"><rect x="100" y="270" width="56" height="56" fill="var(--card)"/></g><text x="110" y="306" font-family="Caveat" font-size="26" stroke="none" fill="currentColor">5 ${t('кг')}</text>
<g transform="rotate(-8 440 245)"><rect x="418" y="224" width="42" height="42" fill="var(--card)"/></g><text x="421" y="252" font-family="Caveat" font-size="22" stroke="none" fill="currentColor">2 ${t('кг')}</text>
<path d="M60 385 Q280 395 500 377" stroke-dasharray="2 8"/>
<path d="M470 30 V60 l-18 8 l36 12 l-36 12 l36 12 l-36 12 l36 12 l-18 8 V160"/><rect x="448" y="160" width="44" height="34" fill="#c8102e" stroke="#1d2b4f"/><path d="M440 30 H500"/>
<text x="502" y="118" font-family="Caveat" font-size="28" stroke="none" fill="var(--red)">F=kx</text>
</svg>
<div class="sticky" style="background:#fff59d;left:2%;top:5%;transform:rotate(-5deg);max-width:38%">${t('Рычагдын тең салмак эрежеси')}: F₁·l₁ = F₂·l₂ ✓</div>
<div class="sticky" style="background:#ffcdd2;left:42%;top:17%;transform:rotate(4deg);max-width:30%">${t('Сыноо: кайсы жүк ылдый түшөт?')}</div>
</div>`;

const TEMPLATE = `
<section class="hero">
<div><span class="note">${t('7-класс · физика дептери')}</span>
<h1>${t('Физиканы <u>ойноп</u> үйрөн!')}</h1>
<p class="sub">${t('Ар бир тема — кыска түшүндүрмө, интерактивдүү оюн, виртуалдык тажрыйба жана кичинекей текшерүү. Окуу китебиндеги баракты тирүү лабораторияга айландырабыз.')}</p>
<div class="row"><a class="btn" href="#topic/kyimyl">▶ ${t('Биринчи оюнду баштоо')}</a><a class="hl" href="#home" data-go="temalar">${t('сабактардын тизмеси')} →</a></div>
<div class="stats"><div><b>${LESSONS.length}</b><span>${t('сабак')}</span></div><div><b data-ref="done">0</b><span>${t('өтүлдү')}</span></div><div><b data-ref="xp">0</b><span>XP</span></div></div>
</div>
${HERO_ART}
</section>

<section><h2>${t('Бүгүнкү тапшырмалар')}</h2><div class="sec" data-ref="daily"></div></section>

<section><h2>${t('Изилде жана ойно')}</h2><div class="topics">${[
  ['labs', 'FlaskConical', t('Виртуалдык лаборатория'), t('{n} тажрыйба: буюмдарды сүйрөп өлчө', { n: LABS.length })],
  ['sims', 'Activity', t('Симуляторлор'), t('{n} модель: анимация, сандар, график', { n: SIMS.length })],
  ['games', 'Gamepad2', t('Физикалык оюндар'), t('{n} оюн: табышмак, квест, жарыш', { n: GAMES.length })],
  ['ai', 'Bot', t('AI физика жардамчысы'), t('Түшүнбөгөнүңдү сура, чогуу ойлонобуз')],
].map(([h, i, a, b]) => `<a class="tc ready" href="#${h}"><span class="n">${icon(i, 30)}</span><h3>${a}</h3><p>${b}</p></a>`).join('')}</div></section>

<section id="temalar" style="scroll-margin-top:16px"><h2>${t('Бүгүн эмнени изилдейбиз?')}</h2>
<div data-ref="catalog"></div></section>

<section><h2>${t('Ар бир тема кантип өтөт?')}</h2>
<div class="how">
<div><b>1. ${t('Түшүнүк')}</b>${t('Кыска текст, турмуштан мисал жана формула карточкасы.')}</div>
<div><b>2. ${t('Оюн')}</b>${t('Теманы түшүнбөй туруп утуу мүмкүн эмес — бирок кызык!')}</div>
<div><b>3. ${t('Тажрыйба')}</b>${t('Слайдерлерди жылдырып, физиканын «ичин» өз көзүң менен көр.')}</div>
<div><b>4. ${t('Текшерүү')}</b>${t('5 суроо, ар бир жооптон кийин түшүндүрмө жана XP.')}</div>
</div></section>`;

/** Башкы бетти root элементине чийет. */
export function mountHome(root) {
  root.innerHTML = TEMPLATE;
  const ref = (name) => root.querySelector(`[data-ref="${name}"]`);

  function paint() {
    ref('xp').textContent = progress.getXP();
    ref('daily').innerHTML = dailyGoals().map((g) => `<div class="goal"><span>${g.done ? '<span class="done">✓</span> ' : ''}<a href="${g.href}">${g.title}</a></span><b>${g.done ? g.need : g.have} / ${g.need}</b></div>`).join('');
    ref('done').textContent = LESSONS.filter(progress.isLessonDone).length;
  }
  paint();
  progress.onChange(paint);
  mountCatalog(ref('catalog'));
}
