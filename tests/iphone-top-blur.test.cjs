const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('the gap for the iPhone status bar blur is 0 except on new iPhones', () => {
  assert.match(source, /html \{[^}]*--top-blur-gap: 0px;/);
  assert.match(source, /@supports \(-webkit-touch-callout: none\) and \(anchor-name: --a\) \{\s*html \{\s*--top-blur-gap: min\(44px, calc\(env\(safe-area-inset-top, 0px\) \* 10\)\);/);
});

test('the page, the timer remote and the More menu all start below the blur', () => {
  const page = source.match(/\n    body \{[^}]*\}/)[0];
  const remote = source.match(/#mobile-timer-dialog\.mobile-timer-fullscreen #timer-card-section \{[^}]*\}/)[0];
  const menu = source.match(/<aside id="left-sidebar"[^>]*>/)[0];
  for (const part of [page, remote, menu]) {
    assert.match(part, /env\(safe-area-inset-top, 0px\) \+ [^;]*var\(--top-blur-gap\)/);
  }
});
