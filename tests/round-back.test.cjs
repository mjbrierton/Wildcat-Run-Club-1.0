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
    isHiddenPage: tab => tab === 'schedule',
    getCurrentLiveRound: () => rounds[1],
    getRoundById: id => rounds.find(round => round.id === id) || null,
    escapeHTML: text => text,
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
  assert.deepEqual(visit(['quicklook', 'classes', 'round-3']), ['← Classes', 'classes']);
  assert.deepEqual(visit(['classes', 'rounds', 'round-2']), ['← Past Rounds', 'rounds']);
  assert.deepEqual(visit(['rounds', 'quicklook', 'round-3']), ['← Home', 'quicklook']);
  assert.deepEqual(visit(['rounds', 'round-2'], { width: 1366 }), ['← Rounds', 'rounds']);
});

test('looking at a team or class from the round keeps the way back', () => {
  assert.deepEqual(visit(['classes', 'round-3', 'teamprofile', 'round-3']), ['← Classes', 'classes']);
  assert.deepEqual(visit(['classes', 'round-3', 'classprofile', 'round-3']), ['← Classes', 'classes']);
});

test('without a page to go back to, the current round goes Home on phones and others go to the list', () => {
  assert.deepEqual(visit(['round-3']), ['← Home', 'quicklook']);
  assert.deepEqual(visit(['round-2']), ['← Past Rounds', 'rounds']);
  assert.deepEqual(visit(['round-3'], { width: 1366 }), ['← Rounds', 'rounds']);
});

test('nobody else is sent to a hidden page', () => {
  assert.deepEqual(visit(['schedule', 'round-3'], { headCoach: false }), ['← Home', 'quicklook']);
});

test('a class goes back to the page it was opened from', () => {
  const back = (previousTab, activeTab = 'classprofile') => {
    const context = vm.createContext({
      window: { innerWidth: 390 },
      state: { activeTab, previousTab, activeRoundId: 'round-3' },
      getRoundById: id => (id === 'round-3' ? { id, name: 'Round 3' } : null),
      shownRoundName: round => round.name
    });
    vm.runInContext(slice('    function getBackTargetInfo(', '    function showHeaderTitle('), context);
    const { tab, label } = context.getBackTargetInfo();
    return [label, tab];
  };
  assert.deepEqual(back('classes'), ['← All Classes', 'classes']);
  assert.deepEqual(back('quicklook'), ['← Home', 'quicklook']);
  assert.deepEqual(back('trends'), ['← Trends', 'trends']);
  assert.deepEqual(back('round-3'), ['← Round 3', 'round-3']);
  assert.deepEqual(back('teamprofile'), ['← Squad Profile', 'teamprofile']);
  assert.deepEqual(back('classprofile', 'teamprofile'), ['← Round 3', 'round-3']); // never back and forth
});

// Why We Run and Round Formats show Back only when the way back is not a menu page.
function menuPageBack(pages) {
  const rounds = [{ id: 'round-3', name: 'Round 3' }];
  const back = { dataset: { backButton: 'menu-page' }, hidden: false, classList: { toggle: (name, on) => { back.hidden = on; } } };
  const context = vm.createContext({
    window: { innerWidth: 390 },
    state: { activeTab: '', previousTab: '' },
    document: { getElementById: () => ({}), querySelectorAll: () => [back] },
    canSeeHiddenPages: () => true,
    isHiddenPage: tab => tab === 'schedule',
    getCurrentLiveRound: () => rounds[0],
    getRoundById: id => rounds.find(round => round.id === id) || null,
    escapeHTML: text => text,
    shownRoundName: round => round.name,
    switchTab: () => {}
  });
  vm.runInContext(slice('    function getBackTargetInfo(', '    function showHeaderTitle('), context);
  pages.forEach(page => {
    context.state.previousTab = context.state.activeTab;
    context.state.activeTab = page;
    context.updateBackButtons();
  });
  return back.hidden ? 'none' : back.textContent;
}

test('a menu page shows no Back button when you come from another menu page', () => {
  assert.equal(menuPageBack(['badges', 'whywerun']), 'none');
  assert.equal(menuPageBack(['quicklook', 'whywerun']), 'none');
  assert.equal(menuPageBack(['whywerun']), 'none');
  assert.equal(menuPageBack(['classes', 'formats']), 'none');
  assert.equal(menuPageBack(['schedule', 'formats']), 'none');
});

test('a menu page still goes back to a round', () => {
  assert.equal(menuPageBack(['quicklook', 'round-3', 'formats']), '← Round 3');
});
