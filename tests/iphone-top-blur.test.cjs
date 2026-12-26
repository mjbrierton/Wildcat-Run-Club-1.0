const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('newly added iPhone icons start the page below the clock', () => {
  assert.match(source, /<meta name="apple-mobile-web-app-status-bar-style" content="default" \/>/);
});

test('a solid, fixed, full-width strip replaces the blur on the page and in the timer remote', () => {
  const strip = source.match(/\n    \.status-bar-color \{[^}]*\}/)[0];
  for (const rule of ['position: fixed', 'top: 0', 'left: 0', 'right: 0', 'height: 12px', 'pointer-events: none', 'background-color: #0a291a', 'background-clip: text']) {
    assert.ok(strip.includes(rule), rule);
  }
  assert.equal(source.match(/<div class="status-bar-color" aria-hidden="true"><\/div>/g).length, 2);
  assert.match(source, /<div id="mobile-timer-dialog-content"[^>]*>\s*<div class="status-bar-color"/);
});

test('icons added earlier still start below the blur, and everything else has no gap', () => {
  assert.match(source, /html \{[^}]*--top-blur-gap: 0px;/);
  assert.match(source, /@supports \(-webkit-touch-callout: none\) and \(anchor-name: --a\) \{\s*html \{\s*--top-blur-gap: min\(44px, calc\(env\(safe-area-inset-top, 0px\) \* 10\)\);/);
  const page = source.match(/\n    body \{[^}]*\}/)[0];
  const remote = source.match(/#mobile-timer-dialog\.mobile-timer-fullscreen #timer-card-section \{[^}]*\}/)[0];
  const menu = source.match(/<aside id="left-sidebar"[^>]*>/)[0];
  for (const part of [page, remote, menu]) {
    assert.match(part, /env\(safe-area-inset-top, 0px\) \+ [^;]*var\(--top-blur-gap\)/);
  }
});

test('the opening logo moves up by half the clock area, to match the startup picture', () => {
  assert.match(source, /top: calc\(-1 \* max\(0px, var\(--clock-height, 0px\) - 2 \* env\(safe-area-inset-top, 0px\)\)\);/);
  assert.ok(source.indexOf("setProperty('--clock-height'") < source.indexOf('<div id="mobile-opening-splash"'));
});

test('pulling past the end of a page on a phone never shows black', () => {
  const touch = source.match(/@media \(hover: none\) and \(pointer: coarse\) \{\s*html \{[\s\S]*?\n    \}/)[0];
  assert.match(touch, /overscroll-behavior-y: none;/);
  assert.match(touch, /html,\s*body \{\s*background-color: #0a291a !important;/);
  assert.match(source, /<meta name="theme-color" media="\(hover: none\) and \(pointer: coarse\)" content="#0a291a" \/>\s*<meta name="theme-color" content="#050a08" \/>/);
});
