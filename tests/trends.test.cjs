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

test('the copied score history ends on matching class and round totals', () => {
  const history = vm.runInNewContext(`(${between('const TRENDS_HISTORY = ', 'const TRENDS_RUN_DAYS').replace('const TRENDS_HISTORY = ', '').trim().replace(/;$/, '')})`);
  history.forEach(row => assert.equal(row.v.length, 12));
  assert.equal(history.find(row => row.label === 'R1 End').v.reduce((s, n) => s + n, 0), 149);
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
