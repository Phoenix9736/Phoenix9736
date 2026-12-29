/** Validate the released data and the cross-links used in the learner UI. */
import assert from 'node:assert/strict';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';

const root = new URL('../', import.meta.url);
const file = path => new URL(path, root);
const read = path => readFileSync(file(path), 'utf8');
const json = path => JSON.parse(read(path));
const words = json('dist/words.json');
const grammar = ['basic', 'mid', 'advanced'].flatMap(
  level => json('lessons/grammar-' + level + '.json')
);

const app = read('dist/app.js');
new Script(app, { filename: 'app.js' });
new Script(read('dist/icons.js'), { filename: 'icons.js' });

// Read the two JSON literals without executing browser code.
function index(name) {
  const prefix = 'const ' + name + '=';
  const line = app.split('\n').find(line => line.startsWith(prefix));
  assert.ok(line?.endsWith(';'), 'Cannot find ' + name + ' in app.js');
  return JSON.parse(line.slice(prefix.length, -1));
}
const linked = index('lessonWords');
const readings = index('annotated');
assert.equal(grammar.length, linked.length, 'Missing lesson links');
const terms = new Set();
const pairs = new Set();
const levels = [5, 4, 3, 2, 1];

for (const [id, row] of words.entries()) {
  const [level, word, kana, zh, , , , , alternatives] = row;
  const label = 'Word ' + id + ' ' + word;
  assert.ok(row.length === 9 && Array.isArray(alternatives), label);
  assert.ok(level === 0 || levels.includes(level), label);
  assert.ok([word, kana, zh].every(text => typeof text === 'string' && text.trim()), label);
  const key = JSON.stringify([word, kana]);
  assert.ok(!pairs.has(key), 'Duplicate ' + key);
  pairs.add(key);
  for (const spelling of [word, ...alternatives]) terms.add(spelling);
}

const business = app.match(/const biz='([^']+)'/)[1].split(' ');
for (const word of business) assert.ok(terms.has(word), 'Unknown topic word ' + word);
const plain = text => text.replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
for (const [id, row] of grammar.entries()) {
  const [level, title, , , , example, , distractors] = row;
  const label = 'Lesson ' + id + ' ' + title;
  assert.ok(row.length === 9 && levels.includes(level), label);
  assert.ok(row.slice(1).every(value => typeof value === 'string' && value.trim()), label);
  const parts = example.match(/^([^【】]*)【([^【】]+)】([^【】]*)$/u);
  assert.ok(parts, 'Expected exactly one blank in ' + label);
  const choices = [parts[2], ...distractors.split('|')];
  assert.equal(choices.length, 3, label);
  assert.ok(choices.every(x => x.trim()) && new Set(choices).size === 3, label);
  if (level >= 4 || readings[id]) {
    assert.ok(Array.isArray(readings[id]), 'Missing furigana in ' + label);
    assert.deepEqual(readings[id].map(plain), parts.slice(1), label);
  }
  assert.ok(linked[id].length && linked[id].every(
    key => Number.isInteger(key) && words[key]
  ), 'Invalid word link in ' + label);
}

// Make sure the example in the README still opens the right lesson.
const sample = grammar.findIndex(row => row[0] === 2 && row[1] === '〜次第');
assert.ok(linked[sample]?.some(i => words[i][1] === '見積書'));
for (const level of levels) {
  const n = words.filter(w => w[0] === level).length;
  const m = grammar.filter(g => g[0] === level).length;
  assert.ok(n && m);
  console.log('N' + level, n, 'words,', m, 'lessons');
}
for (const path of ['index.html', 'base.css', 'bird.svg', 'coast.webp',
                    'sparrow.webp', 'NOTICE.txt', 'lucide-license.txt']) {
  assert.ok(statSync(file('dist/' + path)).size > 0, path);
}
if (process.argv.includes('--build')) {
  writeFileSync(file('dist/grammar.json'), JSON.stringify(grammar));
}
assert.deepEqual(json('dist/grammar.json'), grammar, 'Run node tools/check.mjs --build');
console.log('OK:', words.length, 'entries,', grammar.length, 'lessons,',
            linked.flat().length, 'links,', business.length, 'topic words');
