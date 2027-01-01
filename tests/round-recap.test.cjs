const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const landmarkConfig = source.match(/    const LANDMARK_DESTINATIONS = \{[\s\S]*?\n    \};/)[0];
const badgeCore = source.slice(
  source.indexOf('    function ensureClassBadgeStore('),
  source.indexOf('    function renderStandingsProgress(')
) + source.slice(
  source.indexOf('    function getClassAllTimePoints('),
  source.indexOf('    function renderTeamProfile(')
);
const badgeViewHelpers = source.slice(
  source.indexOf('    function getTotalEarnedBadgeCount('),
  source.indexOf('    function renderBadges(')
);
const helpers = source.slice(
  source.indexOf('    function getEntryTotalPoints('),
  source.indexOf('    // Safely escapes plain text')
);
const drawnIcon = (name) => `<svg data-icon="${name}"></svg>`;
let dateKey = '2026-12-01';
const context = vm.createContext({
  drawnIcon,
  getGurneeDateKey: () => dateKey,
  CLASS_MAP: { tiger: { name: 'Tigers' }, puma: { name: 'Pumas' } },
  escapeHTML: value => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
});
vm.runInContext(`${landmarkConfig}\n${helpers}`, context);

function makeBadgeContext(state) {
  const allClasses = [{ id: 'tiger', name: 'Tigers' }, { id: 'puma', name: 'Pumas' }];
  const badgeCatalog = [
    'roar-status', 'roar-r1', 'first-pawprint', 'squad-sync', 'streak-3',
    'streak-5', 'streak-10', 'pts-25', 'pts-50', 'pts-75', 'pts-100', 'perfect-round'
  ].map(id => ({ id }));
  const badgeContext = vm.createContext({
    ALL_CLASSES: allClasses,
    BADGE_CATALOG: badgeCatalog,
    ROAR_LETTER_BADGES: [{ id: 'roar-r1' }, { id: 'roar-o' }, { id: 'roar-a' }, { id: 'roar-r2' }],
    state,
    hasBadgeHuntStarted: () => true,
    BADGE_MAP: {},
    renderBadgeCoinSVG: () => '<svg ></svg>',
    getGurneeDateKey: () => '2026-12-18',
    saveStateLocally() {},
    saveState() {},
    firebaseCoachAuthorized: false,
    firebaseSnapshotReceived: false,
    firebaseApplyingRemote: false
  });
  vm.runInContext(`let badgeMigrationPending = false;\n${badgeCore}\n${badgeViewHelpers}`, badgeContext);
  return badgeContext;
}

function entry(id, points) {
  return { id, teamName: id, classes: [{ points }] };
}

test('bookmark and Apple home-screen icons reference deployed assets', () => {
  assert.match(source, /rel="icon"[^>]+href="\.\/assets\/wildcat-icon\.svg"/);
  assert.match(source, /rel="apple-touch-icon"[^>]+href="\.\/assets\/apple-touch-icon\.png"/);
  const png = fs.readFileSync(path.join(__dirname, '..', 'assets', 'apple-touch-icon.png'));
  assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'assets', 'wildcat-icon.svg'), 'utf8'), /<svg/);
});

test('completed rounds without history show results without inventing swings', () => {
  const round = { entries: [entry('Tigers', 26), entry('Pumas', 25), entry('Jaguars', 24)] };
  const recap = context.getRoundRecap(round);
  assert.equal(recap.highlights[0].text, 'Tigers finished with 26 points.');
  assert.equal(recap.highlights[1].text, '75 points across 3 entries.');
  assert.equal(recap.highlights[2].text, '1 point ahead of Pumas.');
  assert.match(recap.historyNote, /was not recorded/);
  assert.equal(recap.highlights.length, 3);
});

test('tied winners share first place and have no winning margin', () => {
  const round = { entries: [entry('A', 16), entry('B', 16), entry('C', 15)] };
  const recap = context.getRoundRecap(round);
  assert.equal(recap.highlights[0].label, 'Shared First Place');
  assert.equal(recap.highlights[0].text, 'A, B finished with 16 points.');
  assert.equal(recap.highlights.some(item => item.label === 'Winning Margin'), false);
  assert.deepEqual(Array.from(context.getStandingsRanks(round.entries), item => item.rank), [1, 1, 3]);
  const slots = context.getCompletedPodiumSlots(round.entries);
  assert.deepEqual(Array.from(slots, item => item.rank), [1, 1, 3]);
  assert.deepEqual(Array.from(slots, item => item.placeLabel), ['TIED 1ST PLACE', 'TIED 1ST PLACE', '3RD PLACE']);
  assert.deepEqual(Array.from(slots, item => item.medal), ['gold', 'gold', 'bronze']);
});

