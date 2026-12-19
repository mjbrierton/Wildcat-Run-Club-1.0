const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const tourCode = source.slice(source.indexOf('    const WELCOME_TOUR_KEY'), source.indexOf('    function toggleSidebar('));

function makeTour({ mobile = false, stored = false } = {}) {
  const items = new Map(stored ? [['wildcat_run_club_welcome_tour_v1', 'seen']] : []);
  const elements = {};
  for (const id of ['welcome-tour', 'welcome-tour-progress', 'welcome-tour-title', 'welcome-tour-location',
    'welcome-tour-description', 'welcome-tour-back', 'welcome-tour-next', 'bottom-nav-more', 'header-menu-btn']) {
    elements[id] = { textContent: '', hidden: false, focus() { this.focused = true; } };
  }
  elements['welcome-tour'].showModal = function () { this.open = true; };
  elements['welcome-tour'].close = function () { this.open = false; };
  const context = vm.createContext({
    document: { getElementById: id => elements[id], activeElement: null },
    window: { matchMedia: () => ({ matches: mobile }) },
    localStorage: { getItem: key => items.get(key), setItem: (key, value) => items.set(key, value) },
    toggleSidebar() {},
    console
  });
  vm.runInContext(tourCode, context);
  return { context, elements, items };
}

test('first visit offers an optional tour, and dismissal persists without reopening', () => {
  const { context, elements, items } = makeTour();
  context.maybeOpenWelcomeTour();
  assert.equal(elements['welcome-tour'].open, true);
  assert.equal(elements['welcome-tour-title'].textContent, 'Welcome, Wildcats!');
  context.closeWelcomeTour();
  assert.equal(items.get('wildcat_run_club_welcome_tour_v1'), 'seen');
  context.maybeOpenWelcomeTour();
  assert.equal(elements['welcome-tour'].open, false);
});

test('replay starts over, shows device-specific directions, and completion closes', () => {
  for (const mobile of [false, true]) {
    const { context, elements } = makeTour({ mobile, stored: true });
    context.maybeOpenWelcomeTour();
    assert.ok(!elements['welcome-tour'].open);
    context.openWelcomeTour();
    context.changeWelcomeTourStep(1);
    assert.match(elements['welcome-tour-location'].textContent, mobile ? /Bottom of the screen/ : /Top right/);
    context.changeWelcomeTourStep(-1);
    assert.equal(elements['welcome-tour-next'].textContent, 'Start tour');
    for (let i = 0; i < 6; i++) context.changeWelcomeTourStep(1);
    assert.equal(elements['welcome-tour'].open, false);
    assert.equal(elements[mobile ? 'bottom-nav-more' : 'header-menu-btn'].focused, true);
  }
});
