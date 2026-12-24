const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const keepsakeCode = slice('    const BADGE_HUNT_START', '    function getCoinColors(');
const trophyCode = slice('    function renderBadgeHuntCard(', '    function renderClassroomProfile(');
const championsCode = slice('    function renderRoundChampions(', '    function renderActiveRound(');

const round = (id, completed, teams) => ({
  id, completed,
  entries: teams.map(([teamName, ...classes]) => ({ teamName, classes: classes.map(([classId, points]) => ({ classId, points })) }))
});
function makeContext(rounds, { store = {}, today = '2026-12-24' } = {}) {
  const context = vm.createContext({
    state: { rounds, projectorMode: false },
    getRoundById: id => rounds.find(r => r.id === id),
    getGurneeDateKey: () => today,
    ensureClassBadgeStore: () => store,
    BADGE_CATALOG: [{ id: 'roar-r1', shortName: 'R', category: 'coach' }, { id: 'first-pawprint', shortName: '1st Pawprint', category: 'milestone' }],
    BADGE_MAP: { 'first-pawprint': { id: 'first-pawprint' } },
    renderBadgeCoinSVG: badge => `<coin ${badge.id}>`,
    drawnIcon: name => `<icon ${name}>`,
    CLASS_MAP: { a: { name: 'Class A' }, b: { name: 'Class B' } },
    escapeHTML: value => String(value).replace(/&/g, '&amp;'),
    getEntryTotalPoints: entry => entry.classes.reduce((sum, c) => sum + c.points, 0)
  });
  vm.runInContext(`${keepsakeCode}\n${trophyCode}\n${championsCode}`, context);
  return context;
}
const round1 = round('round-1', true, [['Class A', ['a', 5]], ['Class B', ['b', 0]]]);
const round2 = round('round-2', true, [['Tigers', ['a', 3], ['b', 4]]]);
const round3 = round('round-1767600000000', false, [['Class A', ['a', 0]]]);
const names = list => Array.from(list, keepsake => keepsake.name);

test('each class gets a keepsake for every finished early round it ran in', () => {
  const context = makeContext([round1, round2]);
  assert.deepEqual(names(context.getClassKeepsakes('a')), ['Joined the Club', 'Big Cat Teammates']);
  assert.deepEqual(names(context.getClassKeepsakes('b')), ['Big Cat Teammates']);
  const reopened = makeContext([round1, { ...round2, completed: false }]);
  assert.deepEqual(names(reopened.getClassKeepsakes('a')), ['Joined the Club']);
});

test('the trophy case shows the badge hunt message until round 3 is launched', () => {
  const before = makeContext([round1, round2]).renderTrophyCase('a');
  assert.match(before, /Badge hunt starts in Round&nbsp;3!/);
  assert.match(before, /Tuesday, January 5/);
  assert.doesNotMatch(before, /Locked/);

  const after = makeContext([round1, round2, round3], { store: { 'first-pawprint': {} } }).renderTrophyCase('a');
  assert.doesNotMatch(after, /Badge hunt/);
  assert.match(after, /Joined the Club/);
  assert.match(after, /toggleCoachRoarBadge\('a', 'roar-r1'\)/);
});

test('the date goes away if January 5 passes before round 3 is launched', () => {
  assert.match(makeContext([round1], { today: '2027-01-05' }).renderBadgeHuntCard(), /January 5/);
  assert.doesNotMatch(makeContext([round1], { today: '2027-01-06' }).renderBadgeHuntCard(), /January 5/);
});

test('the champions card names every tied winner', () => {
  const context = makeContext([round1, round2]);
  const [first, second] = round1.entries;
  const tied = context.renderRoundChampions(round1, [{ entry: first, rank: 1 }, { entry: second, rank: 1 }]);
  assert.match(tied, /Round 1 co-champions/);
  assert.match(tied, /Class A<br>Class B/);
  const teams = context.renderRoundChampions(round2, [{ entry: round2.entries[0], rank: 1 }]);
  assert.match(teams, /Round 2 champions/);
  assert.match(teams, /Class A \+ Class B/);
});

test('keepsakes are never written to the shared scoreboard', () => {
  assert.doesNotMatch(keepsakeCode + trophyCode + championsCode, /saveState|firebase|store\[[^\]]+\] = /);
});
