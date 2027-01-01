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

test('class times come from the database, never from the code', () => {
  const inputs = [['one', '08:00'], ['two', '14:00'], ['three', '']].map(([id, value]) => ({ value, dataset: { classTime: id } }));
  const context = vm.createContext({
    ALL_CLASSES: [{ id: 'one' }, { id: 'two' }, { id: 'three' }],
    document: { querySelectorAll: () => inputs }
  });
  vm.runInContext(between('    function readClassTimeInputs(', '    async function saveClassTimes') + between('    function getTimeBlocks(', '    function renderTrendsTimeCard'), context);
  const times = context.readClassTimeInputs();
  assert.deepEqual({ ...times }, { one: '8:00', two: '14:00' });
  assert.deepEqual(Array.from(context.getTimeBlocks(times), b => b.ids.join()), ['one', '', 'two']);
  assert.match(source, /ref\('classTimes'\)/);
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
  vm.runInContext(between('    function applyEffort(', '    // Class start times are private.'), context);
  context.setEffort('a', 2);
  assert.equal(context.state.effort.d.a, 4);
  assert.equal(saved.length, 0);
});