test('completed podium includes all tied third-place entries without affecting normal order', () => {
  const tied = [entry('A', 9), entry('B', 8), entry('C', 7), entry('D', 7), entry('E', 6)];
  const slots = context.getCompletedPodiumSlots(tied);
  assert.deepEqual(Array.from(slots, item => item.entry.id), ['B', 'A', 'C', 'D']);
  assert.deepEqual(Array.from(slots, item => item.rank), [2, 1, 3, 3]);
  assert.deepEqual(Array.from(slots, item => item.placeLabel), ['2ND PLACE', '1ST PLACE', 'TIED 3RD PLACE', 'TIED 3RD PLACE']);
  assert.deepEqual(Array.from(context.getCompletedPodiumSlots(tied.slice(0, 3)), item => item.entry.id), ['B', 'A', 'C']);
});

test('recorded score changes capture the largest observed climbs and drops', () => {
  const round = { completed: false, entries: [entry('A', 2), entry('B', 1), entry('C', 0)] };
  context.recordStandings(round);
  round.entries[2].classes[0].points = 3;
  context.recordStandings(round, true);
  round.completed = true;
  const recap = context.getRoundRecap(round);
  assert.equal(recap.highlights.find(item => item.label === 'Biggest Observed Climb').text,
    'C climbed 2 places during recorded updates.');
  assert.equal(recap.highlights.find(item => item.label === 'Biggest Observed Drop').text,
    'A, B dropped 1 place during recorded updates.');
  assert.match(recap.historyNote, /corrections can affect it/);
  const saved = JSON.stringify(round.meta);
  context.recordStandings(round, true);
  assert.equal(JSON.stringify(round.meta), saved);
});

test('the actual score controls record changes without altering result behavior', () => {
  const controls = source.slice(
    source.indexOf('    function setClassResultStatus('),
    source.indexOf('    function exportCSV(')
  );
  const round = { id: 'r', completed: false, entries: [
    { ...entry('A', 0), classes: [{ classId: 'a', points: 0, streak: 0, status: 'Please Update' }] },
    { ...entry('B', 0), classes: [{ classId: 'b', points: 0, streak: 0, status: 'Please Update' }] }
  ] };
  Object.assign(context, {
    state: { projectorMode: false },
    getRoundById: () => round,
    recordBadgeCheckIn() {},
    ensureBadgeProgress: () => ({ streaks: {}, streakDates: {}, checkInsByRound: {} }),
    triggerPointCelebration() {},
    saveState() {},
    renderAll() {}
  });
  vm.runInContext('let openLeaderboardEditKey = "";\n' + controls, context);
  context.setClassResultStatus('r', 'A', 'a', 'Yes');
  assert.equal(round.entries[0].classes[0].points, 1);
  assert.equal(round.entries[0].classes[0].streak, 1);
  assert.equal(round.meta.standingsTracking.updates, 1);
  context.adjustClassPoints('r', 'B', 'b', 1);
  assert.equal(round.entries[1].classes[0].status, 'Yes');
  assert.equal(round.meta.standingsTracking.updates, 2);
  assert.equal(round.meta.standingsTracking.entries.find(item => item.id === 'B').biggestRise, 1);
});

