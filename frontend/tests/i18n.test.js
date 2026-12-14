/* Котормолор толукпу: коддогу ар бир t('…') ачкычынын орусчасы жана англисчеси болушу керек.
   Өзүнчө иштетсе (node tests/i18n.test.js --list), котормосу жок ачкычтарды тизмелейт. */
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import dict from '../src/i18n/dict.js';
import { LESSONS, SECTIONS } from '../src/data/lessons.js';
import { TOPICS } from '../src/data/topics.js';

const keys = new Set([...LESSONS.map((l) => l.title), ...SECTIONS.map((s) => s.title), ...TOPICS.map((x) => x.title)]);
for (const f of readdirSync('src', { recursive: true })) {
  if (!f.endsWith('.js') || f.endsWith('dict.js')) continue;
  const code = readFileSync(`src/${f}`, 'utf8');
  for (const m of code.matchAll(/(?<![\w.$])(?:t|tr)\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) keys.add(m[2].replace(/\\(.)/g, '$1'));
}
for (const m of readFileSync('index.html', 'utf8').matchAll(/data-t>([^<]+)</g)) keys.add(m[1]);

const vars = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
const missing = [...keys].filter((k) => !dict[k]);

if (process.argv.includes('--list')) console.log(missing.join('\n'));

test('бардык ачкычтардын котормосу бар', () => assert.deepEqual(missing, []));
test('орусчасы да, англисчеси да толтурулган, {орундары} дал келет', () => {
  for (const [k, v] of Object.entries(dict)) {
    assert.equal(v.length, 2, k);
    v.forEach((s) => { assert.ok(s, k); assert.equal(vars(s), vars(k), k); });
    assert.doesNotMatch(v[1], /[а-яөүң]/i, `англисчеде кирилл тамгасы: ${k}`);
    assert.doesNotMatch(v[0], /[өүң]/i, `орусчада кыргыз тамгасы: ${k}`);
  }
});
test('ашыкча ачкыч жок', () => assert.deepEqual(Object.keys(dict).filter((k) => !keys.has(k)), []));

test('dict.js ичинде бир ачкыч эки жолу жазылган эмес', () => {
  const all = [...readFileSync('src/i18n/dict.js', 'utf8').matchAll(/^ {2}(['"])((?:\\.|(?!\1).)*)\1:/gm)].map((m) => m[2]);
  assert.deepEqual(all.filter((k, i) => all.indexOf(k) !== i), []);
});

/* Темалар (корголгон мазмун): котормолор topics/<slug>/text.js ичинде, коддо L('…') аркылуу. */
const topicDirs = readdirSync('src/topics').filter((d) => !d.startsWith('_'));
for (const slug of topicDirs) {
  test(`topics/${slug}: ар бир L('…') котормосу бар, ашыкчасы жок`, async () => {
    const { TEXT } = await import(`../src/topics/${slug}/text.js`);
    const used = new Set();
    for (const f of readdirSync(`src/topics/${slug}`)) {
      if (f === 'text.js') continue;
      const code = readFileSync(`src/topics/${slug}/${f}`, 'utf8');
      for (const m of code.matchAll(/(?<![\w.$])L\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) used.add(m[2].replace(/\\(.)/g, '$1'));
      // L()'га оролбогон кыргызча текст калбасын (комментарийлерден башка)
      const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/(?<![\w.$])L\(\s*(['"])(?:\\.|(?!\1).)*\1/g, '');
      assert.doesNotMatch(bare, /[а-яөүң]/i, `topics/${slug}/${f}: котормосуз кирилл текст`);
    }
    assert.deepEqual([...used].filter((k) => !TEXT[k]), [], 'котормосу жок');
    assert.deepEqual(Object.keys(TEXT).filter((k) => !used.has(k)), [], 'ашыкча');
    for (const [k, v] of Object.entries(TEXT)) {
      assert.equal(v.length, 2, k);
      v.forEach((s) => { assert.ok(s, k); assert.equal(vars(s), vars(k), k); });
      assert.doesNotMatch(v[1], /[а-яөүң]/i, `англисчеде кирилл тамгасы: ${k}`);
      assert.doesNotMatch(v[0], /[өүң]/i, `орусчада кыргыз тамгасы: ${k}`);
    }
  });
}

/* Оюндардын мазмуну: games/ru.js жана en.js kyrgyzcha ky.js менен бирдей түзүлүштө болушу керек. */
test('games/ru.js жана en.js ky.js менен бирдей түзүлүштө, тили туура', async () => {
  const ky = await import('../src/games/ky.js');
  for (const [l, bad] of [['ru', /[өүң]/i], ['en', /[а-яёөүң]/i]]) {
    const g = await import(`../src/games/${l}.js`);
    assert.deepEqual(Object.keys(g).sort(), Object.keys(ky).sort(), l);
    for (const k of ['formula', 'riddle', 'mistake', 'logic']) {
      assert.equal(g[k].length, ky[k].length, `${l}.${k}`);
      g[k].forEach((row, i) => { assert.equal(row.length, ky[k][i].length, `${l}.${k}[${i}]`); row.forEach((s) => assert.doesNotMatch(s, bad, `${l}.${k}[${i}]: ${s}`)); });
    }
    assert.equal(g.picture.length, ky.picture.length, `${l}.picture`);
    g.picture.forEach(([svg, name]) => { assert.doesNotMatch(name, bad, name); assert.doesNotMatch(svg.match(/aria-label="([^"]*)"/)?.[1] ?? '', bad, svg.slice(0, 80)); });
    assert.deepEqual(g.quest.rooms.map((r) => r.a), ky.quest.rooms.map((r) => r.a), `${l}.quest жооптору`);
    for (const s of [g.quest.intro, g.quest.win, ...g.quest.rooms.flatMap((r) => [r.title, r.q, r.h])]) assert.doesNotMatch(s, bad, s);
  }
});
