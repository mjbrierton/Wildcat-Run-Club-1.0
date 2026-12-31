const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const context = vm.createContext({});
vm.runInContext([
  slice('    function isBigCatRound(', '    function renderRoundContestFormatSVG('),
  slice('    function getEntryTotalPoints(', '    function getCompletedPodiumSlots('),
  slice('    function getMyClassStanding(', '    function toggleMyClassMenu(')
].join('\n'), context);

const makeRound = (points, extra = {}) => ({
  formatId: 'big-cat-duos',
  entries: Object.entries(points).map(([teamName, total]) => ({
    teamName, classes: [{ classId: teamName, points: total }]
  })),
  ...extra
});
const goal = (round, classId) => context.getNextGoalText(round, context.getMyClassStanding(round, classId));

test('the goal names the next team up and the points needed to pass it', () => {
  const round = makeRound({ Tigers: 24, Pumas: 23, Jaguars: 20, Cheetahs: 20, Panthers: 18 });
  assert.equal(goal(round, 'Pumas'), '2 more points to pass the Tigers');
  assert.equal(goal(round, 'Cheetahs'), '4 more points to pass the Pumas');
  assert.equal(goal(round, 'Panthers'), '3 more points to pass the Jaguars and the Cheetahs');
});

test('leaders, ties for first, and finished rounds get their own message', () => {
  assert.equal(goal(makeRound({ Tigers: 24, Pumas: 23 }), 'Tigers'), 'In first place! Keep running');
  assert.equal(goal(makeRound({ Tigers: 24, Pumas: 24 }), 'Pumas'), 'Tied for first! 1 more point takes the lead');
  assert.equal(goal(makeRound({ Tigers: 24, Pumas: 23 }, { completed: true }), 'Pumas'), 'Finished in place #2');
});

test('a class that is not in the round has no standing', () => {
  assert.equal(context.getMyClassStanding(makeRound({ Tigers: 1 }), 'Odden'), null);
});

test('the chosen class and bar side never go into the shared scores', () => {
  const code = slice('    const BAR_SIDE_KEY', '    // CLASS GOALS:');
  assert.doesNotMatch(code, /saveState|firebase|state\.\w+ = /);
});

test('the class dropdown lives on Classes in Student View, and Home has no picker', () => {
  assert.match(source, /\$\{renderMyClass\(round, nextUp\)\}/);
  assert.doesNotMatch(source, /ql-my-class|md:hidden', picked/);
});

test('another class opens over the page and leaves the picked class alone', () => {
  const code = slice('    function openClassroomProfile(', '    function openTeamProfile(');
  assert.doesNotMatch(code, /myClassId|coachClassId|activeTab/);
});
