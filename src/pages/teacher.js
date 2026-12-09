/* Мугалимдин кабинети (#teacher): мугалим жана админ гана. Окуучулардын тизмеси жана прогресси, кыйын темалар,
   тапшырмалар жана тесттер, жоопторду баалоо, окуу материалдарын жүктөө.
   Маршрутту main.js жабат, ал эми маалыматты RLS коргойт: окуучу бул суроолорду өзү жөнөтсө да, башкалардыкын ала албайт. */
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';
import { AppError } from '../core/api.js';
import { esc } from '../core/ui.js';
import * as account from '../core/account.js';
import { LESSONS, lessonByN } from '../data/lessons.js';
import { badge, fullName, resultsHtml, resultsOf } from './account.js';
import { when } from './me.js';

const pct = (v) => (v === null ? '—' : `${v}%`);
const fail = (e) => `<p class="fb show b">${AppError.from(e).message}</p>`;
const lessonOptions = (empty) => `<option value="">${empty}</option>${LESSONS.map((l) => `<option value="${l.n}">${l.n}. ${t(l.title)}</option>`).join('')}`;
async function must(q) {
  const { data, error } = await q;
  if (error) throw AppError.from(error);
  return data;
}

/** Окуучулар жана алардын жыйынтыктары (админдин панели да колдонот). */
export async function loadStudents() {
  const sb = account.db();
  const [people, states, rows] = await Promise.all([
    must(sb.from('profiles').select('id, first_name, last_name, email, access_status, avatar_url, created_at').eq('role', 'student').order('last_name')),
    must(sb.from('user_state').select('user_id, xp, updated_at')),
    must(sb.from('user_progress').select('user_id, topic_id, completed, test_ok, test_total')),
  ]);
  const st = new Map(states.map((s) => [s.user_id, s]));
  return people.map((p) => {
    const mine = rows.filter((r) => r.user_id === p.id);
    const tests = mine.filter((r) => r.test_total);
    return { ...p, xp: st.get(p.id)?.xp ?? 0, updated: st.get(p.id)?.updated_at ?? null, lessons: mine.filter((r) => r.completed).length, rows: mine,
      avg: tests.length ? Math.round((tests.reduce((a, r) => a + r.test_ok / r.test_total, 0) / tests.length) * 100) : null };
  });
}

