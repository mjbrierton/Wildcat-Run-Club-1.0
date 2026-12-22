const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const context = vm.createContext({
  DEFAULT_TIMER_SECONDS: 135,
  SQUAD_SPOTS_SECONDS: 30,
  getGurneeDateKey: date => date.toISOString().slice(0, 10)
});
vm.runInContext(source.slice(
  source.indexOf('    // Works out what a saved timer should show'),
  source.indexOf('    function showLiveTimer() {')
) + source.slice(source.indexOf('    function getReadyTimer() {'), source.indexOf('    // Works out what a saved timer should show')), context);

const NOW = Date.parse('2026-12-22T15:00:00Z');
let nextId = 0;
const tap = (saved, type, at, seconds, now = at) =>
  context.applyTimerTap(saved, { type, seconds, id: `tap-${nextId++}` }, NOW + at, NOW + now);
const show = (saved, at) => {
  const { running, squad, remaining } = context.resolveLiveTimer(saved, NOW + at);
  return { running, squad, remaining: Math.ceil(remaining) };
};

test('one coach starts, the other pauses and resumes where it stopped', () => {
  const started = tap(null, 'play', 0);
  assert.deepEqual(show(started, 20000), { running: true, squad: false, remaining: 115 });
  const paused = tap(started, 'pause', 20000);
  assert.deepEqual(show(paused, 90000), { running: false, squad: false, remaining: 115 });
  assert.deepEqual(show(tap(paused, 'play', 90000), 100000), { running: true, squad: false, remaining: 105 });
});

test('the run rolls into Squad Spots and then back to ready', () => {
  const started = tap(null, 'play', 0);
  assert.deepEqual(show(started, 134500), { running: true, squad: false, remaining: 1 });
  assert.deepEqual(show(started, 135000), { running: true, squad: true, remaining: 30 });
  assert.deepEqual(show(started, 165000), { running: false, squad: false, remaining: 135 });
});

test('two coaches tapping at once both count, and double pause stays paused', () => {
  const started = tap(null, 'play', 0);
  const plusFive = tap(started, 'adjust', 10000, 5);
  assert.deepEqual(show(tap(plusFive, 'pause', 9900, 0, 10100), 60000), { running: false, squad: false, remaining: 130 });
  assert.equal(tap(tap(started, 'pause', 10000), 'pause', 10050), undefined);
});

test('an old offline tap loses to a newer one, and a retried tap counts once', () => {
  const restarted = tap(null, 'play', 60000);
  assert.equal(tap(restarted, 'stop', 1000, 0, 61000), undefined);
  const once = context.applyTimerTap(null, { type: 'adjust', seconds: 5, id: 'same' }, NOW, NOW);
  assert.equal(context.applyTimerTap(once, { type: 'adjust', seconds: 5, id: 'same' }, NOW, NOW + 1000), undefined);
});

test('minus to zero moves on, and a timer paused yesterday starts fresh', () => {
  const started = tap(tap(null, 'adjust', 0, -132), 'play', 0);
  assert.deepEqual(show(tap(started, 'adjust', 500, -5), 500), { running: true, squad: true, remaining: 30 });
  const paused = tap(tap(null, 'play', 0), 'pause', 5000);
  assert.deepEqual(show(paused, 24 * 3600 * 1000), { running: false, squad: false, remaining: 135 });
});
