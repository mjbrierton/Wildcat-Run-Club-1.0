const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = source.indexOf('<div id="view-whywerun"');
const page = source.slice(start, source.indexOf('<!-- EXPANDED PILLAR POP-UP MODAL', start));

test('Why We Run leads with the Woodland crest and one short sentence', () => {
  const text = page.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  assert.match(text, /Strengthen your body, sharpen your mind, and balance your mood\./);
  assert.match(page, /class="why-crest" role="img" aria-label="Woodland Wildcats crest"/);
  assert.match(page, />WOODLAND<\/textPath>[\s\S]*>WILDCATS<\/textPath>/);
  assert.match(page, /<use href="#crest-w"/);
  assert.match(source, /<g id="crest-w">/);
  assert.doesNotMatch(source, /wiley-aha-face/);
  assert.doesNotMatch(page, /Steady Run Pace/i);
});

test('the Why? button and the More menu show the crest icon, with no yellow until the page is open', () => {
  const button = source.slice(source.indexOf('<button id="bottom-nav-whywerun"'), source.indexOf('</button>', source.indexOf('<button id="bottom-nav-whywerun"')));
  assert.match(button, /<use href="#crest-icon-small"\/>/);
  assert.match(button, /<use href="#crest-icon-full"\/>/);
  const row = source.slice(source.indexOf('<button id="tab-btn-whywerun"'), source.indexOf('</button>', source.indexOf('<button id="tab-btn-whywerun"')));
  assert.match(row, /<use href="#crest-icon-small"\/>/);
  const icons = source.slice(source.indexOf('<symbol id="crest-icon-full"'), source.indexOf('</symbol>', source.indexOf('<symbol id="crest-icon-small"')));
  assert.doesNotMatch(icons, /#f2c14e|#fbbf24|#ffd84d|#fcd34d/i);
  assert.doesNotMatch(icons, /small-paw/); // a simple crest: rings and the W, no paw
  // The 100 x 70 W sits dead center: translate + half its scaled size = 50 both ways.
  for (const [, x, y, k] of icons.matchAll(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/g)) {
    assert.equal(Number(x) + 50 * Number(k), 50);
    assert.equal(Number(y) + 35 * Number(k), 50);
  }
  assert.match(source, /\.crest-icon \{ --crest-trim: #94efcc; \}/);
  assert.match(source, /\.is-active \.crest-icon \{ --crest-trim: #f2c14e; \}/);
});

test('All six reasons still open', () => {
  const cards = [...page.matchAll(/data-why-card="(\w+)" onclick="openWhyWeRunModal\('(\w+)'\)"/g)];
  assert.deepEqual(cards.map(card => card[1]), ['physical', 'mind', 'mood', 'academics', 'self', 'others']);
  cards.forEach(card => assert.equal(card[1], card[2]));
});
