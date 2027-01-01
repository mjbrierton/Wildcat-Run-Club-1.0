const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const workouts = fs.readFileSync(path.join(root, 'workouts', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup({ signedIn = true, student = false, tab = 'workouts' } = {}) {
  let buttons = []; // Workouts buttons now in the menu, as [the button they sit before, html]
  const context = vm.createContext({
    document: {
      addEventListener() {},
      getElementById: id => ({ insertAdjacentHTML: (where, html) => buttons.push([id, html]) }),
      querySelectorAll: () => buttons.map(button => ({ remove: () => { buttons = buttons.filter(b => b !== button); } }))
    },
    drawnIcon: name => name,
    window: { addEventListener() {} },
    setInterval() {}
  });
  vm.runInContext(`
    let state = { projectorMode: ${student}, activeTab: '${tab}', previousTab: '${tab}' };
    const isFirebaseSignedIn = () => ${signedIn};
    ${slice('    // Student workouts: coaches only for now.', '    // The page opens in a frame')}
  `, context);
  const run = code => vm.runInContext(code, context);
  return { run, buttons: () => buttons };
}

test('a signed-in coach sees Workouts in the More menu, just above Walkthrough', () => {
  const s = setup();
  s.run('renderWorkoutsButton(); renderWorkoutsButton()');
  assert.equal(s.buttons().length, 2); // Workouts and Trends; drawing the menu again never doubles them
  assert.match(s.buttons()[1][1], /switchTab\('trends'\)[\s\S]*Trends & Progress[\s\S]*Only Coaches Can See This/);
  assert.equal(s.buttons()[0][0], 'tab-btn-walkthrough');
  assert.match(s.buttons()[0][1], /switchTab\('workouts'\)[\s\S]*Workouts[\s\S]*Only Coaches Can See This/);
  assert.equal(s.run('state.activeTab'), 'workouts');
});

test('students, Student View and signed-out devices get no Workouts, and Back never leads there', () => {
  for (const options of [{ signedIn: false }, { student: true }, { signedIn: false, student: true }]) {
    const s = setup(options);
    s.run('renderWorkoutsButton()');
    assert.equal(s.buttons().length, 0);
    assert.equal(s.run('isCoachOnlyBlocked(state.activeTab)'), true); // shows "This page is for coaches"
    assert.equal(s.run('state.previousTab'), 'quicklook');
  }
});

test('the workouts page saves nothing and has no camera, microphone or sign-in', () => {
  for (const word of ['localStorage', 'sessionStorage', 'indexedDB', 'firebase', 'getUserMedia', 'signIn', 'fetch(']) {
    assert.equal(workouts.includes(word), false, word);
  }
});

test("every picture of Wiley that the workouts page uses is in the repo", () => {
  const files = [...new Set(workouts.match(/wiley\/[\w.-]+\.webp/g))];
  assert.ok(files.length > 50);
  files.forEach(file => assert.ok(fs.existsSync(path.join(root, 'workouts', file)), file));
});
