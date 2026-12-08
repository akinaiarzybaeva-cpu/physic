/* Мугалимдин панели: класстар, окуучулар, прогресс жана рейтинг, тапшырмалар, тест түзүү, жоопторду текшерүү, статистика. */
import { t } from '../core/i18n.js';
import { api } from '../core/api.js';
import { esc } from '../core/ui.js';
import { LESSONS, lessonByN } from '../data/lessons.js';
import { field, onSubmit } from './cabinet.js';
import { when } from './me.js';

const pct = (v) => (v === null ? '—' : `${v}%`);
const aName = (a) => (a.lesson ? `${a.lesson}. ${t(lessonByN(a.lesson).title)}` : `${t('Тест')}: ${esc(a.title)}`);

export function mountTeacher(root) {
  let classId = null;
  let data = { classes: [], tests: [] };

  const act = async (fn) => { try { await fn(); } catch (e) { alert(e.message); } };

  async function load() {
    data = await api('GET', 'classes');
    if (!data.classes.some((c) => c.id === classId)) classId = data.classes[0]?.id ?? null;
    root.innerHTML = `<section class="sec"><h2>${t('Класстар')}</h2><div class="chips">${data.classes.map((c) => `<button class="chip" data-class="${c.id}" aria-pressed="${c.id === classId}">${esc(c.name)} (${c.students})</button>`).join('')}</div>
<form class="inrow" style="margin-top:14px" data-ref="newclass"><input class="txt" name="name" required maxlength="40" aria-label="${t('Жаңы класстын аты')}" placeholder="${t('Жаңы класс, мис. 7-А')}"><button class="btn y">${t('Класс кошуу')}</button><div class="fb" role="alert"></div></form></section>
<div data-ref="class"></div>
<section class="sec"><h2>${t('Менин тесттерим')}</h2><div data-ref="tests">${data.tests.map((x) => `<div class="goal"><span>${esc(x.title)} (${x.count})</span><button class="chip" data-deltest="${x.id}">${t('Өчүрүү')}</button></div>`).join('') || `<p class="sub">${t('Азырынча тест жок.')}</p>`}</div><details class="lthink"><summary>${t('Жаңы тест түзүү')}</summary><form class="frm" data-ref="newtest"></form></details></section>`;
    const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
    onSubmit(ref('newclass'), async (d) => { classId = (await api('POST', 'classes', d)).id; await load(); });
    root.querySelectorAll('[data-class]').forEach((b) => { b.onclick = () => act(async () => { classId = +b.dataset.class; await load(); }); });
    root.querySelectorAll('[data-deltest]').forEach((b) => {
      b.onclick = () => { if (confirm(t('Тестти өчүрөйүнбү?'))) act(async () => { await api('DELETE', `tests/${b.dataset.deltest}`); await load(); }); };
    });
    testForm(ref('newtest'));
    if (classId) await showClass(ref('class'));
  }

  async function showClass(box) {
    const c = await api('GET', `classes/${classId}`);
    const ranked = [...c.students].sort((a, b) => b.xp - a.xp);
    const tested = c.students.filter((s) => s.avg !== null);
    const avg = (list, f) => (list.length ? Math.round(list.reduce((a, s) => a + f(s), 0) / list.length) : 0);
    // Класс боюнча эң кыйын тесттер: орточо жыйынтыгы эң төмөн сабактар
    const by = new Map();
    c.students.forEach((s) => s.tests.forEach(([n, ok, total]) => by.set(n, [...(by.get(n) ?? []), ok / total])));
    const hard = [...by].map(([n, v]) => [n, Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100), v.length]).sort((a, b) => a[1] - b[1]).slice(0, 5);
    box.innerHTML = `<section class="sec"><div class="gtop"><h2 style="margin:0">${esc(c.name)}</h2><span>${t('Катталуу коду')}: <b class="code">${c.code}</b></span></div><p class="sub">${t('Окуучулар кабинетте ушул код менен катталат.')}</p>
<div class="stats"><div><b>${c.students.length}</b><span>${t('окуучу')}</span></div><div><b>${avg(c.students, (s) => s.lessons)}</b><span>${t('орточо өтүлгөн сабак')}</span></div><div><b>${tested.length ? pct(avg(tested, (s) => s.avg)) : '—'}</b><span>${t('тесттердин орточосу')}</span></div><div><b>${avg(c.students, (s) => s.xp)}</b><span>${t('орточо XP')}</span></div></div></section>
<section class="sec"><h2>${t('Окуучулар жана рейтинг')}</h2>${ranked.length ? `<div class="scroll"><table class="tab"><thead><tr><th>№</th><th>${t('Аты-жөнү')}</th><th>${t('Логин')}</th><th>XP</th><th>${t('Сабак')}</th><th>${t('Тест')}</th><th>${t('Акыркы жолу')}</th><th></th></tr></thead><tbody>${ranked.map((s, i) => `<tr><td>${i + 1}</td><td><button class="lnk" data-open="${s.id}">${esc(s.name)}</button></td><td>${esc(s.login)}</td><td>${s.xp}</td><td>${s.lessons} / ${LESSONS.length}</td><td>${pct(s.avg)}</td><td>${s.updated ? when(s.updated) : '—'}</td><td><button class="chip" data-pass="${s.id}">${t('Жаңы пароль')}</button> <button class="chip" data-delst="${s.id}">${t('Өчүрүү')}</button></td></tr>`).join('')}</tbody></table></div><div data-ref="one" role="status"></div>` : `<p class="sub">${t('Азырынча окуучу жок.')}</p><button class="chip" data-delclass>${t('Классты өчүрүү')}</button>`}</section>
${hard.length ? `<section class="sec"><h2>${t('Кыйын болгон темалар')}</h2>${hard.map(([n, p, k]) => `<div class="goal"><span>${n}. ${t(lessonByN(n).title)} <small>(${k} ${t('окуучу')})</small></span><b>${p}%</b></div><progress class="tbar" max="100" value="${p}" aria-label="${n}"></progress>`).join('')}</section>` : ''}
<section class="sec"><h2>${t('Тапшырмалар')}</h2>${c.assignments.map((a) => `<div class="goal"><span><button class="lnk" data-res="${a.id}">${aName(a)}</button>${a.due ? `<br><small>${t('мөөнөтү')}: ${a.due.split('-').reverse().join('.')}</small>` : ''}</span><span><b>${a.done} / ${c.students.length}</b>${a.pending ? ` · <span class="note" style="font-size:22px">${t('текшерүү керек')}: ${a.pending}</span>` : ''} <button class="chip" data-delas="${a.id}">${t('Өчүрүү')}</button></span></div>`).join('') || `<p class="sub">${t('Азырынча тапшырма жок.')}</p>`}
<form class="frm" data-ref="newas"><h3>${t('Жаңы тапшырма')}</h3><label class="fld"><span>${t('Сабак же тест')}</span><select name="what">${data.tests.length ? `<optgroup label="${t('Менин тесттерим')}">${data.tests.map((x) => `<option value="t${x.id}">${esc(x.title)}</option>`).join('')}</optgroup>` : ''}<optgroup label="${t('Сабактар')}">${LESSONS.map((l) => `<option value="l${l.n}">${l.n}. ${t(l.title)}</option>`).join('')}</optgroup></select></label><label class="fld"><span>${t('Мөөнөтү (милдеттүү эмес)')}</span><input type="date" name="due"></label><div class="fb" role="alert"></div><button class="btn y">${t('Класска берүү')}</button></form><div data-ref="results"></div></section>`;
    const ref = (n) => box.querySelector(`[data-ref="${n}"]`);
    onSubmit(ref('newas'), async (d) => {
      await api('POST', 'assignments', { classId, due: d.due, ...(d.what[0] === 't' ? { testId: +d.what.slice(1) } : { lesson: +d.what.slice(1) }) });
      await showClass(box);
    });
    box.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.open) {
        const s = c.students.find((x) => x.id === +d.open);
        ref('one').innerHTML = `<h3 style="margin-top:18px">${esc(s.name)}</h3>${s.tests.length ? s.tests.map(([n, ok, total]) => `<div class="goal"><span>${n}. ${t(lessonByN(n).title)}</span><b>${ok} / ${total}</b></div>`).join('') : `<p class="sub">${t('Тест тапшыра элек.')}</p>`}`;
      } else if (d.pass) {
        const p = prompt(t('Жаңы пароль (кеминде 8 белги):'));
        if (p) act(async () => { await api('POST', `students/${d.pass}`, { password: p }); alert(t('Пароль алмашты. Окуучуга айт.')); });
      } else if (d.delst) {
        if (confirm(t('Окуучунун аккаунту жана бардык жыйынтыктары биротоло өчөт. Улантайынбы?'))) act(async () => { await api('DELETE', `students/${d.delst}`); await load(); });
      } else if (d.delas) {
        if (confirm(t('Тапшырма жана ага берилген жооптор өчөт. Улантайынбы?'))) act(async () => { await api('DELETE', `assignments/${d.delas}`); await showClass(box); });
      } else if ('delclass' in d) {
        if (confirm(t('Классты өчүрөйүнбү?'))) act(async () => { await api('DELETE', `classes/${classId}`); await load(); });
      } else if (d.res) act(() => results(ref('results'), +d.res, box));
    };
  }

  async function results(out, id, classBox) {
    const a = await api('GET', `assignments/${id}`);
    if (a.lesson) {
      out.innerHTML = `<h3>${aName(a)}</h3>${a.students.map((s) => `<div class="goal"><span>${esc(s.name)}</span><b>${s.test ? `${t('тест')} ${s.test[0]} / ${s.test[1]}` : ''} ${s.done ? '✓' : '—'}</b></div>`).join('')}`;
    } else {
      out.innerHTML = `<h3>${esc(a.title)}</h3>${a.students.map((s) => {
        const x = s.submission;
        if (!x) return `<div class="goal"><span>${esc(s.name)}</span><b>—</b></div>`;
        return `<details class="lthink"><summary>${esc(s.name)}: ${x.points.filter((p) => p === 1).length} / ${x.points.length}${x.points.includes(null) ? ` · ${t('текшерүү керек')}` : ''}</summary><form class="frm" data-sub="${x.id}">${a.questions.map((q, i) => `<div class="ex"><b>${i + 1}. ${esc(q.q)}</b><br>${q.type === 'open'
          ? `${esc(x.answers[i]) || '—'}<br>${[['1', t('Туура')], ['0', t('Туура эмес')]].map(([v, n]) => `<label class="pick"><input type="radio" name="p${i}" value="${v}"${String(x.points[i]) === v ? ' checked' : ''}> ${n}</label>`).join('')}`
          : `${esc(q.options[x.answers[i]] ?? '—')} ${x.points[i] ? '✓' : `✗ (${t('туурасы')}: ${esc(q.options[q.answer])})`}`}</div>`).join('')}<label class="fld"><span>${t('Окуучуга комментарий')}</span><textarea name="comment" rows="2" maxlength="1000">${esc(x.comment)}</textarea></label><div class="fb" role="alert"></div><button class="btn y">${t('Бааны сактоо')}</button></form></details>`;
      }).join('') || `<p class="sub">${t('Азырынча окуучу жок.')}</p>`}`;
      out.querySelectorAll('[data-sub]').forEach((f) => onSubmit(f, async (d) => {
        await api('POST', `submissions/${f.dataset.sub}`, { comment: d.comment, points: a.questions.map((q, i) => (d[`p${i}`] === undefined ? null : +d[`p${i}`])) });
        await showClass(classBox);
        await results(classBox.querySelector('[data-ref="results"]'), id, classBox);
      }));
    }
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* Тест түзүү: тандоо суроосу (4 вариантка чейин) же ачык суроо (мугалим өзү текшерет). */
  function testForm(form) {
    let k = 0;
    form.innerHTML = `${field('title', t('Тесттин аталышы'), 'maxlength="120"')}<div data-ref="qs"></div><div class="row" style="margin-top:0"><button type="button" class="chip" data-add="choice">+ ${t('Тандоо суроосу')}</button><button type="button" class="chip" data-add="open">+ ${t('Ачык суроо')}</button></div><div class="fb" role="alert"></div><button class="btn y">${t('Тестти сактоо')}</button>`;
    const qs = form.querySelector('[data-ref="qs"]');
    const add = (type) => {
      const i = k++;
      qs.insertAdjacentHTML('beforeend', `<fieldset data-q="${type}"><legend class="q">${type === 'open' ? t('Ачык суроо') : t('Тандоо суроосу')}</legend><textarea data-text rows="2" required maxlength="500" aria-label="${t('Суроонун тексти')}" placeholder="${t('Суроонун тексти')}"></textarea>${type === 'open' ? '' : `<small>${t('Туура жооптун жанындагы тегеректи белгиле. Бош варианттар эсептелбейт.')}</small>${[0, 1, 2, 3].map((j) => `<div class="optrow"><input type="radio" name="r${i}" value="${j}"${j ? '' : ' checked'} aria-label="${t('Туура')}: ${j + 1}"><input class="txt" data-opt maxlength="200" aria-label="${t('Вариант')} ${j + 1}" placeholder="${t('Вариант')} ${j + 1}"${j < 2 ? ' required' : ''}></div>`).join('')}`}<button type="button" class="chip" data-del>${t('Суроону өчүрүү')}</button></fieldset>`);
    };
    form.onclick = (e) => {
      const d = e.target.dataset;
      if (d.add) add(d.add);
      else if ('del' in d) e.target.closest('fieldset').remove();
    };
    add('choice');
    onSubmit(form, async (d) => {
      const questions = [...qs.children].map((f) => {
        const q = f.querySelector('[data-text]').value;
        if (f.dataset.q === 'open') return { type: 'open', q };
        const opts = [...f.querySelectorAll('[data-opt]')].map((o, j) => ({ j, v: o.value.trim() })).filter((o) => o.v);
        const right = +f.querySelector('input[type=radio]:checked').value;
        return { type: 'choice', q, options: opts.map((o) => o.v), answer: opts.findIndex((o) => o.j === right) };
      });
      await api('POST', 'tests', { title: d.title, questions });
      await load();
    });
  }

  load().catch((e) => { root.innerHTML = `<section class="sec"><p>${esc(e.message)}</p></section>`; });
}
