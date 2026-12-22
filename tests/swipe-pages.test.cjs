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

function swipe(startPage, direction) {
  const rounds = [{ id: 'round-1', completed: true }, { id: 'round-2', completed: false }];
  let page = startPage;
  const context = vm.createContext({
    state: { activeTab: startPage },
    getRoundById: id => rounds.find(round => round.id === id) || null,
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

test('any swipe on a round returns Home', () => {
  assert.equal(swipe('round-2', 1), 'quicklook');
  assert.equal(swipe('round-1', -1), 'quicklook');
});

test('Round Formats sits between Trends and the menu', () => {
  assert.equal(swipe('formats', -1), 'trends');
  assert.equal(swipe('formats', 1), 'menu');
});
