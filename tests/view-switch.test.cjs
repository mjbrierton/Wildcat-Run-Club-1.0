const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup(signedIn, checking = false) {
  const calls = [];
  const saved = {};
  const element = () => ({ style: {}, classList: { toggle(name, on) { this.on = on; } }, setAttribute() {}, focus() {} });
  const elements = {};
  const coachButtons = [element(), element()];
  const context = vm.createContext({
    document: { getElementById: id => (elements[id] ||= element()), querySelectorAll: () => coachButtons },
    firebaseAuthCheckPending: checking,
    firebaseCurrentUser: signedIn ? { uid: 'one', displayName: 'Alex Rivera', email: 'private' } : null,
    isFirebaseSignedIn: () => signedIn,
    readDeviceSetting: key => saved[key] || '',
    writeDeviceSetting: (key, value) => { saved[key] = value; },
    setDisplayMode: student => calls.push(student ? 'student view' : 'coach view'),
    toggleFirebaseAuth: () => calls.push('sign in or out')
  });
  vm.runInContext(slice('    function updateFirebaseAuthButton(', '    async function toggleFirebaseAuth('), context);
  return { context, elements, coachButtons, calls };
}

test('Coach asks a signed-out person to sign in, and never signs a coach out', () => {
  const visitor = setup(false);
  visitor.context.openCoachView();
  assert.deepEqual(visitor.calls, ['sign in or out']);
  const coach = setup(true);
  coach.context.openCoachView();
  assert.deepEqual(coach.calls, ['coach view']);
});

test('The name block and Sign Out show for a signed-in coach, and Coach Sign In for everyone else', () => {
  for (const signedIn of [true, false]) {
    const { context, elements } = setup(signedIn);
    context.updateFirebaseAuthButton();
    assert.equal(elements['coach-card'].classList.on, !signedIn);
    assert.equal(elements['sign-out-btn'].classList.on, !signedIn);
    assert.equal(elements['coach-sign-in-btn'].style.display, signedIn ? 'none' : '');
  }
});

test('A coach can change the title or the whole name, kept per account on this device', () => {
  const { context, elements } = setup(true);
  const save = () => context.saveCoachName({ preventDefault() {} });
  context.updateFirebaseAuthButton();
  assert.equal(elements['coach-name'].textContent, 'Coach Rivera');
  context.editCoachName(true);
  context.setCoachTitle('Mrs.');
  context.setCoachTitle('Mr.');
  save();
  assert.equal(elements['coach-name'].textContent, 'Mr. Rivera');
  // Another coach on the same device starts from their own Google name.
  context.firebaseCurrentUser = { uid: 'two', displayName: 'Sam Drew' };
  context.showCoachName();
  assert.equal(elements['coach-name'].textContent, 'Coach Drew');
  context.firebaseCurrentUser = { uid: 'one', displayName: 'Alex Rivera' };
  elements['coach-name-input'].value = '  ';
  save();
  assert.equal(elements['coach-name'].textContent, 'Coach Rivera');
});

test('Both Coach buttons wait while a sign-in is being checked', () => {
  for (const checking of [true, false]) {
    const { context, coachButtons } = setup(false, checking);
    context.updateFirebaseAuthButton();
    assert.deepEqual(coachButtons.map(button => button.disabled), [checking, checking]);
  }
});

test('The view switch is in the header and the More menu, and More has a light only in Coach View', () => {
  const header = slice('<header class=', '</header>');
  const menu = slice('<aside id="left-sidebar"', '</aside>');
  for (const part of [header, menu]) {
    assert.match(part, /data-view-btn="coach"/);
    assert.match(part, /data-view-btn="student"/);
  }
  assert.match(slice('<button id="bottom-nav-more"', '</button>'), /class="coach-only coach-light md:hidden"/);
});

test('Live Round names the open round, and keeps its motion when nothing changed', () => {
  const context = vm.createContext({
    escapeHTML: text => text.replace(/&/g, '&amp;'),
    shownRoundName: round => round.name,
    drawnIcon: name => name
  });
  vm.runInContext(slice('    function setLiveRoundButton(', '    function switchTab('), context);
  let writes = 0;
  let html = '';
  const button = { set innerHTML(value) { writes += 1; html = value; } };
  context.setLiveRoundButton(button, { name: 'Tigers & Lions' });
  context.setLiveRoundButton(button, { name: 'Tigers & Lions' });
  assert.equal(writes, 1);
  assert.match(html, /Live Round.*Tigers &amp; Lions/);
  context.setLiveRoundButton(button, null);
  assert.match(html, /Home/);
  assert.doesNotMatch(html, /live-dot/);
});