/** Бир окуучунун толук жыйынтыгы box ичине. */
export async function showStudent(box, s) {
  box.innerHTML = `<div class="ex"><h3>${fullName(s)} ${badge(s.access_status)}</h3><div data-ref="r"><p class="sub">${t('Жүктөлүүдө…')}</p></div></div>`;
  try { box.querySelector('[data-ref="r"]').innerHTML = resultsHtml(await resultsOf(s.id)); } catch (e) { box.querySelector('[data-ref="r"]').innerHTML = fail(e); }
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

export function mountTeacher(root) {
  root.innerHTML = `<h1 class="ltitle">${icon('GraduationCap', 30)} ${t('Мугалимдин кабинети')}</h1><p class="sub">${t('Окуучулардын прогресси, тапшырмалар жана окуу материалдары.')}</p>
<section class="sec"><h2>${t('Окуучулар')}</h2><input type="search" data-ref="q" aria-label="${t('Окуучу издөө')}" placeholder="${t('Аты же email боюнча издөө')}"><div data-ref="stats"></div><div data-ref="list"><p class="sub">${t('Жүктөлүүдө…')}</p></div><div data-ref="one" role="status"></div></section>
<section class="sec"><h2>${t('Кыйын болгон темалар')}</h2><div data-ref="hard"></div></section>
<section class="sec"><h2>${t('Тапшырмалар')}</h2><div data-ref="tasks"></div><details class="lthink"><summary>${t('Жаңы тапшырма же тест')}</summary><form class="frm" data-ref="newtask"></form></details><div data-ref="results"></div></section>
<section class="sec"><h2>${t('Окуу материалдары')}</h2><div data-ref="mats"></div><details class="lthink"><summary>${t('Материал жүктөө')}</summary><form class="frm" data-ref="newmat"></form></details></section>`;
  const ref = (n) => root.querySelector(`[data-ref="${n}"]`);
  let students = [];

  async function loadAll() {
    try {
      students = await loadStudents();
    } catch (e) { ref('list').innerHTML = fail(e); return; }
    paintStudents();
    paintHard();
    tasks();
    materials();
  }

  function paintStudents() {
    const q = ref('q').value.trim().toLowerCase();
    const shown = students.filter((s) => !q || `${s.first_name} ${s.last_name} ${s.email}`.toLowerCase().includes(q)).sort((a, b) => b.xp - a.xp);
    const ok = students.filter((s) => s.access_status === 'approved');
    const tested = ok.filter((s) => s.avg !== null);
    const avg = (list, f) => (list.length ? Math.round(list.reduce((a, s) => a + f(s), 0) / list.length) : 0);
    ref('stats').innerHTML = `<div class="stats"><div><b>${ok.length}</b><span>${t('уруксаты бар окуучу')}</span></div><div><b>${avg(ok, (s) => s.lessons)}</b><span>${t('орточо өтүлгөн сабак')}</span></div><div><b>${tested.length ? pct(avg(tested, (s) => s.avg)) : '—'}</b><span>${t('тесттердин орточосу')}</span></div><div><b>${avg(ok, (s) => s.xp)}</b><span>${t('орточо XP')}</span></div></div>`;
    ref('list').innerHTML = shown.length ? `<div class="scroll"><table class="tab"><thead><tr><th>№</th><th>${t('Аты-жөнү')}</th><th>Email</th><th>${t('Абалы')}</th><th>XP</th><th>${t('Сабак')}</th><th>${t('Тест')}</th><th>${t('Акыркы жолу')}</th></tr></thead><tbody>${shown.map((s, i) => `<tr><td>${i + 1}</td><td><button class="lnk" data-open="${s.id}">${fullName(s)}</button></td><td>${esc(s.email)}</td><td>${badge(s.access_status)}</td><td>${s.xp}</td><td>${s.lessons} / ${LESSONS.length}</td><td>${pct(s.avg)}</td><td>${s.updated ? when(s.updated) : '—'}</td></tr>`).join('')}</tbody></table></div>` : `<p class="sub">${t('Азырынча окуучу жок.')}</p>`;
  }
  ref('q').oninput = paintStudents;
  ref('list').onclick = (e) => { const b = e.target.closest('[data-open]'); if (b) showStudent(ref('one'), students.find((s) => s.id === b.dataset.open)); };

  function paintHard() {
    const by = new Map();
    students.forEach((s) => s.rows.filter((r) => r.test_total).forEach((r) => by.set(r.topic_id, [...(by.get(r.topic_id) ?? []), r.test_ok / r.test_total])));
    const hard = [...by].map(([n, v]) => [n, Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100), v.length]).sort((a, b) => a[1] - b[1]).slice(0, 5);
    ref('hard').innerHTML = hard.length ? hard.map(([n, p, k]) => `<div class="goal"><span>${n}. ${t(lessonByN(n).title)} <small>(${k} ${t('окуучу')})</small></span><b>${p}%</b></div><progress class="tbar" max="100" value="${p}" aria-label="${n}"></progress>`).join('') : `<p class="sub">${t('Окуучулар тест тапшыргандан кийин бул жерде көрүнөт.')}</p>`;
  }

  /* ---------- тапшырмалар ---------- */
  async function tasks() {
    const sb = account.db();
    try {
      const me = account.getUser();
      const [list, subs] = await Promise.all([must(sb.from('teacher_tasks').select('id, teacher_id, title, description, lesson, due, created_at').order('created_at', { ascending: false })), must(sb.from('task_submissions').select('task_id, points'))]);
      const approved = students.filter((s) => s.access_status === 'approved').length;
      ref('tasks').innerHTML = list.length ? list.map((x) => {
        const mine = subs.filter((s) => s.task_id === x.id);
        const pending = mine.filter((s) => s.points.includes(null)).length;
        const doneLesson = x.lesson ? students.filter((s) => s.rows.some((r) => r.topic_id === x.lesson && r.completed)).length : 0;
        return `<div class="goal"><span><button class="lnk" data-res="${x.id}">${esc(x.title)}</button>${x.lesson ? ` · ${x.lesson}. ${t(lessonByN(x.lesson).title)}` : ''}${x.due ? `<br><small>${t('мөөнөтү')}: ${x.due.split('-').reverse().join('.')}</small>` : ''}</span><span><b>${x.lesson && !mine.length ? doneLesson : mine.length} / ${approved}</b>${pending ? ` · <span class="note" style="font-size:22px">${t('текшерүү керек')}: ${pending}</span>` : ''} ${x.teacher_id === me.id || me.role === 'admin' ? `<button class="chip" data-del="${x.id}">${t('Өчүрүү')}</button>` : ''}</span></div>`;
      }).join('') : `<p class="sub">${t('Азырынча тапшырма жок.')}</p>`;
    } catch (e) { ref('tasks').innerHTML = fail(e); }
  }
  ref('tasks').onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.del) {
      if (!confirm(t('Тапшырма жана ага берилген жооптор өчөт. Улантайынбы?'))) return;
      try { await must(account.db().from('teacher_tasks').delete().eq('id', +b.dataset.del)); } catch (x) { alert(x.message); }
      tasks();
    } else if (b.dataset.res) results(+b.dataset.res);
  };

  async function results(id) {
    const out = ref('results');
    try {
      const sb = account.db();
      const [task, subs] = await Promise.all([must(sb.rpc('get_task', { task: id })), must(sb.from('task_submissions').select('id, user_id, answers, points, comment, created_at').eq('task_id', id))]);
      const who = new Map(students.map((s) => [s.id, s]));
      if (!task.questions) {
        const did = students.filter((s) => s.rows.some((r) => r.topic_id === task.lesson && r.completed));
        out.innerHTML = `<h3>${esc(task.title)}</h3>${students.filter((s) => s.access_status === 'approved').map((s) => `<div class="goal"><span>${fullName(s)}</span><b>${did.includes(s) ? '✓' : '—'}</b></div>`).join('')}`;
        return;
      }
      out.innerHTML = `<h3>${esc(task.title)}</h3>${subs.map((x) => `<details class="lthink"><summary>${who.has(x.user_id) ? fullName(who.get(x.user_id)) : '—'}: ${x.points.filter((p) => p === 1).length} / ${x.points.length}${x.points.includes(null) ? ` · ${t('текшерүү керек')}` : ''}</summary><form class="frm" data-sub="${x.id}">${task.questions.map((q, i) => `<div class="ex"><b>${i + 1}. ${esc(q.q)}</b><br>${q.type === 'open'
        ? `${esc(x.answers[i]) || '—'}<br>${[['1', t('Туура')], ['0', t('Туура эмес')]].map(([v, n]) => `<label class="pick"><input type="radio" name="p${i}" value="${v}"${String(x.points[i]) === v ? ' checked' : ''}> ${n}</label>`).join('')}`
        : `${esc(q.options[x.answers[i]] ?? '—')} ${x.points[i] ? '✓' : `✗ (${t('туурасы')}: ${esc(q.options[q.answer])})`}`}</div>`).join('')}<label class="fld"><span>${t('Окуучуга комментарий')}</span><textarea name="comment" rows="2" maxlength="1000">${esc(x.comment)}</textarea></label><div class="fb" role="alert"></div><button class="btn y">${t('Бааны сактоо')}</button></form></details>`).join('') || `<p class="sub">${t('Азырынча эч ким тапшырган жок.')}</p>`}`;
      out.querySelectorAll('[data-sub]').forEach((f) => {
        f.onsubmit = async (e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(f));
          try {
            await must(sb.rpc('grade_submission', { sub: +f.dataset.sub, points: task.questions.map((q, i) => (d[`p${i}`] === undefined ? null : +d[`p${i}`])), note: d.comment }));
            await tasks();
            await results(id);
          } catch (x) { const fb = f.querySelector('.fb'); fb.className = 'fb show b'; fb.textContent = x.message; }
        };
      });
    } catch (e) { out.innerHTML = fail(e); }
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* Жаңы тапшырма: сабак, өз тести (тандоо жана ачык суроолор) же экөө тең. */
  function taskForm(form) {
    let k = 0;
    form.innerHTML = `<label class="fld"><span>${t('Аталышы')}</span><input name="title" maxlength="120" required></label><label class="fld"><span>${t('Түшүндүрмө (милдеттүү эмес)')}</span><textarea name="description" rows="2" maxlength="2000"></textarea></label>
<div class="two2"><label class="fld"><span>${t('Сабак (милдеттүү эмес)')}</span><select name="lesson">${lessonOptions('—')}</select></label><label class="fld"><span>${t('Мөөнөтү (милдеттүү эмес)')}</span><input type="date" name="due"></label></div>
<h3>${t('Тест (милдеттүү эмес)')}</h3><div data-ref="qs"></div><div class="row" style="margin-top:0"><button type="button" class="chip" data-add="choice">+ ${t('Тандоо суроосу')}</button><button type="button" class="chip" data-add="open">+ ${t('Ачык суроо')}</button></div><div class="fb" role="alert"></div><button class="btn y">${t('Тапшырманы сактоо')}</button>`;
    const qs = form.querySelector('[data-ref="qs"]');
    const add = (type) => {
      const i = k++;
      qs.insertAdjacentHTML('beforeend', `<fieldset data-q="${type}"><legend class="q">${type === 'open' ? t('Ачык суроо') : t('Тандоо суроосу')}</legend><textarea data-text rows="2" required maxlength="500" aria-label="${t('Суроонун тексти')}" placeholder="${t('Суроонун тексти')}"></textarea>${type === 'open' ? '' : `<small>${t('Туура жооптун жанындагы тегеректи белгиле. Бош варианттар эсептелбейт.')}</small>${[0, 1, 2, 3].map((j) => `<div class="optrow"><input type="radio" name="r${i}" value="${j}"${j ? '' : ' checked'} aria-label="${t('Туура')}: ${j + 1}"><input class="txt" data-opt maxlength="200" aria-label="${t('Вариант')} ${j + 1}" placeholder="${t('Вариант')} ${j + 1}"${j < 2 ? ' required' : ''}></div>`).join('')}`}<button type="button" class="chip" data-delq>${t('Суроону өчүрүү')}</button></fieldset>`);
    };
    form.onclick = (e) => {
      const d = e.target.dataset;
      if (d.add) add(d.add);
      else if ('delq' in d) e.target.closest('fieldset').remove();
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const fb = form.querySelector('.fb');
      const d = Object.fromEntries(new FormData(form));
      const questions = [...qs.children].map((f) => {
        const q = f.querySelector('[data-text]').value.trim();
        if (f.dataset.q === 'open') return { type: 'open', q };
        const opts = [...f.querySelectorAll('[data-opt]')].map((o, j) => ({ j, v: o.value.trim() })).filter((o) => o.v);
        const right = +f.querySelector('input[type=radio]:checked').value;
        return { type: 'choice', q, options: opts.map((o) => o.v), answer: opts.findIndex((o) => o.j === right) };
      });
      const bad = !d.title.trim() || questions.some((q) => !q.q || (q.type === 'choice' && (q.options.length < 2 || q.answer < 0)));
      if (bad) { fb.className = 'fb show b'; fb.textContent = new AppError('bad_test').message; return; }
      try {
        await must(account.db().from('teacher_tasks').insert({ title: d.title.trim(), description: d.description.trim(), lesson: d.lesson ? +d.lesson : null, due: d.due || null, questions: questions.length ? questions : null }));
        form.closest('details').open = false;
        taskForm(form);
        tasks();
      } catch (x) { fb.className = 'fb show b'; fb.textContent = x.message; }
    };
  }
  taskForm(ref('newtask'));

  /* ---------- материалдар: Supabase Storage, materials/<мугалимдин id>/… ---------- */
  async function materials() {
    try {
      const me = account.getUser();
      const list = await must(account.db().from('teacher_materials').select('id, teacher_id, title, description, lesson, file_path, file_name, created_at').order('created_at', { ascending: false }));
      ref('mats').innerHTML = list.length ? list.map((m) => `<div class="goal"><span><b>${esc(m.title)}</b>${m.lesson ? ` · ${t('{n}-сабак', { n: m.lesson })}` : ''}${m.file_name ? ` · ${esc(m.file_name)}` : ''}${m.description ? `<br><small>${esc(m.description)}</small>` : ''}<br><small>${when(m.created_at)}</small></span>${m.teacher_id === me.id || me.role === 'admin' ? `<button class="chip" data-delmat="${m.id}">${t('Өчүрүү')}</button>` : ''}</div>`).join('') : `<p class="sub">${t('Азырынча материал жок.')}</p>`;
      ref('mats').onclick = async (e) => {
        const id = e.target.closest('[data-delmat]')?.dataset.delmat;
        if (!id || !confirm(t('Материалды өчүрөйүнбү?'))) return;
        const m = list.find((x) => x.id === +id);
        try {
          if (m.file_path) await must(account.db().storage.from('materials').remove([m.file_path]));
          await must(account.db().from('teacher_materials').delete().eq('id', m.id));
        } catch (x) { alert(x.message); }
        materials();
      };
    } catch (e) { ref('mats').innerHTML = fail(e); }
  }
  const mat = ref('newmat');
  mat.innerHTML = `<label class="fld"><span>${t('Аталышы')}</span><input name="title" maxlength="120" required></label><label class="fld"><span>${t('Түшүндүрмө (милдеттүү эмес)')}</span><textarea name="description" rows="2" maxlength="1000"></textarea></label><div class="two2"><label class="fld"><span>${t('Сабак (милдеттүү эмес)')}</span><select name="lesson">${lessonOptions('—')}</select></label><label class="fld"><span>${t('Файл (20 МБ чейин, милдеттүү эмес)')}</span><input type="file" name="file"></label></div><div class="fb" role="alert"></div><button class="btn y">${icon('Upload', 18)} ${t('Жүктөө')}</button>`;
  mat.onsubmit = async (e) => {
    e.preventDefault();
    const fb = mat.querySelector('.fb');
    const d = Object.fromEntries(new FormData(mat));
    const file = d.file?.size ? d.file : null;
    mat.querySelector('button.btn').disabled = true;
    try {
      if (!d.title.trim()) throw new AppError('required');
      if (file && file.size > 20 * 1024 * 1024) throw new AppError('too_big');
      let path = null;
      if (file) {
        path = `${account.getUser().id}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_').slice(-80)}`;
        await must(account.db().storage.from('materials').upload(path, file, { contentType: file.type || 'application/octet-stream' }));
      }
      await must(account.db().from('teacher_materials').insert({ title: d.title.trim(), description: d.description.trim(), lesson: d.lesson ? +d.lesson : null, file_path: path, file_name: file?.name.slice(0, 200) ?? null }));
      mat.reset();
      fb.className = 'fb show g';
      fb.textContent = t('Материал жүктөлдү.');
      materials();
    } catch (x) { fb.className = 'fb show b'; fb.textContent = AppError.from(x).message; }
    mat.querySelector('button.btn').disabled = false;
  };

  loadAll();
  return loadAll;
}
