/* Лабораториянын сүйрөө тактасы (SVG). Буюмдарды чычкан же манжа менен сүйрөйт;
   басканда же Enter менен буюм кийинки ылайыктуу орунга, акырында кайра текчеге өтөт.

   mountBoard(box, {
     h,                                        // бийиктиги (туурасы ар дайым 480)
     label,                                    // тактанын аты (экран окугуч үчүн)
     tokens: [{ id, name, svg }],              // svg — борбору (0, 0) болгон чийме
     home: (token, i) => [x, y],               // текчедеги орду
     zones: [{ id, x, y, w, h, max, accept, swap }], // max — канча буюм батат; swap — жаңысы эскисин сүрүп чыгарат
     place: (zoneId, i, token, at) => [x, y],  // орундагы i-буюмдун координатасы
     draw: (at) => 'svg',                      // фон; at = Map(tokenId → zoneId)
     onChange: (at) => {},
   }) → { at, refresh, reset } */
import { decimal } from './i18n.js';

const NS = 'http://www.w3.org/2000/svg';

export function mountBoard(box, o) {
  box.innerHTML = `<svg class="dboard" viewBox="0 0 480 ${o.h}" role="group" aria-label="${o.label}"><g data-bg></g><g data-tokens></g></svg>`;
  const svg = box.querySelector('svg');
  const bg = svg.querySelector('[data-bg]');
  const layer = svg.querySelector('[data-tokens]');
  const at = new Map();
  const nodes = new Map();

  const inside = (zoneId) => [...at].filter(([, z]) => z === zoneId).map(([id]) => id);
  const fits = (zone, token) => (!zone.accept || zone.accept(token))
    && inside(zone.id).filter((id) => id !== token.id).length < (zone.max ?? Infinity);

  function refresh() {
    bg.innerHTML = o.draw(at);
    o.tokens.forEach((k, i) => {
      const zone = at.get(k.id);
      const [x, y] = zone ? o.place(zone, inside(zone).indexOf(k.id), k, at) : o.home(k, i);
      nodes.get(k.id).setAttribute('transform', `translate(${x} ${y})`);
    });
  }
  function move(token, zone) {
    at.delete(token.id);
    if (zone?.swap) inside(zone.id).forEach((id) => at.delete(id));
    if (zone) at.set(token.id, zone.id);
    refresh();
    o.onChange?.(at);
  }
  function cycle(token) {
    const cur = o.zones.findIndex((z) => z.id === at.get(token.id));
    move(token, o.zones.slice(cur + 1).find((z) => fits(z, token)));
  }
  const point = (e) => {
    const m = svg.getScreenCTM();
    return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d];
  };

  o.tokens.forEach((k) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'tok');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', k.name);
    g.dataset.id = k.id;
    g.innerHTML = k.svg;
    layer.append(g);
    nodes.set(k.id, g);
    let start = null;
    let moved = false;
    g.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      start = point(e);
      moved = false;
      g.setPointerCapture(e.pointerId);
    });
    g.addEventListener('pointermove', (e) => {
      if (!start) return;
      const [x, y] = point(e);
      if (!moved && Math.hypot(x - start[0], y - start[1]) < 6) return;
      moved = true;
      g.setAttribute('transform', `translate(${x} ${y})`);
    });
    g.addEventListener('pointerup', (e) => {
      if (!start) return;
      start = null;
      if (!moved) return cycle(k);
      const [x, y] = point(e);
      move(k, o.zones.find((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h && fits(z, k)));
    });
    g.addEventListener('pointercancel', () => { start = null; refresh(); });
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      cycle(k);
    });
  });
  refresh();
  return { at, refresh, reset() { at.clear(); refresh(); o.onChange?.(at); } };
}

/** Жазуусу бар жүк: борбору (0, 0). */
export const block = (w, h, fill, text, color = '#1d2b4f') => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="#1d2b4f" stroke-width="2"/><text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="${color}">${text}</text>`;
/** Борборлоштурулган SVG тексти. */
export const txt = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="17" fill="currentColor" text-anchor="middle" ${o}>${s}</text>`;
/** Санды d орунга тегеректеп, үтүр менен жазат. */
export const num = (x, d = 1) => decimal((Math.round(x * 10 ** d) / 10 ** d).toString()).replace('-', '−');
