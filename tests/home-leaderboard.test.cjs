const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = source.indexOf('    let homeBoardOpen = false;');
const code = source.slice(start, source.indexOf('    function renderQuickLook() {', start));

function makeHome(classCount, { coach = false } = {}) {
  const elements = {};
  const makeElement = () => {
    const classes = new Set(['hidden']);
    return {
      style: {}, innerHTML: '', textContent: '', scrollTop: 50, classes,
      classList: { remove: name => classes.delete(name), toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
      focus() {}
    };
  };
  const getElementById = id => (elements[id] ||= makeElement());
  const ranked = Array.from({ length: classCount }, (_, i) => ({ rank: i + 1, entry: { id: `e${i + 1}`, teamName: `Class ${i + 1}`, classes: [{ classId: `c${i + 1}`, points: 5, status: 'Please Update' }] } }));
  const context = vm.createContext({
    state: { activeTab: 'quicklook', rounds: [{}, {}] },
    document: { getElementById, documentElement: makeElement(), querySelectorAll: () => [...getElementById('home-board-list').innerHTML.matchAll(/data-entry-id="(\w+)"/g)].map(match => ({ dataset: { entryId: match[1] } })) },
    canCoachLiveRound: () => coach && !context.finished,
    isFirebaseSignedIn: () => coach,
    canDeleteRound: round => coach && (!round.completed || Boolean(context.headCoach)),
    getNonRedundantRoundPill: () => 'Season ’26–’27',
    setPhoneZoomLock: locked => { context.zoomLocked = locked; },
    escapeHTML: text => text,
    drawnIcon: () => '',
    CLASS_MAP: {},
    pendingChecks: new Map(),
    renderEffortRow: () => '', // effort buttons have their own tests in trends.test.cjs
    window: { addEventListener() {} },
    clearTimeout() {},
    setTimeout: action => { context.later = action; },
    setClassResultStatus: (...args) => { context.checkedIn = args; },
    askBeforeDanger: question => { context.asked = question; },
    toggleRoundCompleted: id => { context.completed = id; },
    getRoundById: id => ({ id, name: 'Round 3', completed: Boolean(context.alreadyDone) }),
    shownRoundName: round => round.name,
    setMobileDockScrollHidden: hidden => { context.barHidden = hidden; },
    renderPlaceIcon: () => '',
    renderPlacedEntryLogo: () => '',
    renderNameWithGrade: entry => entry.teamName,
    getEntryTotalPoints: () => 5
  });
  vm.runInContext(code, context);
  context.renderQuickLook = () => context.renderHomeBoard({ id: 'round-3', name: 'Round 3', completed: Boolean(context.finished) }, ranked);
  context.renderQuickLook();
  return { context, expand: getElementById('ql-expand-btn'), ranked, board: getElementById('home-board'), list: getElementById('home-board-list') };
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

test('a coach gets the remote with Yes and No, a student gets neither', () => {
  const coach = makeHome(12, { coach: true });
  coach.context.showHomeBoard(true);
  assert.ok(coach.board.classes.has('is-remote'));
  assert.equal(coach.context.zoomLocked, true);
  assert.equal(coach.list.innerHTML.match(/pickCheck\(/g).length, 24);
  assert.match(coach.list.innerHTML, /Complete Round/);

  const student = makeHome(12);
  student.context.showHomeBoard(true);
  assert.ok(!student.board.classes.has('is-remote'));
  assert.doesNotMatch(student.list.innerHTML, /pickCheck|data-edit|Complete Round|toggleHomePoints/);
  assert.match(source, /id="ql-mini-timer" class="mini-timer hidden"/);
});

test('a saved answer is one button that opens with a press and hold', () => {
  const coach = makeHome(3, { coach: true });
  coach.ranked[0].entry.classes[0].status = 'Yes';
  coach.context.showHomeBoard(true);
  assert.match(coach.list.innerHTML, /data-edit="\w+"[^>]*>Point Earned!</);
  assert.equal(coach.list.innerHTML.match(/pickCheck\(/g).length, 4);
});

test('rows keep their places while a coach is tapping, then settle into the new order', () => {
  const { context, list, ranked } = makeHome(3, { coach: true });
  const order = () => [...list.innerHTML.matchAll(/data-entry-id="(\w+)"/g)].map(match => match[1]);
  context.showHomeBoard(true);
  context.setHomeCheckIn('round-3', 'e3', 'c3', 'Yes');
  assert.deepEqual([...context.checkedIn], ['round-3', 'e3', 'c3', 'Yes']);
  ranked.unshift(ranked.pop()); // the third class moves into first
  context.renderQuickLook();
  assert.deepEqual(order(), ['e1', 'e2', 'e3']);
  context.later();
  assert.deepEqual(order(), ['e3', 'e1', 'e2']);
});

test('Complete Round asks first, and never reopens a round the other coach just finished', () => {
  const { context } = makeHome(12, { coach: true });
  context.completeHomeRound('round-3');
  assert.equal(context.asked.title, 'Are you sure?');
  assert.equal(context.completed, undefined);
  context.alreadyDone = true;
  context.asked.action();
  assert.equal(context.completed, undefined);
  context.alreadyDone = false;
  context.asked.action();
  assert.equal(context.completed, 'round-3');
});

test('Home keeps the newest finished round, even after someone looks at an older one', () => {
  const context = vm.createContext({ state: { activeRoundId: 'round-1', rounds: [{ id: 'round-1', completed: true }, { id: 'round-2', completed: true }] } });
  vm.runInContext(source.slice(source.indexOf('    function getUnfinishedRound('), source.indexOf('    function openWhyWeRunModal(')), context);
  assert.equal(context.getCurrentLiveRound().id, 'round-2');
  context.state.rounds.push({ id: 'round-3', completed: false });
  assert.equal(context.getCurrentLiveRound().id, 'round-3');
});

test('opening it never changes the page or saves anything', () => {
  const opening = code.slice(code.indexOf('    function showHomeBoard('), code.indexOf('    function holdHomeRows('));
  assert.doesNotMatch(opening, /switchTab|saveState|state\.\w+ = |localStorage|DeviceSetting/);
});

test('the buttons at the end of the list match the round and the person', () => {
  const { context, list } = makeHome(12, { coach: true });
  context.showHomeBoard(true);
  assert.match(list.innerHTML, /Back to Top[\s\S]*completeHomeRound\('round-3'\)[\s\S]*deleteCurrentRound\('round-3'\)/);
  context.finished = true;
  context.renderQuickLook();
  assert.match(list.innerHTML, /toggleRoundCompleted\('round-3'\)/);
  assert.doesNotMatch(list.innerHTML, /completeHomeRound|Back to Top|Delete Round/);
  context.headCoach = true;
  context.renderQuickLook();
  assert.match(list.innerHTML, /deleteCurrentRound\('round-3'\)/);

  const student = makeHome(12);
  student.context.showHomeBoard(true);
  assert.match(student.list.innerHTML, /Back to Top/);
  assert.doesNotMatch(student.list.innerHTML, /Round Details|Delete Round|toggleRoundCompleted|completeHomeRound/);
});

test('the season shows on Home, in the leaderboard and on Past Rounds', () => {
  const { context } = makeHome(12);
  assert.equal(context.document.getElementById('ql-season').textContent, 'Season ’26–’27');
  assert.equal(context.document.getElementById('home-board-season').textContent, 'Season ’26–’27');
  assert.match(source, /class="season-label block md:hidden">\$\{getNonRedundantRoundPill\(round\)\}/);
});

test('any coach can delete an open round, but only a Head Coach can delete a finished one', () => {
  const from = source.indexOf('    function canDeleteRound(');
  const deleteCode = source.slice(from, source.indexOf('    function toggleTimerFullscreen(', from));
  const makeRounds = completed => [{ id: 'r1', completed: true }, { id: 'r2', completed }];
  const tryDelete = ({ completed, headCoach = false, projectorMode = false, sharedCompleted = completed }) => {
    const toasts = [];
    const context = vm.createContext({
      state: { rounds: makeRounds(completed), activeTab: 'quicklook', projectorMode }, headCoachVerified: headCoach, homeBoardOpen: true,
      isFirebaseSignedIn: () => true, renderAll() {}, showToast: text => toasts.push(text), shownRoundName: round => round.id,
      saveState: change => {
        const device = context.state;
        context.state = { ...device, rounds: makeRounds(sharedCompleted) };
        context.saved = change();
        context.state = device;
      }
    });
    vm.runInContext(deleteCode, context);
    context.deleteRound('r2');
    return { left: context.state.rounds.length, saved: context.saved, toasts };
  };
  assert.equal(tryDelete({ completed: false }).saved, true);
  assert.equal(tryDelete({ completed: true, headCoach: true }).saved, true);
  assert.equal(tryDelete({ completed: false, projectorMode: true }).left, 2);
  const refused = tryDelete({ completed: true });
  assert.equal(refused.left, 2);
  assert.match(refused.toasts[0], /Only a Head Coach/);
  // The other coach finished it a moment ago and this device has not heard yet.
  assert.equal(tryDelete({ completed: false, sharedCompleted: true }).saved, false);
});

test('a round that was finished once stays Head Coach only to delete, even after it is reopened', () => {
  const from = source.indexOf('    function toggleRoundCompleted(');
  const code = source.slice(from, source.indexOf('    // Opens the "are you sure?" box.', from))
    + source.slice(source.indexOf('    function canDeleteRound('), source.indexOf('    function deleteCurrentRound('));
  // Rounds 1 and 2 were finished before the marker existed.
  const oldRound = { id: 'r1', completed: true };
  const newRound = { id: 'r2', completed: false };
  const context = vm.createContext({
    state: { rounds: [oldRound, newRound], projectorMode: false }, headCoachVerified: false,
    getRoundById: id => [oldRound, newRound].find(round => round.id === id),
    isFirebaseSignedIn: () => true, saveState() {}, renderAll() {}, showToast() {}, shownRoundName: round => round.id, commitAllChecks() {}
  });
  vm.runInContext(code, context);
  assert.equal(context.canDeleteRound(newRound), true);
  context.toggleRoundCompleted('r1');
  context.toggleRoundCompleted('r2');
  context.toggleRoundCompleted('r2');
  assert.equal(oldRound.completed, false);
  assert.equal(newRound.completed, false);
  assert.equal(context.canDeleteRound(oldRound), false);
  assert.equal(context.canDeleteRound(newRound), false);
  context.headCoachVerified = true;
  assert.equal(context.canDeleteRound(oldRound), true);
});

test('Only a finished round offers its report, to coaches and students', () => {
  for (const coach of [true, false]) {
    const { context, list } = makeHome(12, { coach });
    context.showHomeBoard(true);
    assert.ok(!list.innerHTML.includes('Download Round Report'));
    context.finished = true;
    context.renderQuickLook();
    assert.ok(list.innerHTML.includes("downloadRoundReport('round-3')"));
    assert.equal(list.innerHTML.includes('Reopen Round'), coach);
    assert.equal(list.innerHTML.includes('Back to Top'), !coach);
  }
});
