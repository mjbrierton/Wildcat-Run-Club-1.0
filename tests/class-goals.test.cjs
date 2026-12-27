const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup({ points = 0, streak = 0, earned = [], removed = [], signedIn = true, student = false, round = null, classGoals } = {}) {
  const store = Object.fromEntries(earned.map(id => [id, {}]));
  const context = vm.createContext({
    CLASS_MAP: { a: { id: 'a', name: 'Ada' } },
    state: { projectorMode: student, classGoals },
    progress: { pointBaselines: {}, streaks: { a: streak } },
    points, today: '2027-01-05', saves: [], asked: [], dialog: '',
    getCurrentLiveRound: () => context.round, round,
    ensureClassBadgeStore: () => store,
    isBadgeRemoved: (_, id) => removed.includes(id),
    isFirebaseSignedIn: () => signedIn,
    getCoinColors: () => ({}), renderBadgeCoinSVG: () => '', drawnIcon: () => '', escapeHTML: text => text,
    closeBadgeDialog() {}, renderAll() {}, showToast() {}, BADGE_CLOSE_BUTTON: ''
  });
  vm.runInContext([
    'const ensureBadgeProgress = () => progress; const getClassAllTimePoints = () => points; const getGurneeDateKey = () => today;',
    'const saveState = change => saves.push(change); const askBeforeDanger = box => asked.push(box); const showBadgeDialog = html => { dialog = html; };',
    slice('    const ROAR_LETTER_BADGES', '    function getCoinColors('),
    slice('    // CLASS GOALS:', '    function renderClassesPage(')
  ].join('\n'), context);
  return { context, run: code => vm.runInContext(code, context), goal: () => vm.runInContext("getClassGoal('a')", context) };
}
const plain = value => JSON.parse(JSON.stringify(value));

test('with no class goal, the card follows the next badge', () => {
  assert.equal(setup().goal(), null);
});

test('points, days and badge goals count what is left', () => {
  const left = (kind, extra, options) => setup({ ...options, classGoals: { a: { kind, ...extra } } }).goal().left;
  assert.equal(left('points', { target: 50 }, { points: 42 }), 8);
  assert.equal(left('streak', { target: 7 }, { streak: 3 }), 4);
  assert.equal(left('badge', { badgeId: 'pts-75' }, { points: 40 }), 35);
});

test('a damaged goal is ignored', () => {
  [{ kind: 'points' }, { kind: 'points', target: 'x' }, { kind: 'laps', target: 5 }, { kind: 'badge', badgeId: 'nope' }, true]
    .forEach(saved => assert.equal(setup({ classGoals: { a: saved } }).goal(), null));
});

test('a badge goal is reached when the badge is earned, and gives way if a coach took the badge away', () => {
  const classGoals = { a: { kind: 'badge', badgeId: 'pts-25' } };
  assert.equal(setup({ points: 25, earned: ['pts-25'], classGoals }).goal().reached, true);
  assert.equal(setup({ points: 25, removed: ['pts-25'], classGoals }).goal(), null);
});

test('a reached days goal survives a broken streak, but not an undo on the same day', () => {
  const s = setup({ streak: 7, classGoals: { a: { kind: 'streak', target: 7 } } });
  s.run('noteReachedClassGoals()');
  s.run('progress.streaks.a = 6; noteReachedClassGoals()');
  assert.equal(s.goal().reached, false);
  s.run("progress.streaks.a = 7; noteReachedClassGoals(); today = '2027-01-07'; progress.streaks.a = 0; noteReachedClassGoals()");
  assert.equal(s.goal().reached, true);
});

test('saving changes one class only, and saving the same goal twice does nothing', () => {
  const s = setup({ classGoals: { b: { kind: 'points', target: 10 } } });
  s.run("saveClassGoal('a', { kind: 'points', target: 50 })");
  assert.deepEqual(plain(s.context.state.classGoals), { b: { kind: 'points', target: 10 }, a: { kind: 'points', target: 50 } });
  assert.equal(s.context.saves.length, 1);
  assert.equal(s.context.saves[0](), false);
});

test('the first goal works when the database has no goals yet', () => {
  const s = setup();
  s.run("saveClassGoal('a', { kind: 'badge', badgeId: 'pts-25' })");
  assert.equal(s.goal().target, 25);
});

