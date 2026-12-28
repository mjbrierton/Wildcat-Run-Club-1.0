const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));

// One class with 30 badge points and a 3-day streak, and a coach's taps on its badges.
function club({ points = 30, streak = 3, badges = {} } = {}) {
  const context = vm.createContext({
    ALL_CLASSES: [{ id: 'tiger', name: 'Tiger & Co' }], CLASS_MAP: { tiger: { id: 'tiger', name: 'Tiger & Co' } },
    state: {
      rounds: [], activeRoundId: 'r', projectorMode: false, classBadges: { tiger: badges },
      badgeProgress: { version: 1, pointBaselines: {}, roundPointBaselines: {}, completedRoundIds: [], streaks: { tiger: streak }, streakDates: {}, checkInsByRound: {} }
    },
    points, html: '', open: false, saves: [], toasts: [],
    getClassAllTimePoints: () => context.points,
    getGurneeDateKey: () => '2027-01-05',
    getRoundById: () => undefined,
    saveState: change => context.saves.push(change),
    renderAll() {}, persistBadgeMigrationIfAllowed() {},
    shownRoundName: round => round.name,
    escapeHTML: value => String(value).replace(/&/g, '&amp;'),
    renderBadgeCoinSVG: badge => `<coin ${badge.id}>`,
    window: { addEventListener() {} },
    document: { addEventListener() {}, getElementById: () => ({
      classList: { toggle() {} }, close() { context.open = false; }, showModal() { context.open = true; },
      get open() { return context.open; }, set innerHTML(html) { context.html = html; }
    }) }
  });
  vm.runInContext([
    between('    const ROAR_LETTER_BADGES = [', '    function getCoinColors('),
    between('    function ensureClassBadgeStore(', '    function persistBadgeMigrationIfAllowed('),
    between('    function evaluateAllBadges(', '    function getTotalPointsAcrossAllRounds('),
    between('    const POINT_GOALS', '    // The runner from the Rounds button.'),
    between('    function getClassGoals(', '    function getGoalLeftText('),
    between('    const BADGE_CLOSE_BUTTON', '    // =====')
  ].join('\n'), context);
  context.showBadgeUndo = (badgeId, message, undo) => context.toasts.push({ message, undo });
  context.evaluateAllBadges();
  context.has = id => Boolean(context.state.classBadges.tiger[id]);
  return context;
}

test('a removed automatic badge stays off until a coach gives it back', () => {
  const c = club();
  assert.ok(c.has('pts-25'));
  c.askToRemoveBadge('tiger', 'pts-25');
  assert.match(c.html, /Are you sure\?/);
  assert.match(c.html, /stays off until a coach gives it back/);
  assert.ok(c.has('pts-25'), 'asking changes nothing');
  c.removeBadge('tiger', 'pts-25');
  c.points = 40;
  c.evaluateAllBadges();
  assert.ok(!c.has('pts-25'));
  assert.notEqual(c.getClassGoals('tiger').next.badge.id, 'pts-25');
  c.giveBadge('tiger', 'pts-25');
  assert.ok(c.has('pts-25'));
  assert.ok(!c.isBadgeRemoved('tiger', 'pts-25'));
});

test('a badge given early by mistake can be removed and still earned later', () => {
  const c = club();
  c.giveBadge('tiger', 'pts-50');
  c.askToRemoveBadge('tiger', 'pts-50');
  assert.match(c.html, /can still earn it/);
  c.removeBadge('tiger', 'pts-50');
  assert.ok(!c.has('pts-50'));
  c.points = 50;
  c.evaluateAllBadges();
  assert.ok(c.has('pts-50'));
});

test('ROAR Status follows the letters and warns before a letter goes', () => {
  const c = club();
  c.openBadge('tiger', 'roar-status');
  assert.match(c.html, /Give all four R\.O\.A\.R\. letters/);
  ['roar-r1', 'roar-o', 'roar-a', 'roar-r2'].forEach(id => c.giveBadge('tiger', id));
  assert.ok(c.has('roar-status'));
  c.askToRemoveBadge('tiger', 'roar-a');
  assert.match(c.html, /lose R\.O\.A\.R\. Status too/);
  c.removeBadge('tiger', 'roar-a');
  assert.ok(!c.has('roar-status'));
  c.toasts.at(-1).undo();
  assert.ok(c.has('roar-a') && c.has('roar-status'));
  c.removeBadge('tiger', 'roar-status');
  c.giveBadge('tiger', 'roar-status');
  c.removeBadge('tiger', 'roar-status');
  assert.ok(!c.has('roar-status'), 'it does not pop back while the class has all four letters');
});

test('Undo puts everything back', () => {
  const c = club();
  const before = JSON.stringify(c.state.classBadges);
  c.removeBadge('tiger', 'streak-3');
  assert.equal(c.toasts.at(-1).message, 'Badge Removed');
  c.toasts.at(-1).undo();
  assert.deepEqual(JSON.parse(JSON.stringify(c.state.classBadges)), JSON.parse(before));
  assert.ok(!c.isBadgeRemoved('tiger', 'streak-3'));
  c.removeBadge('tiger', 'pts-25');
  c.giveBadge('tiger', 'pts-25');
  c.toasts.at(-1).undo();
  c.evaluateAllBadges();
  assert.ok(!c.has('pts-25') && c.isBadgeRemoved('tiger', 'pts-25'));
});

