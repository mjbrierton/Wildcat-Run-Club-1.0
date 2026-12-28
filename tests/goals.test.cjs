const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const goalsCode = slice('    const POINT_GOALS', '    // CLASSES PAGE:');
const context = vm.createContext({});
vm.runInContext([
  'let totals, progress, store;',
  'const setUp = (points, streak, earned, baseline = 0) => { totals = points; progress = { pointBaselines: { a: baseline }, streaks: { a: streak } }; store = Object.fromEntries(earned.map(id => [id, {}])); };',
  'const ensureBadgeProgress = () => progress; const ensureClassBadgeStore = () => store; const isBadgeRemoved = () => false; const getClassAllTimePoints = () => totals;',
  slice('    const ROAR_LETTER_BADGES', '    function getCoinColors('),
  goalsCode
].join('\n'), context);

const nextFor = (points, streak, earned, baseline = 0) => {
  context.args = [points, streak, earned, baseline];
  return vm.runInContext('setUp(...args); (({ next }) => next && { id: next.badge.id, left: next.left, text: getGoalLeftText(next) })(getClassGoals("a"))', context);
};

test('the next badge is the one the fewest runs away', () => {
  assert.equal(nextFor(22, 3, ['first-pawprint', 'streak-3']).text, '2 more days in a row');
  assert.equal(nextFor(24, 1, ['first-pawprint']).text, '1 more point');
  assert.equal(nextFor(0, 0, []).id, 'first-pawprint');
});

test('only points earned since badges launched count', () => {
  assert.equal(nextFor(60, 0, ['first-pawprint', 'streak-3', 'streak-5', 'streak-10'], 40).left, 5);
});

test('there is no next badge once every running badge is earned', () => {
  const all = ['first-pawprint', 'pts-25', 'pts-50', 'pts-75', 'pts-100', 'streak-3', 'streak-5', 'streak-10'];
  assert.equal(nextFor(120, 0, all), null);
});

test('the goals match the points and days that award badges', () => {
  const awards = slice('    function evaluateAllBadges(', '        const hasAllRoar');
  const goals = vm.runInContext('[...POINT_GOALS, ...STREAK_GOALS]', context);
  goals.forEach(([id, target]) => assert.match(awards, new RegExp(`\\['${id}', (totalPts|bestStreak) >= ${target}\\]`)));
  assert.equal(goals.length, awards.match(/\['[\w-]+', (totalPts|bestStreak) >= \d+\]/g).length);
});

test('the runner starts and ends the lap at the finish line', () => {
  const spot = done => Array.from(vm.runInContext(`getGoalTrackSpot(${done})`, context), Math.round);
  assert.deepEqual(spot(0), [328, 172, 1]);
  assert.deepEqual(spot(1), [328, 172, 1]);
  assert.deepEqual(spot(0.5), [92, 28, -1]);
});

test('the badge goals never save anything', () => {
  assert.doesNotMatch(goalsCode, /saveState|firebase|state\.\w+ = |store\[[^\]]+\] = /);
});
