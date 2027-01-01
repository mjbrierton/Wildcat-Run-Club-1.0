const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

// The same sum the browser does for the html font size on wide screens.
const rootSize = (w, h) => w < 1400 ? 16 : Math.min(24, Math.max(16, Math.min(w / 85.375, h / 41)));

test('screens wider than a Chromebook zoom the whole app with the window, and nothing else changes', () => {
  assert.match(source, /@media \(min-width: 1400px\) \{\s*html \{\s*font-size: clamp\(16px, min\(100vw \/ 85\.375, 100vh \/ 41\), 24px\);/);
  assert.equal(rootSize(1366, 657), 16); // Chromebook: as before
  assert.equal(rootSize(390, 844), 16); // phone
  assert.equal(rootSize(1400, 600), 16); // wide but short: never smaller
  assert.ok(Math.abs(rootSize(1470, 830) - 17.2) < 0.1); // a MacBook window: a bit bigger
  assert.ok(Math.abs(rootSize(1920, 960) - 22.5) < 0.1); // a 1080p monitor: limited by width
  assert.equal(rootSize(2560, 1300), 24); // never past 24px
});

test('big screens name the Classes card instead of the page', () => {
  assert.doesNotMatch(source, />Classes<\/h2>/);
  assert.match(source, /Today's <span class="hidden md:inline">Class <\/span>Progress/);
});
