import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allWords, phoneWords, PROOF } from '../site/words.js';

const slots = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
test('every line exists in both languages with the same blanks', () => {
  for (const [key, pair] of [...Object.entries(allWords), ...Object.entries(phoneWords), ...Object.entries(PROOF)]) {
    assert.equal(pair.length, 2, key);
    assert.ok(pair[0] && pair[1], key);
    assert.equal(slots(pair[0]), slots(pair[1]), key);
  }
});
test('every word the pages ask for exists', () => {
  for (const file of ['index.html', 'app.html', 'home.js', 'app.js', 'billform.js', 'download/index.html', 'download/download.js']) {
    const source = readFileSync(new URL(`../site/${file}`, import.meta.url), 'utf8');
    for (const [, key] of source.matchAll(/(?:\bt\('|data-t="|data-alt=")(\w+)['"]/g)) assert.ok(allWords[key], `${file}: ${key}`);
  }
});
