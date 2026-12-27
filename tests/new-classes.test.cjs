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

function setup({ headCoach = true, completed = false, coach = true, goal = null, next = null, points = { a: 3, b: 7, c: 200 } } = {}) {
  const entries = classes.map((cls, i) => ({ teamName: cls.name, classes: [{ classId: cls.id, points: points[cls.id], status: i === 0 ? 'Yes' : 'No' }] }));
  const context = vm.createContext({
    ALL_CLASSES: classes,
    CLASS_MAP: Object.fromEntries(classes.map(cls => [cls.id, cls])),
    BADGE_MAP: new Proxy({}, { get: (_, id) => ({ id, name: id }) }),
    canSeeHiddenPages: () => headCoach,
    drawnIcon: (name, className, label = '') => `[${name}:${label}]`,
    escapeHTML: text => text.replace(/&/g, '&amp;'),
    getClassAllTimePoints: id => points[id],
    canSetClassGoal: () => coach,
    getClassGoal: () => goal,
    getClassBestStreak: () => 9,
    getClassGoals: () => ({ store: {}, next }),
    getGoalName: () => '50 Points',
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
  vm.runInContext(slice("    let woodlandClassId = ''", '    function renderClassesPage('), context);
  return code => vm.runInContext(code, context);
}

test('the school page adds up every class and marks who ran today', () => {
  const html = setup()('renderWoodlandSchool()');
  assert.match(html, /Woodland Intermediate/);
  assert.match(html, /Today's Progress/);
  assert.match(html, />210</);
  assert.match(html, /Season Point Total/);
  assert.match(html, /Fifth[\s\S]*Fourth/); // their classes come first in the school day
  assert.match(html, /1 of 3 Classes/);
  assert.equal(html.match(/\[paw:Ran Today\]/g).length, 1);
  assert.doesNotMatch(html, /Whole School|Points Together|Who Ran Today/);
});

test('a finished round does not count as running today', () => {
  assert.match(setup({ completed: true })('renderWoodlandSchool()'), /0 of 3 Classes/);
});

test('only the Head Coach gets the side switch and the East Side page', () => {
  assert.match(setup()('renderWoodlandSchool()'), /West Side[\s\S]*East Side/);
  assert.match(setup()('woodlandEastSide = true; renderWoodlandSchool()'), /Coming Soon/);
  const others = setup({ headCoach: false })('woodlandEastSide = true; renderWoodlandSchool()');
  assert.doesNotMatch(others, /West Side|East Side|Coming Soon/);
  assert.match(others, /Today's Progress/);
});

test('the class page shows the next badge, then trophies, then the bars', () => {
  const html = setup()("renderWoodlandClass(CLASS_MAP.a)");
  assert.match(html, /NEXT BADGE[\s\S]*Our Trophy Case[\s\S]*>3<[\s\S]*Season Points[\s\S]*>9<[\s\S]*Best Streak[\s\S]*downloadClassReport\('a'\)[\s\S]*How We Help/);
  assert.match(html, /← All Classes</);
  assert.doesNotMatch(html, /Our Teammates/); // a class running on its own has none
  assert.equal((html.match(/<use href="#small-paw"/g) || []).length > 0, true);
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

test('How We Help draws three bars on one scale, with the class first in yellow', () => {
  const html = setup({ points: { a: 25, b: 75, c: 100 } })('renderWoodlandClass(CLASS_MAP.a)');
  const widths = [...html.matchAll(/help-bar-fill" style="width:([\d.]+)%"><span class="help-bar-ours" style="width:([\d.]+)%/g)].map(m => [Number(m[1]), Number(m[2])]);
  assert.deepEqual(widths, [[12.5, 100], [50, 25], [100, 12.5]]);
});

test('no bar is drawn before the first point', () => {
  assert.doesNotMatch(setup({ points: { a: 0, b: 0, c: 0 } })('renderWoodlandClass(CLASS_MAP.a)'), /help-bar-fill|NaN/);
});

test('the page only reads: it never saves to the shared scores', () => {
  assert.doesNotMatch(slice("    let woodlandClassId = ''", '    function renderClassesPage('), /saveState|firebase\.|\.points\s*=[^=]/);
});
