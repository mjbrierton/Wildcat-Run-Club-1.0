const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

const classes = [
  { id: 'a', name: 'Ada & Bo', grade: '4th' },
  { id: 'b', name: 'Cy', grade: '4th' },
  { id: 'c', name: 'Dee', grade: '5th' }
];

function setup({ headCoach = true, completed = false, streak = 0, coach = true, goal = null, next = null, points = { a: 3, b: 7, c: 200 } } = {}) {
  const entries = classes.map((cls, i) => ({ teamName: cls.name, classes: [{ classId: cls.id, points: points[cls.id], status: i === 0 ? 'Yes' : 'No' }] }));
  const context = vm.createContext({
    ALL_CLASSES: classes,
    CLASS_MAP: Object.fromEntries(classes.map(cls => [cls.id, cls])),
    BADGE_MAP: new Proxy({}, { get: (_, id) => ({ id, name: id }) }),
    myClassId: 'b',
    pendingChecks: new Map(),
    renderEffortRow: () => '', // effort buttons have their own tests in trends.test.cjs
    shownRoundName: () => 'Round 3 • Run with Remi',
    state: { projectorMode: false },
    renderMyClass: () => '',
    getNextGoalText: () => 'Next team goal',
    getBackTargetInfo: () => ({ tab: 'classes', label: '← All Classes' }),
    canSeeHiddenPages: () => headCoach,
    drawnIcon: (name, className, label = '') => `[${name}:${label}]`,
    escapeHTML: text => text.replace(/&/g, '&amp;'),
    getClassAllTimePoints: id => points[id],
    canSetClassGoal: () => coach,
    getClassGoal: () => goal,
    ensureBadgeProgress: () => ({ streaks: { a: streak } }),
    getClassGoals: () => ({ store: {}, next }),
    getGoalName: () => '50 Points',
    getClassRoundResult: id => entries.flatMap(entry => entry.classes).find(c => c.classId === id),
    getClassKeepsakes: () => [],
    getCurrentLiveRound: () => ({ id: 'round-3', completed, entries }),
    getEntryTotalPoints: entry => entry.classes[0].points,
    getMyClassStanding: (round, id) => ({ entry: entries.find(entry => entry.classes[0].classId === id) }),
    getStandingsRanks: list => [...list].reverse().map((entry, i) => ({ entry, rank: i + 1 })),
    getTopThreeTitle: () => 'Leading the Pack',
    renderBadgeCoinSVG: () => '',
    renderEntryLogo: () => '',
    renderNextBadge: (shown, id, heading = 'NEXT BADGE') => heading,
    resolveBigCatKey: () => ''
  });
  vm.runInContext(slice("    let woodlandEastSide = false", '    // Live round first'), context);
  return code => vm.runInContext(code, context);
}