test('the same edit works on a shared copy that Firebase trimmed, and never touches scores', () => {
  const c = club();
  const progress = JSON.stringify(c.state.badgeProgress);
  c.removeBadge('tiger', 'pts-25');
  delete c.state.removedBadges; // another device's copy, before this edit
  c.state.classBadges.tiger['pts-25'] = { earnedAt: 1 };
  assert.equal(c.saves[0](), true);
  assert.equal(c.saves[0](), false, 'a second try changes nothing');
  c.evaluateAllBadges();
  assert.ok(!c.has('pts-25'));
  assert.equal(JSON.stringify(c.state.badgeProgress), progress);
});

test('students can look but never give or remove', () => {
  const c = club();
  c.state.projectorMode = true;
  c.openBadge('tiger', 'pts-25');
  assert.match(c.html, /25-Point Milestone[\s\S]*Tiger &amp; Co earned it!/);
  assert.doesNotMatch(c.html, /Remove Badge|Give Badge/);
  c.askToRemoveBadge('tiger', 'pts-25');
  assert.doesNotMatch(c.html, /Are you sure/);
  c.removeBadge('tiger', 'pts-25');
  c.giveBadge('tiger', 'pts-100');
  assert.ok(c.has('pts-25') && !c.has('pts-100'));
  assert.equal(c.saves.length, 0);
});

test('the round 1 and 2 keepsakes open big with nothing to remove', () => {
  const c = club();
  c.openBadge('tiger', 'joined-club');
  assert.match(c.html, /You ran in Round 1\./);
  assert.doesNotMatch(c.html, /Remove Badge|Give Badge/);
});

test('a badge opened from the Badges page lists each class and its round, with nothing to edit', () => {
  const c = club({ badges: { 'pts-50': { earnedAt: 5, roundId: 'gone' } } });
  c.state.rounds = [
    { id: 'r1', name: 'Round 1 • Classic', completed: true, entries: [] },
    { id: 'r3', name: 'Round 3 • Run with Remi', completed: false, entries: [] }
  ];
  c.state.activeRoundId = 'r1'; // looking at an old round must not change what is saved
  c.giveBadge('tiger', 'streak-10');
  c.openBadgeInfo('streak-10');
  assert.match(c.html, /Awarded To[\s\S]*Tiger &amp; Co[\s\S]*>Round 3</);
  assert.doesNotMatch(c.html, /Remove Badge|Give Badge/);
  c.openBadgeInfo('pts-50');
  assert.match(c.html, /Tiger &amp; Co/);
  assert.doesNotMatch(c.html, /Round \d/, 'a deleted round is left blank, not guessed');
  c.openBadgeInfo('pts-100');
  assert.match(c.html, /Not Earned Yet/);
});

test('after a coach removes old streak badges and the streak starts over, the next badge is the 3-day streak again', () => {
  const c = club({ points: 26, streak: 6 });
  assert.ok(c.has('streak-3') && c.has('streak-5'));
  c.removeBadge('tiger', 'streak-3');
  c.removeBadge('tiger', 'streak-5');
  c.state.badgeProgress.streaks.tiger = 6;
  c.evaluateAllBadges();
  assert.ok(!c.has('streak-3') && !c.has('streak-5'), 'still past them: they stay off');
  c.state.badgeProgress.streaks.tiger = 0; // a new streak
  c.evaluateAllBadges();
  assert.ok(!c.isBadgeRemoved('tiger', 'streak-3') && !c.isBadgeRemoved('tiger', 'streak-5'));
  const next = c.getClassGoals('tiger').next;
  assert.equal(next.badge.id, 'streak-3');
  assert.equal(next.left, 3);
  c.state.badgeProgress.streaks.tiger = 3; // earned again the normal way
  c.evaluateAllBadges();
  assert.ok(c.has('streak-3') && !c.has('streak-5'));
});

test('a removed points badge the class is still past stays off and is never the next badge', () => {
  const c = club({ points: 26 });
  c.removeBadge('tiger', 'pts-25');
  c.evaluateAllBadges();
  assert.ok(!c.has('pts-25') && c.isBadgeRemoved('tiger', 'pts-25'));
  assert.notEqual(c.getClassGoals('tiger').next.badge.id, 'pts-25');
});

test('the class page shows the right next badge even before the shared copy drops the old removal', () => {
  const c = club({ points: 26, streak: 0 });
  c.state.removedBadges = { tiger: { 'streak-3': 1, 'streak-5': 1, 'pts-25': 1 } }; // removed earlier on another device
  const next = c.getClassGoals('tiger').next;
  assert.equal(next.badge.id, 'streak-3');
  assert.equal(next.left, 3);
});
