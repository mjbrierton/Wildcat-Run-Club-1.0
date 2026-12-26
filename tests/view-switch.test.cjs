const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup(signedIn) {
  const calls = [];
  const element = () => ({ classList: { toggle(name, on) { this.on = on; } } });
  const elements = { 'header-btn-teacher': element(), 'sign-out-btn': element() };
  const context = vm.createContext({
    document: { getElementById: id => elements[id] },
    firebaseAuthCheckPending: false,
    firebaseCurrentUser: signedIn ? { email: 'coach' } : null,
    isFirebaseSignedIn: () => signedIn,
    setDisplayMode: student => calls.push(student ? 'student view' : 'coach view'),
    toggleFirebaseAuth: () => calls.push('sign in or out')
  });
  vm.runInContext(slice('    function updateFirebaseAuthButton(', '    async function toggleFirebaseAuth('), context);
  return { context, elements, calls };
}

test('Coach asks a signed-out person to sign in, and never signs a coach out', () => {
  const visitor = setup(false);
  visitor.context.openCoachView();
  assert.deepEqual(visitor.calls, ['sign in or out']);
  const coach = setup(true);
  coach.context.openCoachView();
  assert.deepEqual(coach.calls, ['coach view']);
});

test('Sign Out only shows in the menu for a signed-in coach', () => {
  for (const signedIn of [true, false]) {
    const { context, elements } = setup(signedIn);
    context.updateFirebaseAuthButton();
    assert.equal(elements['sign-out-btn'].classList.on, !signedIn);
  }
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
