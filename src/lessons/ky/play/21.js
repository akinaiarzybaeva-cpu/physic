/* 21-сабак. Оюн: аркан тартышта эки топту түзүү. Тажрыйба: үч динамометр жана тең аракеттүүчү күч. */
import { B, D, P, R, W, Y, arrow, box, circ, line, path, row, t } from '../../art.js';
import { block, mountBoard, num } from '../../../core/board.js';
import { art, film, ground } from './_move.js';

/* kids — балдардын күчү (Н), base — сол жакта мурунтан турган күч, need — керектүү күч (+ оңго, − солго) */
const ROUNDS = [
  { kids: [300, 200, 100], need: 0, hint: 'Эки тараптын күчтөрү барабар болсун: бардыгы 600 Н, демек ар бир жакка 300 Н.', why: '300 = 200 + 100. Күчтөр теңдешти, аркан ордунда.' },
  { kids: [250, 200, 150, 100], need: 100, hint: 'Бардыгы 700 Н. Оңдо 400, солдо 300 болсо, айырмасы 100 Н.', why: '(250 + 150) − (200 + 100) = 100 Н оңго.' },
  { kids: [400, 250, 150, 100], need: -200, hint: 'Бардыгы 900 Н. Сол жак 200 Н га күчтүүрөөк болсун: 550 жана 350.', why: '(400 + 150) − (250 + 100) = 200 Н солго.' },
  { kids: [350, 300, 200, 150], need: 300, hint: 'Бардыгы 1000 Н. Эки санды тап: суммасы 1000, айырмасы 300.', why: '650 − 350 = 300 Н оңго.' },
  { kids: [300, 250, 200, 150], base: 500, need: 0, hint: 'Солдо мугалимдин 500 Н күчү бар. Бардыгы 1400 Н — ар бир жакка 700 Н.', why: '500 + 200 = 300 + 250 + 150 = 700 Н.' },
];
const goalText = (f) => (f ? `тең аракеттүүчү күч <b>${Math.abs(f)} Н</b>, <b>${f > 0 ? 'оңго' : 'солго'}</b> багытталсын` : 'аркан <b>ордунан жылбасын</b>');

export const game = {
  title: 'Аркан тартыш',
  rule: 'Балдарды сол же оң топко сүйрөп кой (же бас: биринчи басуу — сол, экинчиси — оң). <b>Баары катышсын</b>. Анан белги бер.',
  rounds: ROUNDS,
  play({ stage, win, miss }, r) {
    stage.innerHTML = `<p class="q">${r.base ? `Сол топто мугалим турат: ${r.base} Н. ` : ''}Топторду түз: ${goalText(r.need)}.</p><div data-pic></div><button class="btn y" data-ok style="margin-top:14px">🏁 Тарткыла!</button>`;
    const pic = stage.querySelector('[data-pic]');
    let shift = 0;
    const team = (at, z) => r.kids.reduce((s, f, i) => s + (at.get(String(i)) === z ? f : 0), z === 'left' ? r.base || 0 : 0);
    const b = mountBoard(pic, {
      h: 290, label: 'Аркан, сол топ жана оң топ',
      tokens: r.kids.map((f, i) => ({ id: String(i), name: `Бала, ${f} Н`, svg: block(92, 38, [Y, B, P, W][i], `☺ ${f} Н`) })),
      home: (k, i) => [240 + (i - (r.kids.length - 1) / 2) * 112, 262],
      zones: [{ id: 'left', x: 0, y: 0, w: 232, h: 226 }, { id: 'right', x: 248, y: 0, w: 232, h: 226 }],
      place: (z, i) => [(z === 'left' ? 64 : 316) + (i % 2) * 100, 62 + Math.floor(i / 2) * 46],
      draw: () => art(t(116, 28, r.base ? `Сол топ (+ ${r.base} Н)` : 'Сол топ', 'currentColor', 17), t(364, 28, 'Оң топ', 'currentColor', 17), line(240, 8, 240, 140, '5 6'),
        `<g stroke-width="5">${path('M16 178 H464', 'none', '#b07a2a')}</g>`, path(`M${240 + shift} 178 v26 l-18 -8 l18 -8`, R), ground(216), line(240, 208, 240, 224), circ(240 + shift, 178, 5, D)),
    });
    stage.querySelector('[data-ok]').onclick = () => {
      if (b.at.size < r.kids.length) return miss('Бардык балдар катышсын: ар бирин бир топко кой.');
      const f = team(b.at, 'right') - team(b.at, 'left');
      const far = Math.max(-150, Math.min(150, f * 0.4));
      film(stage, f ? 1.2 : 0.5, (k) => { shift = far * Math.min(1, k / 1.2) ** 2; b.refresh(); }, () => {
        if (f === r.need) { pic.inert = true; return win(r.why); }
        shift = 0;
        b.refresh();
        return miss(`Солдо ${team(b.at, 'left')} Н, оңдо ${team(b.at, 'right')} Н. Тең аракеттүүчүсү: ${f ? `${Math.abs(f)} Н ${f > 0 ? 'оңго' : 'солго'}` : '0'}. ${r.hint}`);
      });
      return undefined;
    };
  },
};

