const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

// Visits pages in order, the way the app does, then reads the round's back button.
function visit(pages, { width = 390, headCoach = true } = {}) {
  const rounds = [{ id: 'round-2', name: 'Round 2' }, { id: 'round-3', name: 'Round 3' }];
  const button = {};
  const context = vm.createContext({
    window: { innerWidth: width },
    state: { activeTab: '', previousTab: '' },
    document: { getElementById: () => button, querySelectorAll: () => [] },
    canSeeHiddenPages: () => headCoach,
    isHiddenPage: tab => tab === 'woodland',
    getCurrentLiveRound: () => rounds[1],
    getRoundById: id => rounds.find(round => round.id === id) || null,
    shownRoundName: round => round.name,
    switchTab: tab => { button.goesTo = tab; }
  });
  vm.runInContext(slice('    function getBackTargetInfo(', '    function showHeaderTitle('), context);
  pages.forEach(page => {
    context.state.previousTab = context.state.activeTab;
    context.state.activeTab = page;
    context.updateBackButtons();
  });
  button.onclick();
  return [button.textContent, button.goesTo];
}

test('a round goes back to the page it was opened from', () => {
  assert.deepEqual(visit(['quicklook', 'woodland', 'round-3']), ['← New Classes', 'woodland']);
  assert.deepEqual(visit(['woodland', 'rounds', 'round-2']), ['← Past Rounds', 'rounds']);
  assert.deepEqual(visit(['rounds', 'quicklook', 'round-3']), ['← Home', 'quicklook']);
  assert.deepEqual(visit(['rounds', 'round-2'], { width: 1366 }), ['← Rounds', 'rounds']);
});

test('looking at a team or class from the round keeps the way back', () => {
  assert.deepEqual(visit(['woodland', 'round-3', 'teamprofile', 'round-3']), ['← New Classes', 'woodland']);
  assert.deepEqual(visit(['woodland', 'round-3', 'classprofile', 'round-3']), ['← New Classes', 'woodland']);
});

test('without a page to go back to, the current round goes Home on phones and others go to the list', () => {
  assert.deepEqual(visit(['round-3']), ['← Home', 'quicklook']);
  assert.deepEqual(visit(['round-2']), ['← Past Rounds', 'rounds']);
  assert.deepEqual(visit(['round-3'], { width: 1366 }), ['← Rounds', 'rounds']);
});

test('nobody else is sent to a hidden page', () => {
  assert.deepEqual(visit(['woodland', 'round-3'], { headCoach: false }), ['← Home', 'quicklook']);
});

test('the back button uses the page\'s own name', () => {
  assert.match(slice('    function getBackTargetInfo(', '    function updateBackButtons('), /getHeaderTitle\('woodland'\)/);
});
