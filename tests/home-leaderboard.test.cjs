const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = source.indexOf('    let homeBoardOpen = false;');
const code = source.slice(start, source.indexOf('    function renderQuickLook() {', start));

function makeHome(classCount) {
  const elements = {};
  const makeElement = () => {
    const classes = new Set(['hidden']);
    return {
      style: {}, innerHTML: '', textContent: '', scrollTop: 50, classes,
      classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
      focus() {}
    };
  };
  const getElementById = id => (elements[id] ||= makeElement());
  const ranked = Array.from({ length: classCount }, (_, i) => ({ rank: i + 1, entry: { id: `e${i + 1}`, teamName: `Class ${i + 1}` } }));
  const context = vm.createContext({
    state: { activeTab: 'quicklook' },
    document: { getElementById, documentElement: makeElement() },
    shownRoundName: round => round.name,
    setMobileDockScrollHidden: hidden => { context.barHidden = hidden; },
    renderPlaceIcon: () => '',
    renderPlacedEntryLogo: () => '',
    renderNameWithGrade: entry => entry.teamName,
    getEntryTotalPoints: () => 5
  });
  vm.runInContext(code, context);
  context.renderQuickLook = () => context.renderHomeBoard({ id: 'round-3', name: 'Round 3' }, ranked);
  context.renderQuickLook();
  return { context, expand: getElementById('ql-expand-btn'), board: getElementById('home-board'), list: getElementById('home-board-list') };
}

test('Expand opens every class over Home, with the bottom bar showing, and closing puts it away', () => {
  const { context, board, list } = makeHome(12);
  assert.ok(board.classes.has('hidden'));

  context.showHomeBoard(true);
  assert.ok(!board.classes.has('hidden'));
  assert.equal(context.state.activeTab, 'quicklook');
  assert.equal(context.barHidden, false);
  assert.equal(list.scrollTop, 0);
  assert.deepEqual([...list.innerHTML.matchAll(/>(Class \d+)</g)].map(match => match[1]),
    Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`));

  context.showHomeBoard(false);
  assert.ok(board.classes.has('hidden'));
  assert.ok(!context.document.documentElement.classes.has('home-board-open'));
});

test('a new score keeps the leaderboard open where the reader left it', () => {
  const { context, board, list } = makeHome(12);
  context.showHomeBoard(true);
  list.scrollTop = 120;
  context.renderQuickLook();
  assert.ok(!board.classes.has('hidden'));
  assert.equal(list.scrollTop, 120);
});

test('leaving Home closes the leaderboard', () => {
  const { context, board } = makeHome(12);
  context.showHomeBoard(true);
  context.state.activeTab = 'badges';
  context.renderQuickLook();
  assert.ok(board.classes.has('hidden'));
});

test('a round with only two teams has nothing to expand', () => {
  assert.equal(makeHome(2).expand.style.display, 'none');
});

test('opening it never changes the page or saves anything', () => {
  assert.doesNotMatch(code, /switchTab|saveState|state\.\w+ = |localStorage|DeviceSetting/);
});

test('coaches can still open the timer from the leaderboard', () => {
  const start = source.indexOf('id="home-board-timer"');
  const button = source.slice(start, source.indexOf('</button>', start));
  assert.match(button, /onclick="openMobileTimerPopup\(\)"/);
  assert.match(button, /coach-only/);
  assert.match(source, /getElementById\('home-board-timer'\)\.classList\.toggle\('hidden', !visible\)/);
});
