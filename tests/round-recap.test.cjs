const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const helpers = source.slice(
  source.indexOf('    function getEntryTotalPoints('),
  source.indexOf('    // Safely escapes plain text')
);
const context = vm.createContext({});
vm.runInContext(helpers, context);

function entry(id, points) {
  return { id, teamName: id, classes: [{ points }] };
}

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
  assert.equal(recap.highlights[0].label, 'Shared first place');
  assert.equal(recap.highlights[0].text, 'A, B finished with 16 points.');
  assert.equal(recap.highlights.some(item => item.label === 'Winning margin'), false);
  assert.deepEqual(Array.from(context.getStandingsRanks(round.entries), item => item.rank), [1, 1, 3]);
});

test('recorded score changes capture the largest observed climbs and drops', () => {
  const round = { completed: false, entries: [entry('A', 2), entry('B', 1), entry('C', 0)] };
  context.recordStandings(round);
  round.entries[2].classes[0].points = 3;
  context.recordStandings(round, true);
  round.completed = true;
  const recap = context.getRoundRecap(round);
  assert.equal(recap.highlights.find(item => item.label === 'Biggest observed climb').text,
    'C climbed 2 places during recorded updates.');
  assert.equal(recap.highlights.find(item => item.label === 'Biggest observed drop').text,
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
