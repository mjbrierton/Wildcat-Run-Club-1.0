const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));

// One class with 5 points and a 2-day streak, and a coach's taps on it.
function board() {
  const context = vm.createContext({
    today: '2027-01-05', recordStandings() {},
    state: {
      rounds: [{ id: 'r', completed: false, entries: [{ id: 'e', classes: [
        { classId: 'tiger', points: 5, streak: 2, missedDays: 1, status: 'Please Update' }
      ] }] }],
      classBadges: {},
      badgeProgress: { version: 1, pointBaselines: {}, streaks: { tiger: 2 }, streakDates: { tiger: '2027-01-04' } }
    }
  });
  vm.runInContext([
    'function getGurneeDateKey() { return today; }',
    between('    function ensureClassBadgeStore(', '    function persistBadgeMigrationIfAllowed('),
    between('    function recordBadgeCheckIn(', '    function getEntryTotalPoints('),
    between('    function getRoundById(', '    // Rounds launched under'),
    between('    function findOpenClassResult(', '    function exportCSV(')
  ].join('\n'), context);
  return {
    context,
    mark: status => context.applyClassResultStatus('r', 'e', 'tiger', status),
    add: points => context.applyClassPoints('r', 'e', 'tiger', points),
    now: () => {
      const { points, streak, missedDays, status } = context.state.rounds[0].entries[0].classes[0];
      return [points, streak, missedDays, status, context.state.badgeProgress.streaks.tiger];
    }
  };
}
const START = [5, 2, 1, 'Please Update', 2];

for (const [name, tap] of [['Yes', b => b.mark('Yes')], ['+', b => b.add(1)], ['No', b => b.mark('No')]]) {
  test(`${name}, then Not Updated, puts the class back where it was`, () => {
    const b = board();
    tap(b);
    b.mark('Please Update');
    assert.deepEqual(b.now(), START);
  });
}

test('Yes, Not Updated, Yes counts one point and one streak day', () => {
  const b = board();
  ['Yes', 'Please Update', 'Yes'].forEach(b.mark);
  assert.deepEqual(b.now(), [6, 3, 1, 'Yes', 3]);
});

test('switching between Yes and No keeps only the last answer', () => {
  const b = board();
  ['Yes', 'No'].forEach(b.mark);
  assert.deepEqual(b.now(), [5, 0, 2, 'No', 0]);
  b.mark('Yes');
  assert.deepEqual(b.now(), [6, 3, 1, 'Yes', 3]);
});

test('extra points stay, and a point already removed by hand is not removed twice', () => {
  const extra = board();
  [1, 1, 1].forEach(extra.add);
  extra.mark('Please Update');
  assert.equal(extra.now()[0], 7);
  const byHand = board();
  [1, -1].forEach(byHand.add);
  byHand.mark('Please Update');
  assert.deepEqual(byHand.now(), START);
});

test('a new day never takes back an earlier day', () => {
  const b = board();
  b.mark('Yes');
  b.context.today = '2027-01-06';
  b.context.state.rounds[0].entries[0].classes[0].status = 'Please Update'; // the daily rollover
  b.mark('Yes');
  assert.deepEqual(b.now(), [7, 4, 1, 'Yes', 4]);
  b.mark('Please Update');
  assert.deepEqual(b.now(), [6, 3, 1, 'Please Update', 3]);
});

test('answers saved before this update are left alone', () => {
  const b = board();
  Object.assign(b.context.state.rounds[0].entries[0].classes[0], { status: 'Yes', points: 6, streak: 3 });
  b.mark('Please Update');
  assert.deepEqual(b.now().slice(0, 2), [6, 3]);
});

test('the reset and delete buttons only open the "are you sure?" box', () => {
  assert.doesNotMatch(source, /onclick="(resetAllDemoData|deleteRound)\(/);
  assert.match(between('    function askToResetAllData(', '    function resetAllDemoData('), /mustType: true/);
  assert.match(between('    function deleteCurrentRound(', '    function deleteRound('), /askBeforeDanger\(/);
});
