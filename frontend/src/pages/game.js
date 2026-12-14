/* Бир оюндун бети: #game/<id> же #game/<id>/<бөлүм> (choice жана race үчүн — ошол бөлүмдүн суроолору гана). */
import { kyOnly, lang, t } from '../core/i18n.js';
import * as progress from '../core/progress.js';
import { loadTests, mountMatch, parseNumber, shuffle, toChoice } from '../core/practice.js';
import { choiceQuiz, feedback } from '../core/ui.js';
import { SECTIONS } from '../data/lessons.js';
import { GAMES } from '../data/games.js';
// Оюндардын мазмуну тил боюнча: games/ky.js, ru.js, en.js (бирдей түзүлүш).
const CONTENT = import.meta.glob(['../games/ky.js', '../games/ru.js', '../games/en.js']);

const RACE_SEC = 60;
const LIVES = 3;

export async function mountGame(root, id, sectionId) {
  const data = await CONTENT[`../games/${lang}.js`]();
  const game = GAMES.find((g) => g.id === id);
  const section = SECTIONS.find((s) => s.id === sectionId);
  root.innerHTML = `<div class="crumbs"><a href="#games">${t('Физикалык оюндар')}</a>${section ? ` / ${t(section.title)}` : ''}</div><h1 class="ltitle">${game.title}</h1><p class="sub">${game.short}</p>${['choice', 'race'].includes(id) ? kyOnly() : ''}
<section class="sec" style="margin-top:20px"><p class="sub" data-ref="best" style="margin-top:0"></p><div class="tbox"></div></section>`;
  const box = root.querySelector('.tbox');
  const paintBest = () => {
    const b = progress.getGame(id);
    root.querySelector('[data-ref="best"]').textContent = b ? `${t('Рекорд')}: ${b}` : t('Азырынча рекорд жок. Баштайлы!');
  };

  function finish(score, total, msg) {
    const gain = progress.saveGame(id, score);
    paintBest();
    box.innerHTML = `<div class="win"><div class="stars">${score}${total ? ` / ${total}` : ''}</div><p class="sub" style="margin:6px auto">${msg ?? (total && score === total ? t('Мыкты! Бир да ката жок.') : t('Жакшы! Рекордуңду жаңыртып көр.'))}${gain ? ` +${gain} XP` : ''}</p><div class="row" style="justify-content:center"><button class="btn y">↻ ${t('Кайра ойноо')}</button><a class="btn" href="#games">${t('Башка оюндар')}</a></div></div>`;
    box.querySelector('button').onclick = start;
  }
  const quiz = (list, n) => choiceQuiz(box, shuffle(list).slice(0, n).map(toChoice), { onFinish: (ok, total) => finish(ok, total) });
  const intro = (text, go) => {
    box.innerHTML = `<p class="q">${text}</p><button class="btn y">▶ ${t('Баштоо')}</button>`;
    box.querySelector('button').onclick = go;
  };

  function race(list) {
    const pool = shuffle(list);
    let i = 0;
    let ok = 0;
    const end = Date.now() + RACE_SEC * 1000;
    box.innerHTML = `<div class="gtop"><b class="big" data-ref="time" style="margin:0"></b><span class="q" style="margin:0">${t('Упай')}: <b data-ref="ok">0</b></span></div><progress class="tbar" max="${RACE_SEC}" aria-label="${t('Калган убакыт')}"></progress><div data-ref="q"></div>`;
    const ref = (n) => box.querySelector(`[data-ref="${n}"]`);
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (!ref('time') || root.hidden) { clearInterval(timer); if (root.hidden) start(); return; } // башка бетке өттү
      ref('time').textContent = `${left} ${t('с')}`;
      box.querySelector('progress').value = left;
      if (!left) { clearInterval(timer); finish(ok, 0, t('Убакыт бүттү!')); }
    };
    const timer = setInterval(tick, 200);
    const ask = () => {
      const { q, options, answer } = toChoice(pool[i++ % pool.length]);
      ref('q').innerHTML = `<p class="q">${q}</p><div class="opts">${options.map((o, k) => `<button class="opt" data-i="${k}">${o}</button>`).join('')}</div>`;
      ref('q').querySelectorAll('.opt').forEach((b) => {
        b.onclick = () => {
          const right = +b.dataset.i === answer;
          if (right) ref('ok').textContent = ++ok;
          ref('q').querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
          b.classList.add(right ? 'good' : 'bad');
          ref('q').querySelector(`[data-i="${answer}"]`).classList.add('good');
          setTimeout(() => { if (ref('q')) ask(); }, right ? 350 : 1300); // катада туура жоопту көрүүгө убакыт
        };
      });
    };
    tick();
    ask();
  }

  function pictures() {
    const pairs = shuffle(data.picture).slice(0, 5);
    box.innerHTML = '<div class="pics"></div>';
    mountMatch(box.firstElementChild, { pairs, h: t('Сүрөттө эмне болуп жатканын сүрөттөп көр.') }, (fb, ok, text, mistakes) => {
      const score = Math.max(1, pairs.length - mistakes);
      feedback(fb, true, t('Бардык жуптар табылды! Ката: {n}.', { n: mistakes }), { label: `${t('Жыйынтык')} →`, onClick: () => finish(score, pairs.length) });
    });
  }

  function quest() {
    let room = 0;
    let lives = LIVES;
    const show = () => {
      const r = data.quest.rooms[room];
      box.innerHTML = `<div class="gtop"><div class="dots" role="img" aria-label="${room + 1} / ${data.quest.rooms.length}">${data.quest.rooms.map((_, i) => `<i class="${i < room ? 'd' : i === room ? 'c' : ''}"></i>`).join('')}</div><span>${t('Мүмкүнчүлүк')}: <b>${lives}</b></span></div><h3>${room + 1}. ${r.title}</h3><p class="q">${r.q}</p><form class="inrow"><input class="num" inputmode="decimal" autocomplete="off" aria-label="${t('Код')}"><button class="btn y">${t('Кулпуну ачуу')}</button></form><div class="fb" role="status"></div>`;
      const input = box.querySelector('input');
      const fb = box.querySelector('.fb');
      box.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        const v = parseNumber(input.value);
        if (Number.isNaN(v)) return feedback(fb, false, t('Жоопту сан менен жаз. Мисалы: 2,5'));
        if (Math.abs(v - r.a) < 1e-9) {
          room++;
          if (room === data.quest.rooms.length) return finish(room, room, data.quest.win);
          show();
          return box.querySelector('input').focus();
        }
        lives--;
        if (!lives) return finish(room, data.quest.rooms.length, t('Мүмкүнчүлүк бүттү. Кайра аракет кыл!'));
        box.querySelector('.gtop b').textContent = lives;
        return feedback(fb, false, `<b>${t('Кулпу ачылган жок.')}</b> ${r.h}`);
      };
    };
    show();
  }

  async function start() {
    if (id === 'choice') quiz(await loadTests(sectionId), 10);
    else if (id === 'race') intro(t('60 секунд. Туура жооп — 1 упай, ката жооп убакытты алат. Даярсыңбы?'), async () => race(await loadTests(sectionId)));
    else if (id === 'picture') pictures();
    else if (id === 'quest') intro(data.quest.intro, quest);
    else quiz(data[id], 8);
  }
  paintBest();
  start();
}
