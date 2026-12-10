/* Кайра колдонулуучу UI бөлүктөрү: баскыч, feedback, слайдер, суроо-тест. */

import { decimal, t } from './i18n.js';

/** Санды бир орунга чейин тегеректеп, үтүр менен жазат: 3.6 → «3,6». */
export const fmt = (x) => decimal((Math.round(x * 10) / 10).toString());

/** Колдонуучу жазган текстти HTML'ге коопсуз коёт. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** ★★☆ сыяктуу жылдыз сабы. */
export const starsText = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(max - n);

/** Баскычтын HTML'и. variant: '' (кара-көк) же 'y' (сары). */
export function button(label, { variant = '', id = '' } = {}) {
  return `<button class="btn${variant ? ' ' + variant : ''}"${id ? ` id="${id}"` : ''}>${label}</button>`;
}

/**
 * Feedback кутусун көрсөтөт.
 * box  — .fb элементи; ok — туура/туура эмес; html — текст;
 * next — {label, onClick} берилсе, астына баскыч кошулат.
 */
export function feedback(box, ok, html, next) {
  box.className = 'fb show ' + (ok ? 'g' : 'b');
  box.innerHTML = html + (next ? ` <div style="margin-top:10px">${button(next.label)}</div>` : '');
  if (next) box.querySelector('.btn').onclick = next.onClick;
}

/** Слайдердин HTML'и: белги + range + output. Output'тун id'си — `${id}-out`. */
export function slider({ id, label, min, max, step = 1, value }) {
  return `<div class="sl"><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"><output id="${id}-out"></output></div>`;
}

/**
 * Тажрыйба үчүн график (SVG). SVG өз өлчөмүн CSS'тен алат (.fig > svg).
 * opts = {
 *   x: { max, step, label },  y: { max, step, label },   // октор, мис. label: 't, с'
 *   line: [[x0, y0], [x1, y1]],                           // кызыл сызык (милдеттүү эмес)
 *   point: [x, y] | null,                                 // сары чекит + пунктир (милдеттүү эмес)
 *   overflow: 'текст',                                    // point жок болсо көрсөтүлөт
 *   curves: [{ pts: [[x, y], ...], color }],              // ийри сызыктар (милдеттүү эмес)
 *   ref: { line: [[x0, y0], [x1, y1]], label }            // салыштыруу үчүн пунктир сызык (милдеттүү эмес)
 * }
 * SVG жашырылган болсо (туурасы 0) эч нерсе чийилбейт — ResizeObserver менен кайра чакыр.
 */
export function plot(svg, { x, y, line, point, overflow, ref, curves }) {
  const W = svg.clientWidth;
  const H = svg.clientHeight;
  if (!W) return;
  const L = 44, B = 34, R = 14, T = 14;
  const sx = (v) => L + (v / x.max) * (W - L - R);
  const sy = (v) => H - B - (v / y.max) * (H - B - T);
  let s = '';
  for (let v = 0; v <= y.max * 1.001; v += y.step) s += `<line x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}" stroke="currentColor" stroke-opacity=".15"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end" font-size="12" fill="currentColor">${fmt(v)}</text>`;
  for (let v = 0; v <= x.max * 1.001; v += x.step) s += `<text x="${sx(v)}" y="${H - B + 18}" text-anchor="middle" font-size="12" fill="currentColor">${fmt(v)}</text>`;
  s += `<text x="${W - R}" y="${H - 4}" text-anchor="end" font-size="12" fill="currentColor">${x.label}</text><text x="${L}" y="${T - 2}" font-size="12" fill="currentColor">${y.label}</text>`;
  s += `<line x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}" stroke="currentColor" stroke-width="2"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="currentColor" stroke-width="2"/>`;
  if (ref) {
    const [[rx0, ry0], [rx1, ry1]] = ref.line;
    s += `<line x1="${sx(rx0)}" y1="${sy(ry0)}" x2="${sx(rx1)}" y2="${sy(ry1)}" stroke="currentColor" stroke-opacity=".6" stroke-width="2" stroke-dasharray="7 6"/>`;
    if (ref.label) s += `<text x="${sx(rx1) - 4}" y="${sy(ry1) + 16}" text-anchor="end" font-size="12" fill="currentColor">${ref.label}</text>`;
  }
  if (line) s += `<line x1="${sx(line[0][0])}" y1="${sy(line[0][1])}" x2="${sx(line[1][0])}" y2="${sy(line[1][1])}" stroke="var(--red)" stroke-width="3.5" stroke-linecap="round"/>`;
  (curves || []).forEach((c) => { if (c.pts.length) s += `<polyline points="${c.pts.map(([a, b]) => `${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join(' ')}" fill="none" stroke="${c.color}" stroke-width="3" stroke-linejoin="round"/>`; });
  if (point) {
    const [px, py] = point;
    s += `<line x1="${sx(px)}" y1="${sy(0)}" x2="${sx(px)}" y2="${sy(py)}" stroke="currentColor" stroke-dasharray="4 4"/><line x1="${L}" y1="${sy(py)}" x2="${sx(px)}" y2="${sy(py)}" stroke="currentColor" stroke-dasharray="4 4"/><circle cx="${sx(px)}" cy="${sy(py)}" r="6" fill="#ffd84d" stroke="#1d2b4f" stroke-width="2"/>`;
  } else if (overflow) {
    s += `<text x="${W - R - 4}" y="${T + 16}" text-anchor="end" font-size="12" fill="currentColor">${overflow}</text>`;
  }
  svg.innerHTML = s;
}

/**
 * Тандоо суроолорунан турган тест.
 * questions: [{ q, options: [...], answer: индекс, explain }]
 * onFinish(correct, total, restart) — жыйынтыкты көрсөтүү үчүн чакырылат.
 */
export function choiceQuiz(box, questions, { onFinish }) {
  let qi = 0;
  let correct = 0;
  const restart = () => { qi = 0; correct = 0; show(); };

  function show() {
    if (qi >= questions.length) return onFinish(correct, questions.length, restart);
    const { q, options, answer, explain } = questions[qi];
    box.innerHTML = `<p class="sub" style="margin:0">${t('Суроо')} ${qi + 1} / ${questions.length}</p><p class="q">${q}</p>`
      + `<div class="opts">${options.map((x, i) => `<button class="opt" data-i="${i}">${x}</button>`).join('')}</div><div class="fb"></div>`;
    const opts = box.querySelectorAll('.opt');
    opts.forEach((b) => (b.onclick = () => {
      const ok = +b.dataset.i === answer;
      if (ok) correct++;
      opts.forEach((x) => (x.disabled = true));
      b.classList.add(ok ? 'good' : 'bad');
      opts[answer].classList.add('good');
      feedback(box.querySelector('.fb'), ok, `<b>${ok ? t('Туура!') : t('Туура эмес.')}</b> ${explain}`, {
        label: qi < questions.length - 1 ? `${t('Кийинки суроо')} →` : `${t('Жыйынтык')} →`,
        onClick: () => { qi++; show(); },
      });
    }));
  }

  show();
  return { restart };
}
