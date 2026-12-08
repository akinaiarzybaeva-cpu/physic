/* Котормолор толукпу: коддогу ар бир t('…') ачкычынын орусчасы жана англисчеси болушу керек.
   Өзүнчө иштетсе (node tests/i18n.test.js --list), котормосу жок ачкычтарды тизмелейт. */
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import dict from '../src/i18n/dict.js';
import { LESSONS, SECTIONS } from '../src/data/lessons.js';

const keys = new Set([...LESSONS.map((l) => l.title), ...SECTIONS.map((s) => s.title)]);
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
