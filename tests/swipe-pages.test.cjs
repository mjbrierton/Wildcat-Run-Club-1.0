const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const swipeCode = source.slice(
  source.indexOf('    const SWIPE_PAGE_SEQUENCE = ['),
  source.indexOf('    function isSidebarDrawerOpen()')
);

function swipe(startPage, direction, width = 390) {
  const rounds = [{ id: 'round-1', completed: true }, { id: 'round-2', completed: false }];
  let page = startPage;
  const context = vm.createContext({
    window: { innerWidth: width },
    state: { activeTab: startPage },
    isHiddenPage: tab => tab === 'goals',
    getRoundById: id => rounds.find(round => round.id === id) || null,
    getCurrentLiveRound: () => rounds[1],
    switchTab: tab => { page = tab; },
    toggleSidebar: () => { page = 'menu'; }
  });
  vm.runInContext(swipeCode, context);
  context.navigateSwipePage(direction);
  return page;
}

test('swipes follow the bottom bar from left to right and back', () => {
  assert.equal(swipe('whywerun', 1), 'badges');
  assert.equal(swipe('badges', 1), 'quicklook');
  assert.equal(swipe('quicklook', 1), 'trends');
  assert.equal(swipe('trends', 1), 'menu');
  assert.equal(swipe('trends', -1), 'quicklook');
  assert.equal(swipe('quicklook', -1), 'badges');
  assert.equal(swipe('badges', -1), 'whywerun');
  assert.equal(swipe('whywerun', -1), 'whywerun');
});

test('any swipe on a round goes back to where it opens from', () => {
  assert.equal(swipe('round-2', 1), 'quicklook');
  assert.equal(swipe('round-1', -1), 'rounds');
  assert.equal(swipe('round-1', 1), 'rounds');
  assert.equal(swipe('round-1', 1, 1366), 'quicklook');
});

test('Round Formats sits between Trends and the menu', () => {
  assert.equal(swipe('formats', -1), 'trends');
  assert.equal(swipe('formats', 1), 'menu');
});

test('a hidden page sits between Trends and the menu too', () => {
  assert.equal(swipe('goals', -1), 'trends');
  assert.equal(swipe('goals', 1), 'menu');
});

test('on big screens swipes follow the side bar from top to bottom', () => {
  const order = ['quicklook', 'classes', 'rounds', 'badges', 'trends', 'whywerun', 'menu'];
  for (let i = 0; i < order.length - 1; i++) assert.equal(swipe(order[i], 1, 1366), order[i + 1]);
  assert.equal(swipe('classes', -1, 1366), 'quicklook');
  assert.equal(swipe('formats', -1, 1366), 'whywerun');
});

test('a round has a button back to Past Rounds, kept out of the full-screen timer', () => {
  assert.match(source, /id="round-back-btn" type="button" onclick="switchTab\('rounds'\)"/);
  assert.match(source, /body\.timer-fullscreen-mode #round-back-btn,/);
});