/** Динамометр: x — илмегинин учу, dir — багыты (1 оңго, −1 солго), f — көрсөтүүсү (20 Н чейин). */
const meter = (x, y, dir, f, fill, name) => {
  const a = x + dir * (24 + f), far = a + dir * 130;
  const at = (n) => a + dir * (14 + n * 5);
  return line(x, y, a, y) + box(Math.min(a, far), y - 15, 130, 30, fill) + row(5, (i) => `<line x1="${at(i * 5)}" x2="${at(i * 5)}" y1="${y - 15}" y2="${y - 6}" stroke="${D}" stroke-width="1.5"/>`)
    + `<line x1="${at(f)}" x2="${at(f)}" y1="${y - 13}" y2="${y + 13}" stroke="#c8102e" stroke-width="4"/>` + t((a + far) / 2, y - 22, `${name} ${num(f)} Н`, 'currentColor', 16);
};
const net = (p) => p.F1 + p.d * p.F2;

export const lab = {
  title: 'үч динамометр',
  goal: 'Арабаны эки динамометр тартат. Үчүнчүсү аны ордунда кармап турат — анын көрсөтүүсү тең аракеттүүчү күчкө барабар.',
  model: {
    h: 246, label: 'Рельстеги араба жана үч динамометр',
    params: [
      { k: 'F1', label: 'F₁ (оңго)', min: 0, max: 10, value: 6, unit: 'Н' },
      { k: 'F2', label: 'F₂', min: 0, max: 10, value: 4, unit: 'Н' },
      { k: 'd', label: 'F₂ багыты', options: [[1, 'F₁ менен бир багытта'], [-1, 'F₁ ге каршы']], value: 1 },
    ],
    draw(p) {
      const f = net(p);
      return ground(236) + box(196, 24, 88, 190, '#cfd8e6') + circ(216, 222, 12, W) + circ(264, 222, 12, W)
        + meter(284, 62, 1, p.F1, Y, 'F₁') + meter(p.d > 0 ? 284 : 196, 122, p.d, p.F2, B, 'F₂')
        + (f ? meter(f > 0 ? 196 : 284, 184, f > 0 ? -1 : 1, Math.abs(f), P, 'кармаган') : t(90, 190, 'кармоонун кереги жок', 'currentColor', 15))
        + (f ? arrow(240 - Math.sign(f) * 8, 150, 240 + Math.sign(f) * (10 + Math.abs(f) * 1.4), 150) : '') + t(240, 100, f ? `F = ${num(Math.abs(f))} Н` : 'F = 0', D, 16);
    },
    out: (p) => [['F₁', `${p.F1} Н`], ['F₂', `${p.F2} Н`], ['Тең аракеттүүчү F', `${Math.abs(net(p))} Н${net(p) ? (net(p) > 0 ? ' оңго' : ' солго') : ''}`]],
    note: (p) => (p.d > 0 ? `Бир багытта — кошобуз: ${p.F1} + ${p.F2} = ${net(p)} Н.` : `Каршы багытта — чоңунан кичинесин кемитебиз: ${Math.max(p.F1, p.F2)} − ${Math.min(p.F1, p.F2)} = ${Math.abs(net(p))} Н.`),
  },
  tasks: [
    { num: 'F₁ = 8 Н, F₂ = 5 Н жана ал F₁ ге каршы багытталган. Кармаган динамометр канчаны көрсөтөт?', a: 3, u: 'Н', h: 'Багытты «каршы» кылып, көрсөтүүнү оку.', e: '8 − 5 = 3 Н.' },
    { num: 'F₁ = 7 Н, экөө бир багытта тартат. Кармаган динамометр 13 Н көрсөтүш үчүн F₂ канча болот?', a: 6, u: 'Н', h: 'F₂ слайдерин жылдырып изде же 13 − 7 кыл.', e: '7 + 6 = 13 Н.' },
  ],
};
