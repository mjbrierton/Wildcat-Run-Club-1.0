const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = source.indexOf('<div id="view-whywerun"');
const page = source.slice(start, source.indexOf('<!-- EXPANDED PILLAR POP-UP MODAL', start));

test('Why We Run leads with Wiley and one short sentence', () => {
  const text = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  assert.match(text, /Strengthen your body, sharpen your mind, and balance your mood\./);
  assert.match(page, /<use href="#wiley-aha-face"\/>/);
  assert.match(source, /id="wiley-aha-face"/);
  assert.doesNotMatch(page, /Steady Run Pace/i);
});

test('All six reasons still open', () => {
  const cards = [...page.matchAll(/data-why-card="(\w+)" onclick="openWhyWeRunModal\('(\w+)'\)"/g)];
  assert.deepEqual(cards.map(card => card[1]), ['physical', 'mind', 'mood', 'academics', 'self', 'others']);
  cards.forEach(card => assert.equal(card[1], card[2]));
});