test('graph keeps the starting standings and last update on each recorded day', () => {
  dateKey = '2026-12-01';
  const round = { completed: false, entries: [entry('A', 1), entry('B', 0)] };
  context.recordStandings(round);
  round.entries[1].classes[0].points = 1;
  context.recordStandings(round, true);
  round.entries[1].classes[0].points = 2;
  context.recordStandings(round, true);
  dateKey = '2026-12-02';
  round.entries[0].classes[0].points = 3;
  context.recordStandings(round, true);
  const snapshots = round.meta.standingsTracking.snapshots;
  assert.equal(snapshots.length, 3);
  assert.deepEqual(Array.from(snapshots, snapshot => snapshot.date), ['2026-12-01', '2026-12-01', '2026-12-02']);
  assert.deepEqual(Array.from(snapshots, snapshot => snapshot.ranks.find(item => item.id === 'B').rank), [2, 1, 2]);
  const graph = context.renderStandingsProgress(round);
  assert.match(graph, /<svg/);
  assert.match(graph, /B: #1 on 2026-12-01/);
  assert.match(graph, /View Standings Data/);
});

test('graph starts with current standings for existing rounds, and does not invent old history', () => {
  dateKey = '2026-12-03';
  const round = { completed: false, entries: [entry('<A>', 4), entry('B', 2)],
    meta: { standingsTracking: { updates: 5, entries: [] } } };
  assert.match(context.renderStandingsProgress(round), /Not enough recorded standings/);
  context.recordStandings(round);
  round.entries[1].classes[0].points = 5;
  context.recordStandings(round, true);
  assert.equal(round.meta.standingsTracking.snapshots.length, 2);
  const graph = context.renderStandingsProgress(round);
  assert.match(graph, /&lt;A&gt;/);
  assert.doesNotMatch(graph, /<A>/);
  assert.match(graph, /recording began/);
});

test('landmark expedition aggregates class points and converts progress using the configured goal', () => {
  const round = {
    formatId: 'landmark-expedition',
    meta: { landmarkExpedition: { destinationId: 'marathon', pointGoal: 200 } },
    entries: [
      { classes: [{ classId: 'tiger', points: 10 }, { classId: 'puma', points: 4 }] },
      { classes: [{ classId: 'tiger', points: 5 }] }
    ]
  };
  const banner = context.renderLandmarkExpedition(round);
  assert.match(banner, /19 \/ 200 school points/);
  assert.match(banner, /≈ 2 mi/);
  assert.match(banner, /Tigers/);
  assert.match(banner, /15 PTS · ≈ 2 mi/);
  assert.match(banner, /Pumas/);
  assert.match(banner, /4 PTS · ≈ 1 mi/);
  assert.match(banner, /aria-valuemax="200"/);
  assert.match(banner, /aria-valuenow="19"/);
});

test('landmark progress caps the bar, shows destination reached, and supports floor landmarks', () => {
  const round = {
    formatId: 'landmark-expedition',
    meta: { landmarkExpedition: { destinationId: 'willis-tower', pointGoal: 120 } },
    entries: [{ classes: [{ classId: 'tiger', points: 125 }] }]
  };
  const banner = context.renderLandmarkExpedition(round);
  assert.match(banner, /110 floors/);
  assert.match(banner, /Destination reached!/);
  assert.match(banner, /aria-valuenow="120"/);
  assert.match(banner, /style="width:100%"/);
});

test('landmark expedition rejects invalid goals and stores valid destination and goal in round metadata', () => {
  const modal = { dataset: { formatId: 'landmark-expedition' } };
  const values = {
    'launch-modal': modal,
    'modal-round-name': { value: 'Expedition' },
    'modal-landmark-select': { value: 'across-usa' },
    'modal-landmark-goal': { valueAsNumber: 119 }
  };
  const messages = [];
  Object.assign(context, {
    state: { rounds: [], activeRoundId: null, activeTab: null },
    window: { matchMedia: () => ({ matches: false }) },
    document: { getElementById: id => values[id] || null },
    CONTEST_FORMATS: [{ id: 'landmark-expedition', title: 'Landmark Expedition' }],
    buildEntriesForFormat: () => [{ classes: [{ classId: 'tiger', points: 0 }] }],
    recordStandings() {},
    closeLaunchModal() {},
    saveState() {},
    renderAll() {},
    showToast: message => messages.push(message)
  });
  const launch = source.slice(
    source.indexOf('    function confirmLaunchRound()'),
    source.indexOf('    function checkMidnightRollover()')
  );
  vm.runInContext(launch, context);

  context.confirmLaunchRound();
  assert.equal(context.state.rounds.length, 0);
  assert.match(messages[0], /120 to 240 points/);

  values['modal-landmark-goal'].valueAsNumber = 180;
  context.confirmLaunchRound();
  assert.equal(context.state.rounds.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.rounds[0].meta.landmarkExpedition)), {
    destinationId: 'across-usa',
    pointGoal: 180
  });
});

test('new badge season clears old awards and does not backfill old points, streaks, or completed rounds', () => {
  const state = {
    activeRoundId: 'old-completed',
    rounds: [{
      id: 'old-completed',
      completed: true,
      entries: [{ classes: [{ classId: 'tiger', points: 40, streak: 8, missedDays: 0 }] }]
    }],
    classBadges: { tiger: { 'roar-r1': { earnedAt: 1 }, 'pts-25': { earnedAt: 2 } } }
  };
  const badgeContext = makeBadgeContext(state);
  badgeContext.evaluateAllBadges();

  assert.deepEqual(JSON.parse(JSON.stringify(state.classBadges)), { tiger: {}, puma: {} });
  assert.equal(state.badgeProgress.pointBaselines.tiger, 40);
  assert.deepEqual(Array.from(state.badgeProgress.completedRoundIds), ['old-completed']);
  assert.equal(badgeContext.getTotalEarnedBadgeCount(), 0);
  assert.match(badgeContext.renderBadgeEmptyState(0), /Wildcat Trophy Case[\s\S]*No badges yet\. Every class starts fresh!/);
  assert.match(badgeContext.renderBadgeEmptyState(1), /Wildcat Trophy Case[\s\S]*>1 badge earned so far</);
  assert.match(badgeContext.renderBadgeEmptyState(12), />12 badges earned so far</);

  state.rounds[0].entries[0].classes[0].points = 64;
  badgeContext.evaluateAllBadges();
  assert.equal(state.classBadges.tiger['pts-25'], undefined);
  state.rounds[0].entries[0].classes[0].points = 65;
  badgeContext.evaluateAllBadges();
  assert.ok(state.classBadges.tiger['pts-25']);
  assert.equal(state.classBadges.tiger['perfect-round'], undefined);

  const activeEntry = { classes: [{ classId: 'puma', points: 0, status: 'Please Update', missedDays: 0 }] };
  const activeRound = { id: 'new-round', completed: false, entries: [activeEntry] };
  state.rounds.push(activeRound);
  let checkInDate = '2026-12-18';
  badgeContext.getGurneeDateKey = () => checkInDate;
  badgeContext.recordBadgeCheckIn(activeRound, activeEntry, 'puma', 'Yes');
  badgeContext.recordBadgeCheckIn(activeRound, activeEntry, 'puma', 'Yes');
  badgeContext.evaluateAllBadges();
  assert.equal(state.classBadges.puma['streak-3'], undefined);
  checkInDate = '2026-12-19';
  badgeContext.recordBadgeCheckIn(activeRound, activeEntry, 'puma', 'Yes');
  checkInDate = '2026-12-20';
  badgeContext.recordBadgeCheckIn(activeRound, activeEntry, 'puma', 'Yes');
  badgeContext.evaluateAllBadges();
  assert.ok(state.classBadges.puma['streak-3']);
});

