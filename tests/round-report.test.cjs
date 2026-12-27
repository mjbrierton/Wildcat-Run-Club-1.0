const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const code = slice('    let lastReport = null;', '    function closeMadLabReveal() {')
  + slice('    function getEntryTotalPoints(entry) {', '    function getCompletedPodiumSlots(');

function makeReports(overrides = {}) {
  const calls = { shared: [], downloads: [], toasts: [], drawn: 0 };
  const canvas = () => ({ width: 2550, height: 3300, toBlob: done => done(new Blob([new Uint8Array([255, 216, 255, 217])])) });
  const rounds = [
    { id: 'r1', name: 'Round 1 • Classic', completed: true, entries: [entry('A', 16), entry('B', 16), entry('C', 12)] },
    { id: 'r2', name: 'Round 2 • Big Cat Teams', completed: true, entries: [entry('Tigers', 13, 13), entry('Pumas', 13, 12)] },
    { id: 'r3', name: 'Round 3', completed: false, entries: [entry('A', 1)] }
  ];
  const context = vm.createContext({
    Blob, File, TextEncoder, Uint8Array, setTimeout() {},
    URL: { createObjectURL: () => 'blob:report', revokeObjectURL() {} },
    ROAR_LETTER_BADGES: [],
    CLASS_MAP: {},
    navigator: { userAgent: 'CrOS', maxTouchPoints: 0, ...overrides },
    document: {
      createElement: () => ({ remove() {}, click() { calls.downloads.push(this.download); } }),
      body: { appendChild() {} }
    },
    getRoundById: id => rounds.find(round => round.id === id),
    shownRoundName: round => round.name,
    getNonRedundantRoundPill: () => 'SEASON ’26–’27',
    getEntryGrade: () => '',
    resolveBigCatKey: () => null,
    showToast: words => calls.toasts.push(words)
  });
  vm.runInContext(code, context);
  context.drawRoundReport = async () => { calls.drawn += 1; return canvas(); };
  return { context, calls, rounds };
}

function entry(teamName, ...points) {
  return { id: teamName, teamName, classes: points.map((value, i) => ({ classId: `${teamName}${i}`, points: value })) };
}

test('A tie for first names every co-champion', () => {
  const { context, rounds } = makeReports();
  const report = context.getRoundReport(rounds[0]);
  assert.equal(report.championTitle, 'Co-Champions');
  assert.deepEqual([...report.champions], ['A', 'B']);
  assert.equal(report.highlights[0][1], '44');
  assert.deepEqual([...report.highlights[1]], ['Lead Over the Rest', '4 Points', 'Ahead of C']);
});

test('A team round adds the top classes, and climbs only show when they were recorded', () => {
  const { context, rounds } = makeReports();
  const labels = () => [...context.getRoundReport(rounds[1]).highlights].map(item => item[0]);
  assert.deepEqual(labels(), ['Points Together', 'Winning Margin', 'Top Classes']);
  rounds[1].meta = { standingsTracking: { entries: [{ id: 'Tigers', biggestRise: 1 }] } };
  assert.equal(labels().pop(), 'Biggest Climb');
});

test('The PDF is one Letter page and its table points at every part', async () => {
  const { context } = makeReports();
  const blob = context.wrapJpegInPDF(new Uint8Array([255, 216, 0, 200, 255, 217]), 2550, 3300, 'Round 2 • Cats');
  const pdf = Buffer.from(await blob.arrayBuffer()).toString('latin1');
  assert.match(pdf, /MediaBox \[0 0 612 792\]/);
  assert.match(pdf, /\/Count 1 /);
  const offsets = [...pdf.matchAll(/(\d{10}) 00000 n/g)].map(match => Number(match[1]));
  assert.equal(offsets.length, 6);
  offsets.forEach((at, index) => assert.ok(pdf.slice(at).startsWith(`${index + 1} 0 obj`)));
  assert.ok(pdf.slice(Number(pdf.match(/startxref\n(\d+)/)[1])).startsWith('xref'));
});

test('A Chromebook downloads the report, and an open round has none', async () => {
  const { context, calls } = makeReports();
  await context.downloadRoundReport('r3');
  assert.equal(calls.drawn, 0);
  await context.downloadRoundReport('r2');
  assert.deepEqual(calls.downloads, ['Wildcat Run Club - Round 2 - Big Cat Teams.pdf']);
});

test('An iPhone opens the share menu, and a late one asks for one more tap without drawing again', async () => {
  let tries = 0;
  const shared = [];
  const { context, calls } = makeReports({
    userAgent: 'iPhone',
    canShare: () => true,
    share: async ({ files }) => {
      if (++tries === 1) throw Object.assign(new Error('late'), { name: 'NotAllowedError' });
      shared.push(files[0].type);
    }
  });
  await context.downloadRoundReport('r2');
  assert.match(calls.toasts[0], /Tap Download Round Report again/);
  await context.downloadRoundReport('r2');
  assert.deepEqual(shared, ['application/pdf']);
  assert.equal(calls.drawn, 1);
  assert.equal(calls.downloads.length, 0);
});

test('A class report counts places only from finished rounds and skips a round with no points yet', () => {
  const { context, rounds } = makeReports();
  rounds.pop();
  rounds.push({ id: 'r3', name: 'Round 3', completed: false, entries: [entry('A', 1), entry('B', 0)] });
  Object.assign(context, {
    state: { rounds }, BADGE_CATALOG: [{ id: 'first', shortName: '1st Pawprint' }],
    ensureClassBadgeStore: () => ({ first: 1 }), getClassKeepsakes: () => [], renderBadgeCoinSVG: () => '<svg></svg>', getCurrentLiveRound: () => rounds[2]
  });
  context.CLASS_MAP.A0 = { name: 'Class A', grade: '4th' };
  context.CLASS_MAP.B0 = { name: 'Class B', grade: '4th' };
  const a = context.getClassReport('A0');
  assert.equal(a.pointsNote, '17 Points in 2 Rounds');
  assert.deepEqual([...a.rounds].map(round => [round.rank, round.detail]), [[1, 'Tied for 1st'], [null, 'Still Running']]);
  assert.deepEqual([...a.highlights[0]], ['Best Finish', '1st Place', 'Round 1']);
  assert.equal(context.getClassReport('B0').rounds.length, 1);
});

test('The report draws its logo from the page, so it never depends on a download', () => {
  assert.equal(source.split('id="app-logo-w"').length, 2);
  assert.ok(!code.includes('fetch('));
});