test('the school page adds up every class and marks who ran today', () => {
  const html = setup()('renderWoodlandSchool()');
  assert.match(html, /Woodland Intermediate/);
  assert.match(html, /Today's .*Progress/);
  assert.equal(html.match(/is-mine/g).length, 1);
  assert.match(html, />210</);
  assert.match(html, /Season Point Total/);
  assert.match(html, /Fifth[\s\S]*Fourth/); // their classes come first in the school day
  assert.match(html, /1 of 3 Classes/);
  assert.equal(html.match(/\[paw:Ran Today\]/g).length, 1);
  assert.doesNotMatch(html, /Whole School|Points Together|Who Ran Today/);
});

test('the school total splits into Fifth and Fourth, sized by each grade\'s share', () => {
  const html = setup()('renderWoodlandSchool()');
  assert.match(html, /Season points by grade/);
  assert.match(html, /is-fifth-grade" style="width:95.23809523809523%"[\s\S]*is-fourth-grade" style="width:4.761904761904762%"/);
  assert.match(html, />Fifth<\/span><span[^>]*>200</);
  assert.match(html, />Fourth<\/span><span[^>]*>10</);
  const empty = setup({ points: { a: 0, b: 0, c: 0 } })('renderWoodlandSchool()');
  assert.match(empty, /is-fifth-grade" style="width:50%"[\s\S]*is-fourth-grade" style="width:50%"/);
});

test('classes running on their own get class standings', () => {
  const html = setup()('renderWoodlandSchool()');
  assert.match(html, /Class Standings/);
  assert.doesNotMatch(html, /Team Standings|Leading the Pack/);
});

test('a finished round does not count as running today', () => {
  assert.match(setup({ completed: true })('renderWoodlandSchool()'), /0 of 3 Classes/);
});

test('only the Head Coach gets the side switch and the East Side page', () => {
  assert.match(setup()('renderWoodlandSchool()'), /West Side[\s\S]*East Side/);
  assert.match(setup()('woodlandEastSide = true; renderWoodlandSchool()'), /Coming Soon/);
  const others = setup({ headCoach: false })('woodlandEastSide = true; renderWoodlandSchool()');
  assert.doesNotMatch(others, /West Side|East Side|Coming Soon/);
  assert.match(others, /Today's .*Progress/);
});

test('the class page shows the next badge, then trophies, then the ring, with the report last', () => {
  const html = setup()("renderWoodlandClass(CLASS_MAP.a)");
  assert.match(html, /NEXT BADGE[\s\S]*Our Trophy Case[\s\S]*#LifeintheW[\s\S]*Our Season[\s\S]*Fourth Grade Season[\s\S]*Woodland Season[\s\S]*Celebrate your progress![\s\S]*downloadClassReport\('a'\)/);
  assert.doesNotMatch(html, /Our Teammates/); // a class running on its own has none
  assert.match(html, /help-ring/);
});

test('a class goal takes over the big card until it is reached', () => {
  const card = options => setup(options)('renderWoodlandClass(CLASS_MAP.a)').split('Our Trophy Case')[0];
  assert.match(card({ goal: { kind: 'points' } }), /Our Season Goal[\s\S]*Change Class Goal/);
  assert.match(card({ goal: { kind: 'streak', reached: true } }), /Class Goal Reached![\s\S]*NEXT BADGE[\s\S]*Set a New Goal/);
  assert.match(card(), /NEXT BADGE[\s\S]*Set a Class Goal/);
});

test('only coaches in Coach View see the goal button', () => {
  assert.doesNotMatch(setup({ coach: false, goal: { kind: 'points' } })('renderWoodlandClass(CLASS_MAP.a)'), /openClassGoalPicker/);
});

test('this round and a current streak show beside the season totals', () => {
  const page = options => setup(options)('renderWoodlandClass(CLASS_MAP.a)');
  assert.match(page({ streak: 4 }), /Point Totals[\s\S]*>3<[\s\S]*Round 3[\s\S]*Season Total[\s\S]*This Round[\s\S]*>3<[\s\S]*Current Streak[\s\S]*>4<[\s\S]*Days[\s\S]*Our Season/);
  assert.match(page({ completed: true }), /Last Round/); // still named in the #LifeintheW box
  assert.doesNotMatch(page(), /Current Streak|Best Streak/);
});

test('the #LifeintheW ring shows our class, the rest of our grade and the other grade', () => {
  const slices = points => JSON.parse(setup({ points })('JSON.stringify(getHelpSlices(...[CLASS_MAP.a].map(cls => [getClassAllTimePoints("a"), sumClassPoints(ALL_CLASSES.filter(c => c.grade === cls.grade)), sumClassPoints(ALL_CLASSES)])[0]))'));
  const spans = points => slices(points).map(slice => [slice.start, slice.length]);
  assert.deepEqual(spans({ a: 25, b: 75, c: 100 }), [[0, 11], [12.5, 36], [50, 48.5]]);
  assert.deepEqual(spans({ a: 5, b: 0, c: 0 }), [[0, 100]]); // one full ring, no gap
  assert.deepEqual(spans({ a: 0, b: 0, c: 0 }), []);
  assert.equal(slices({ a: 0, b: 50, c: 50 }).some(slice => slice.ours), false);
  assert.equal(spans({ a: 1, b: 900, c: 4000 })[0][1], 2.5); // small, but still there
});

test('the page only reads: it never saves to the shared scores', () => {
  assert.doesNotMatch(slice("    let woodlandEastSide = false", '    // Live round first'), /saveState|firebase\.|\.points\s*=[^=]/);
});
