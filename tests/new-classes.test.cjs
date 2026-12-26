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

function setup({ headCoach = true, completed = false, points = { a: 3, b: 7, c: 200 } } = {}) {
  const entries = classes.map((cls, i) => ({ teamName: cls.name, classes: [{ classId: cls.id, points: points[cls.id], status: i === 0 ? 'Yes' : 'No' }] }));
  const context = vm.createContext({
    ALL_CLASSES: classes,
    CLASS_MAP: Object.fromEntries(classes.map(cls => [cls.id, cls])),
    BADGE_MAP: new Proxy({}, { get: (_, id) => ({ id, name: id }) }),
    canSeeHiddenPages: () => headCoach,
    drawnIcon: (name, className, label = '') => `[${name}:${label}]`,
    escapeHTML: text => text.replace(/&/g, '&amp;'),
    getClassAllTimePoints: id => points[id],
    getClassGoals: () => ({ store: {}, next: null }),
    getClassKeepsakes: () => [],
    getCurrentLiveRound: () => ({ id: 'round-3', completed, entries }),
    getEntryTotalPoints: entry => entry.classes[0].points,
    getMyClassStanding: (round, id) => ({ entry: entries.find(entry => entry.classes[0].classId === id) }),
    getStandingsRanks: list => [...list].reverse().map((entry, i) => ({ entry, rank: i + 1 })),
    getTopThreeTitle: () => 'Leading the Pack',
    renderBadgeCoinSVG: () => '',
    renderEntryLogo: () => '',
    renderNextBadge: () => 'NEXT BADGE',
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
  assert.match(html, /1 of 3 Classes/);
  assert.equal(html.match(/\[paw:Ran Today\]/g).length, 1);
  assert.doesNotMatch(html, /Whole School|Who Ran Today/);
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

test('the class page shows the next badge, then trophies, then the paw graph', () => {
  const html = setup()("renderWoodlandClass(CLASS_MAP.a)");
  assert.match(html, /NEXT BADGE[\s\S]*Our Trophy Case[\s\S]*How We Help/);
  assert.doesNotMatch(html, /Our Teammates/); // a class running on its own has none
  assert.equal((html.match(/<use href="#small-paw"/g) || []).length > 0, true);
});

test('the paw rows never grow past about 60 paws, and a small score still gets one', () => {
  const html = setup({ points: { a: 1, b: 900, c: 4000 } })("renderWoodlandClass(CLASS_MAP.a)");
  const rows = html.split('paw-row flex flex-wrap').slice(1).map(row => row.split('text-right')[0].match(/#small-paw/g).length);
  assert.equal(rows[0], 1);
  assert.ok(rows[2] <= 61, `${rows[2]} paws`);
});

test('the page only reads: it never saves to the shared scores', () => {
  assert.doesNotMatch(slice("    let woodlandClassId = ''", '    function renderClassesPage('), /saveState|firebase\.|\.points\s*=[^=]/);
});