test('new paired-round check-ins and post-launch completed rounds can earn badges', () => {
  const state = {
    activeRoundId: 'old-round',
    rounds: [{
      id: 'old-round',
      completed: false,
      entries: [{ classes: [
        { classId: 'tiger', points: 12, status: 'Yes', missedDays: 0 },
        { classId: 'puma', points: 12, status: 'Yes', missedDays: 0 }
      ] }]
    }],
    classBadges: {}
  };
  const badgeContext = makeBadgeContext(state);
  badgeContext.evaluateAllBadges();
  assert.equal(state.classBadges.tiger['squad-sync'], undefined);

  const newEntry = { classes: [
    { classId: 'tiger', points: 0, status: 'Please Update', missedDays: 0 },
    { classId: 'puma', points: 0, status: 'Please Update', missedDays: 0 }
  ] };
  const newRound = { id: 'new-round', completed: false, entries: [newEntry] };
  state.rounds.push(newRound);
  newEntry.classes[0].points = 1;
  newEntry.classes[0].status = 'Yes';
  badgeContext.recordBadgeCheckIn(newRound, newEntry, 'tiger', 'Yes');
  assert.equal(state.classBadges.tiger['squad-sync'], undefined);
  newEntry.classes[1].points = 1;
  newEntry.classes[1].status = 'Yes';
  badgeContext.recordBadgeCheckIn(newRound, newEntry, 'puma', 'Yes');
  assert.ok(state.classBadges.tiger['squad-sync']);
  assert.ok(state.classBadges.puma['squad-sync']);

  newRound.completed = true;
  badgeContext.evaluateAllBadges();
  assert.ok(state.classBadges.tiger['perfect-round']);
  assert.ok(state.classBadges.puma['perfect-round']);
});

test('Firebase removing empty badge collections does not reset earned badges or baselines', () => {
  const state = {
    activeRoundId: 'round',
    rounds: [{ id: 'round', completed: false, entries: [{ classes: [
      { classId: 'tiger', points: 15, status: 'Please Update', missedDays: 0 }
    ] }] }],
    classBadges: { tiger: { 'first-pawprint': { earnedAt: 123 } } },
    badgeProgress: {
      version: 1,
      pointBaselines: { tiger: 14, puma: 0 },
      streaks: { tiger: 1, puma: 0 }
    }
  };
  const badgeContext = makeBadgeContext(state);
  badgeContext.evaluateAllBadges();

  assert.equal(state.classBadges.tiger['first-pawprint'].earnedAt, 123);
  assert.equal(state.badgeProgress.pointBaselines.tiger, 14);
  assert.equal(state.badgeProgress.streaks.tiger, 1);
  assert.deepEqual(Array.from(state.badgeProgress.completedRoundIds), []);
  assert.deepEqual(Object.keys(state.badgeProgress.checkInsByRound), []);
  badgeContext.recordBadgeCheckIn(state.rounds[0], state.rounds[0].entries[0], 'tiger', 'Yes');
  assert.equal(state.badgeProgress.streaks.tiger, 2);
});

test('mobile header keeps the live-round shortcut hidden even when navigation updates it', () => {
  const mobileHeaderStyles = source.match(/@media \(max-width: 767px\) \{[\s\S]*?\n    \}/g).find(block => block.includes('main > header {'));
  assert.match(mobileHeaderStyles, /main > header\s*\{\s*flex-wrap:\s*nowrap;/);
  assert.match(mobileHeaderStyles, /#header-live-round-btn\s*\{\s*display:\s*none !important;/);
});
