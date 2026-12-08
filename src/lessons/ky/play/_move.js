/* 16-сабактан баштап оюндарга жана тажрыйбаларга жалпы: кыска тасма жана фигуралар. */
import { B, D, W, Y, box, circ, line, t } from '../../art.js';

/** Тасманы sec секунд ойнотот: step(өткөн убакыт). Ойноп жатканда stage басылбайт, аягында done() чакырылат. */
export function film(stage, sec, step, done) {
  const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = performance.now();
  const screen = stage.firstElementChild;
  stage.inert = true;
  const frame = () => {
    if (!screen.isConnected) { stage.inert = false; return; }
    const k = quick || stage.closest('[hidden]') ? sec : Math.min(sec, (performance.now() - from) / 1000);
    step(k);
    if (k < sec) { requestAnimationFrame(frame); return; }
    stage.inert = false;
    done();
  };
  frame();
}

/** Сүйрөө тактасынын (core/board.js) фонуна art.js фигураларын кошуу үчүн. */
export const art = (...parts) => `<g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${parts.flat(9).join('')}</g>`;

export const ground = (y, x1 = 10, x2 = 470) => line(x1, y, x2, y);
/** Араба: x — ортосу, y — жердин деңгээли. */
export const cart = (x, y, w = 80, fill = B, label = '') => box(x - w / 2, y - 52, w, 36, fill) + circ(x - w / 2 + 18, y - 9, 8, W) + circ(x + w / 2 - 18, y - 9, 8, W) + (label ? t(x, y - 28, label, D, 16) : '');
/** Киши: x — ортосу, y — бутунун деңгээли, lean — денесинин жантайышы (px). */
export const person = (x, y, fill = Y, lean = 0) => line(x, y - 30, x - 10, y) + line(x, y - 30, x + 10, y) + line(x, y - 30, x + lean * 0.8, y - 60) + line(x + lean * 0.5, y - 50, x + lean + 14, y - 42) + circ(x + lean, y - 70, 10, fill);
export const tree = (x, y) => line(x, y, x, y - 34) + circ(x, y - 50, 20, '#93d3a2');
/** x'ти 0…m аралыгына айлантат: кыймыл экрандан чыкпайт. */
export const wrap = (x, m) => ((x % m) + m) % m;
