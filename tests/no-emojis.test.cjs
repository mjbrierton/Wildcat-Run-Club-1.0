const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the app has no emojis', () => {
  const found = source.match(/[\p{Emoji_Presentation}\uFE0F\u20E3\u23CF-\u23FA\u25B6\u25C0\u2194]/gu) || [];
  assert.deepEqual(found, []);
});

test('every drawing used in the page exists', () => {
  const drawn = new Set(Array.from(source.matchAll(/<symbol id="icon-([\w-]+)"/g), match => match[1]));
  const used = [
    ...source.matchAll(/href="#icon-([\w-]+)"/g),
    ...source.matchAll(/drawnIcon\('([\w-]+)'/g),
    ...source.matchAll(/^\s+icon: '([\w-]+)',?$/gm)
  ].map(match => match[1]).filter(name => !/^([45]th|name)$/.test(name));
  assert.deepEqual(used.filter(name => !drawn.has(name)), []);
});
