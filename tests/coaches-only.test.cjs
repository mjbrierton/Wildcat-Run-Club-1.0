const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const workouts = fs.readFileSync(path.join(root, 'workouts', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

// who: 'headcoach', 'coach', 'student-view' (a coach's device in Student View) or 'signed-out'
function setup(who) {
  const signedOut = [];
  const toasts = [];
  const context = vm.createContext({
    window: { addEventListener() {} },
    document: { addEventListener() {} },
    setInterval() {},
    console: { error() {}, info() {} },
    showToast: message => toasts.push(message),
    firebaseAuth: { signOut: () => { signedOut.push(true); return Promise.resolve(); } }
  });
  vm.runInContext(`
    let headCoachVerified = ${who === 'headcoach'};
    let timerRunning = false;
    let state = { projectorMode: ${who === 'student-view'}, activeTab: 'quicklook' };
    const isFirebaseSignedIn = () => ${who !== 'signed-out'};
    ${slice('    const HIDDEN_PAGES', '    function renderHiddenPages(')}
    ${slice('    function canSeeWorkouts(', '    function renderWorkoutsButton(')}
    ${slice('    // A coach-only page (Workouts', '    // The page opens in a frame')}
  `, context);
  return { run: code => vm.runInContext(code, context), signedOut, toasts };
}

test('"This page is for coaches" covers Workouts, Trends and Schedule, for exactly the people who cannot open them', () => {
  const expected = {
    headcoach: { workouts: false, trends: false, schedule: false },
    coach: { workouts: false, trends: true, schedule: true },
    'student-view': { workouts: true, trends: true, schedule: true },
    'signed-out': { workouts: true, trends: true, schedule: true }
  };
  for (const [who, pages] of Object.entries(expected)) {
    const s = setup(who);
    for (const [tab, blocked] of Object.entries(pages)) assert.equal(s.run(`isCoachOnlyBlocked('${tab}')`), blocked, `${who} ${tab}`);
    for (const tab of ['quicklook', 'classes', 'badges', 'whywerun', 'formats', 'rounds']) assert.equal(s.run(`isCoachOnlyBlocked('${tab}')`), false, `${who} ${tab}`);
  }
});

test('the app shows the coaches screen in place of the page, with a Home button', () => {
  assert.match(source, /isCoachOnlyBlocked\(state\.activeTab\) \? 'view-coaches-only'/);
  const view = slice('<div id="view-coaches-only"', '<!-- VIEW: WORKOUTS');
  assert.match(view, /THIS PAGE IS FOR COACHES/);
  assert.match(view, /switchTab\('quicklook'\)[\s\S]*Go Home/);
});

test('the workouts page opened on its own says it is for coaches and links Home', () => {
  assert.match(workouts, /window\.parent\.canSeeWorkouts\(\) === true/);
  assert.match(workouts, /if \(forCoach\) render\(\);\s*else app\.innerHTML = `[\s\S]*This page is for coaches[\s\S]*href="\.\.\/" target="_top"/);
});

test('Coach View signs out after 30 idle minutes, never sooner, and never while the round timer runs', async () => {
  const s = setup('coach');
  const start = s.run('coachLastActiveAt');
  assert.equal(s.run('COACH_IDLE_MINUTES'), 30);
  assert.equal(s.run(`checkCoachIdle(${start + 29 * 60000})`), false);
  s.run('timerRunning = true');
  assert.equal(s.run(`checkCoachIdle(${start + 45 * 60000})`), false); // the timer keeps it awake, and restarts the clock
  s.run('timerRunning = false');
  assert.equal(s.run(`checkCoachIdle(${start + 70 * 60000})`), false);
  assert.equal(s.run(`checkCoachIdle(${start + 76 * 60000})`), true);
  await Promise.resolve();
  assert.equal(s.signedOut.length, 1);
  assert.match(s.toasts[0], /signed out after 30 minutes/);
});

test('a tap restarts the idle clock, and nobody signed out is touched', () => {
  const s = setup('coach');
  const start = s.run('coachLastActiveAt');
  s.run(`Date.now = () => ${start + 25 * 60000}; noteCoachActive()`);
  assert.equal(s.run(`checkCoachIdle(${start + 50 * 60000})`), false);
  const out = setup('signed-out');
  assert.equal(out.run(`checkCoachIdle(${Date.now() + 99 * 60000})`), false);
  assert.equal(out.signedOut.length, 0);
});