test('Student View and signed-out devices cannot open or save goals', () => {
  for (const options of [{ student: true }, { signedIn: false }]) {
    const s = setup(options);
    s.run("saveClassGoal('a', { kind: 'points', target: 50 }); openClassGoalPicker('a')");
    assert.equal(s.context.saves.length, 0);
    assert.equal(s.context.dialog, '');
  }
});

test('going back to the next badge asks first', () => {
  const s = setup({ classGoals: { a: { kind: 'points', target: 50 } } });
  s.run("askToClearClassGoal('a')");
  assert.equal(s.context.asked[0].title, 'Are you sure?');
  assert.equal(s.context.saves.length, 0);
  s.context.asked[0].action();
  assert.equal(s.goal(), null);
});

test('the choices are only ones the class has not reached', () => {
  const s = setup({ points: 42, streak: 4, earned: ['first-pawprint', 'pts-25', 'streak-3'] });
  s.run("openClassGoalPicker('a')");
  const html = s.context.dialog;
  assert.doesNotMatch(html, /type="text"|<textarea|'pts-25'|'streak-3'|target: 40 /);
  assert.match(html, /'pts-50'[\s\S]*'streak-5'[\s\S]*kind: 'points', target: 50 [\s\S]*kind: 'streak', target: 6 /);
  assert.doesNotMatch(html, /Go Back to Next Badge/);
});

test('a custom goal takes only a whole number past where the class is now', () => {
  const s = setup({ points: 42 });
  const type = value => {
    s.context.event = { preventDefault() {}, target: { querySelector: () => ({ value, min: '43' }) } };
    s.run("saveCustomGoal(event, 'a', 'points')");
  };
  ['', '42', '50.5', '-3', 'fifty', '99999'].forEach(type);
  assert.equal(s.context.saves.length, 0);
  type('88');
  assert.deepEqual(plain(s.context.state.classGoals), { a: { kind: 'points', target: 88 } });
  s.run("openClassGoalPicker('a')");
  assert.match(s.context.dialog, /min="43" max="5000"/);
  assert.match(s.context.dialog, /showCustomGoal\('points'\)" aria-pressed="true"/);
});

test('50 season points and the 50-point badge are separate goals', () => {
  const goal = saved => setup({ points: 40, classGoals: { a: saved } }).goal();
  assert.equal(goal({ kind: 'points', target: 50 }).badge, undefined);
  assert.equal(goal({ kind: 'badge', badgeId: 'pts-50' }).badge.id, 'pts-50');
});

test('a round goal counts this round only, and ends with the round', () => {
  const round = (id, points, completed = false) => ({ id, completed, entries: [{ classes: [{ classId: 'a', points }] }] });
  const s = setup({ points: 90, round: round('r3', 4) });
  s.run("saveClassGoal('a', { kind: 'round', target: 15 })");
  assert.deepEqual(plain(s.context.state.classGoals.a), { kind: 'round', target: 15, roundId: 'r3' });
  assert.equal(s.goal().left, 11);
  assert.match(s.run("getGoalLeftText(getClassGoal('a')) + renderGoalTrack(getClassGoal('a'))"), /^11 more points(?![\s\S]*in a row)/);
  s.context.round = round('r3', 14, true);
  assert.equal(s.goal(), null); // finished without reaching it
  s.context.round = round('r3', 15, true);
  assert.equal(s.goal().reached, true);
  s.context.round = round('r4', 20);
  assert.equal(s.goal(), null); // a new round starts fresh
  s.run("openClassGoalPicker('a')");
  assert.doesNotMatch(s.context.dialog, /Go Back to Next Badge|aria-pressed="true"/);
});

test('This Round is a choice only while a round is open', () => {
  const round = completed => ({ id: 'r3', completed, entries: [{ classes: [{ classId: 'a', points: 12 }] }] });
  const s = setup({ round: round(false) });
  s.run("openClassGoalPicker('a')");
  assert.match(s.context.dialog, /This Round[\s\S]*kind: 'round', target: 15 [\s\S]*min="13" max="500"/);
  s.context.round = round(true);
  s.run("openClassGoalPicker('a'); saveClassGoal('a', { kind: 'round', target: 15 })");
  assert.doesNotMatch(s.context.dialog, /This Round/);
  assert.equal(s.context.saves.length, 0);
});
