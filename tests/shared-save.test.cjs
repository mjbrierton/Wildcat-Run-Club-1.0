const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));

function scoreboard() {
  return {
    activeRoundId: 'r', activeTab: 'quicklook', projectorMode: false, classBadges: {},
    rounds: [{ id: 'r', completed: false, entries: ['tiger', 'puma'].map(id => ({
      id, classes: [{ classId: id, points: 5, streak: 0, status: 'Please Update' }]
    })) }]
  };
}

function coachDevice() {
  const context = vm.createContext({
    applyDailyRollover: () => false, evaluateAllBadges() {}, noteReachedClassGoals() {}, saveStateLocally() {},
    recordStandings() {}, recordBadgeCheckIn() {}, firebaseApplyingRemote: false,
    getGurneeDateKey: () => '2027-01-05',
    ensureBadgeProgress: () => ({ streaks: {}, streakDates: {}, checkInsByRound: {} })
  });
  vm.runInContext([
    between('    function normalizeStateData(', '    function loadState('),
    between('    const DEVICE_VIEW_KEYS = [', '    let state = loadState();'),
    `var state = ${JSON.stringify(scoreboard())};`,
    between('    function getRoundById(', '    function getUnfinishedRound('),
    between('    function findOpenClassResult(', '    function exportCSV('),
    between('    const RECENT_CHANGE_LIMIT', '    function sendSharedChange('),
    between('    function applySharedChange(', '    let lastSaveErrorAt')
  ].join('\n'), context);
  return context;
}

const points = shared => Array.from(shared.rounds[0].entries.map(entry => entry.classes[0].points));
const plusOne = (device, id) => () => device.applyClassPoints('r', id, id, 1);
const checkIn = (device, id) => () => device.applyClassResultStatus('r', id, id, 'Yes');

test('two coaches scoring at the same moment both keep their points', () => {
  const [a, b] = [coachDevice(), coachDevice()];
  let shared = a.applySharedChange(scoreboard(), plusOne(a, 'tiger'), 'a1');
  shared = b.applySharedChange(shared, plusOne(b, 'puma'), 'b1');
  shared = b.applySharedChange(shared, plusOne(b, 'tiger'), 'b2');
  assert.deepEqual(points(shared), [7, 6]);
});

test('two coaches checking in the same class give it one point', () => {
  const [a, b] = [coachDevice(), coachDevice()];
  const shared = a.applySharedChange(scoreboard(), checkIn(a, 'tiger'), 'a1');
  assert.equal(b.applySharedChange(shared, checkIn(b, 'tiger'), 'b1'), undefined);
  assert.deepEqual(points(shared), [6, 5]);
});

test('a point resent after a Wi-Fi drop counts once', () => {
  const a = coachDevice();
  const shared = a.applySharedChange(scoreboard(), plusOne(a, 'tiger'), 'a1');
  assert.equal(a.applySharedChange(shared, plusOne(a, 'tiger'), 'a1'), undefined);
});

test('saving a score leaves the shared timer and this device alone', () => {
  const a = coachDevice();
  const before = a.state;
  const shared = a.applySharedChange({ ...scoreboard(), liveTimer: { running: true } }, plusOne(a, 'tiger'), 'a1');
  assert.deepEqual(shared.liveTimer, { running: true });
  assert.equal(a.state, before);
  assert.equal(a.firebaseApplyingRemote, false);
});

test('no save replaces the whole scoreboard', () => {
  assert.doesNotMatch(source, /firebaseStateRef\.set\(/);
  assert.doesNotMatch(source, /saveState\(\);/);
});
