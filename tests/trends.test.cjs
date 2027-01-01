const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));

test('a day is saved only when points change', () => {
  const context = vm.createContext({ getGurneeDateKey: () => '2027-01-05', getRoundById: () => context.state.rounds[0] });
  context.state = { activeRoundId: 'r', rounds: [{ entries: [{ classes: [{ classId: 'a', points: 5, status: 'Yes' }] }] }] };
  vm.runInContext(between('    function getTrendsTotals()', '    let pendingSharedSaves'), context);
  context.recordDailyPoints(context.getTrendsTotals());
  assert.equal(context.state.dailyPoints, undefined);
  context.recordDailyPoints({ a: 4 });
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.dailyPoints)), { '2027-01-05': { round: 'r', totals: { a: 5 }, ran: 1 } });
});

test('effort and bounce back come from saved check-ins and daily points', () => {
  const context = vm.createContext({ ALL_CLASSES: [{ id: 'a' }], state: {
    effort: { '2027-01-06': { a: 4 }, '2027-01-05': { a: 3, b: 9 } },
    dailyPoints: { '2027-01-05': { ran: 1, totals: { a: 5 } }, '2027-01-06': { ran: 1, totals: { a: 5 } }, '2027-01-07': { ran: 1, totals: { a: 6 } } }
  } });
  vm.runInContext(between('    function trendsAverage(', '    const TRENDS_ICONS'), context);
  assert.deepEqual(Array.from(context.getEffortDays(), d => [d.date, d.values.join()].join()), ['2027-01-05,3', '2027-01-06,4']);
  assert.deepEqual({ ...context.getBounceBack() }, { misses: 1, back: 1 });
});

test('choosing effort saves it for that day without touching points', () => {
  const context = vm.createContext({ state: {} });
  vm.runInContext(between('    function applyEffort(', '    // While fixing, tapping'), context);
  assert.equal(context.applyEffort('2027-01-05', 'a', 4), true);
  assert.equal(context.applyEffort('2027-01-05', 'a', 4), false);
  assert.deepEqual(JSON.parse(JSON.stringify(context.state)), { effort: { '2027-01-05': { a: 4 } } });
  context.applyEffort('2027-01-05', 'a', 0);
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.effort)), { '2027-01-05': {} });
});

test('time of day groups classes by run order, with no clock times in the code', () => {
  const context = vm.createContext({
    ALL_CLASSES: ['4th', '5th'].flatMap(grade => [1, 2, 3, 4, 5, 6].map(n => ({ id: `${grade}-${n}`, grade })))
  });
  vm.runInContext(between('    function getTimeBlocks(', '    function renderTrendsTimeCard'), context);
  assert.deepEqual(Array.from(context.getTimeBlocks(), b => b.ids.join()),
    ['5th-1,5th-2,5th-3', '5th-4,5th-5,5th-6', '4th-1,4th-2,4th-3', '4th-4,4th-5,4th-6']);
  assert.doesNotMatch(source, /classTimes/);
});

test('bars are zoomed a little so small gaps show', () => {
  const context = vm.createContext({});
  vm.runInContext(between('    function getTrendsBarHeights(', '    function trendsBars('), context);
  assert.deepEqual(Array.from(context.getTrendsBarHeights([10.6, 12.4, 0])), [91, 130, 0]);
  assert.deepEqual(Array.from(context.getTrendsBarHeights([3, 3])), [130, 130]);
});

test('a picked Heart Meter locks once the fix window is over', () => {
  const saved = [];
  const context = vm.createContext({ state: { effort: { d: { a: 4 } } }, effortFixUntil: {}, effortOpenId: '', homeBoardOpen: false,
    getGurneeDateKey: () => 'd', saveState: () => saved.push(1), redrawEffort: () => {} });
  vm.runInContext(between('    function applyEffort(', '    // Grouped by run order'), context);
  context.setEffort('a', 2);
  assert.equal(context.state.effort.d.a, 4);
  assert.equal(saved.length, 0);
});
