const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup({ signedIn = true, student = false, readHeadCoach = async () => true } = {}) {
  const elements = {
    'menu-head-coach-section': { classList: { toggle(name, on) { this.hidden = on; } } },
    'hidden-pages-nav': { innerHTML: '' }
  };
  const user = { uid: 'mike' };
  const context = vm.createContext({
    console: { info() {} },
    document: { getElementById: id => elements[id] },
    drawnIcon: name => name,
    firebase: { database: () => ({ ref: where => ({ once: async () => ({ val: () => readHeadCoach(where) }) }) }) }
  });
  vm.runInContext(`
    let headCoachVerified = false;
    let firebaseCurrentUser = ${signedIn ? '{ uid: "mike" }' : 'null'};
    let state = { projectorMode: ${student}, activeTab: 'goals', previousTab: 'goals' };
    const isFirebaseSignedIn = () => Boolean(firebaseCurrentUser);
    const renderNavigation = () => renderHiddenPages();
    ${slice('    const HIDDEN_PAGES', '    function updateFirebaseAuthButton(')}
  `, context);
  const run = code => vm.runInContext(code, context);
  return { context, elements, run, user, shown: () => !elements['menu-head-coach-section'].classList.hidden };
}

const answer = value => ({ readHeadCoach: () => value });

test('the Head Coach sees hidden pages in Coach View', async () => {
  const s = setup(answer(true));
  await s.context.checkHeadCoach(s.user);
  assert.equal(s.shown(), true);
  assert.match(s.elements['hidden-pages-nav'].innerHTML, /switchTab\('goals'\)/);
  assert.equal(s.run('state.activeTab'), 'goals');
});

test('other coaches get no hidden pages, and a hidden page sends them Home', async () => {
  for (const readHeadCoach of [() => null, () => false, () => 'true', () => { throw new Error('PERMISSION_DENIED'); }]) {
    const s = setup({ readHeadCoach });
    await s.context.checkHeadCoach(s.user);
    s.run('renderHiddenPages()');
    assert.equal(s.shown(), false);
    assert.equal(s.elements['hidden-pages-nav'].innerHTML, '');
    assert.equal(s.run('state.activeTab'), 'quicklook');
    assert.equal(s.run('state.previousTab'), 'quicklook');
  }
});

test('Student View and signing out hide the pages, even for the Head Coach', async () => {
  const s = setup(answer(true));
  await s.context.checkHeadCoach(s.user);
  s.run('state.projectorMode = true; renderHiddenPages()');
  assert.equal(s.shown(), false);
  assert.equal(s.run('state.activeTab'), 'quicklook');
  s.run('state.projectorMode = false; firebaseCurrentUser = null; renderHiddenPages()');
  assert.equal(s.shown(), false);
});

test('a slow answer never carries over to the next account', async () => {
  const s = setup(answer(true));
  const check = s.context.checkHeadCoach(s.user);
  s.run('firebaseCurrentUser = { uid: "someone-else" }');
  await check;
  assert.equal(s.run('headCoachVerified'), false);
});

test('every new sign-in starts without Head Coach', () => {
  assert.match(slice('onAuthStateChanged(async user', 'updateFirebaseAuthButton()'), /headCoachVerified = false;/);
});

test('Badges has no Goals button', () => {
  const badges = slice('<div id="view-badges"', '<!-- VIEW: GOALS');
  assert.doesNotMatch(badges, /goal/i);
});
