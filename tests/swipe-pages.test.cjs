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

function swipe(startPage, direction, rounds) {
  const context = vm.createContext({
    state: { activeTab: startPage, rounds },
    getRoundById: id => rounds.find(round => round.id === id) || null,
    getUnfinishedRound: () => rounds.find(round => !round.completed) || null,
    switchTab: tab => { context.state.activeTab = tab; },
    openCurrentRoundWithTimer: () => {
      const round = context.getUnfinishedRound();
      context.state.activeTab = round ? round.id : 'quicklook';
    },
    toggleSidebar: () => {}
  });
  vm.runInContext(swipeCode, context);
  context.navigateSwipePage(direction);
  return context.state.activeTab;
}

const finished = [{ id: 'round-1', completed: true }];
const live = [...finished, { id: 'round-2', completed: false }];

test('swiping skips Live Round in both directions when no round is open', () => {
  assert.equal(swipe('trends', 1, finished), 'badges');
  assert.equal(swipe('badges', -1, finished), 'trends');
});

test('swiping still stops on Live Round when a round is open', () => {
  assert.equal(swipe('trends', 1, live), 'round-2');
  assert.equal(swipe('badges', -1, live), 'round-2');
});

test('swiping away from a finished round goes to its neighbors', () => {
  assert.equal(swipe('round-1', 1, finished), 'badges');
  assert.equal(swipe('round-1', -1, finished), 'trends');
});
