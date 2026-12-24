const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const chase = fs.readFileSync(path.join(__dirname, '..', 'assets', 'remi-chase.js'), 'utf8');

test('old rounds show the new name without changing what is saved', () => {
  const start = source.indexOf('    function shownRoundName(round) {');
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, source.indexOf('    function getUnfinishedRound() {')), context);
  const round = { name: 'Round 4 • Race Against Remi' };
  assert.equal(context.shownRoundName(round), 'Round 4 • Run with Remi');
  assert.equal(round.name, 'Round 4 • Race Against Remi');
  assert.equal(context.shownRoundName({ name: 'Round 2 • Big Cat Duos' }), 'Round 2 • Big Cat Duos');
  assert.match(source, /id: 'race-remi',\s+title: 'Run with Remi'/);
});

test('the chase only draws: it never touches scores, the shared timer or saved settings', () => {
  assert.doesNotMatch(chase, /firebase|localStorage|saveState|sendTimerTap|liveTimer|fetch\(/);
});

test('the chase stays off phones and other formats', () => {
  const body = source.slice(source.indexOf('    function updateRemiChase() {'));
  assert.match(body.slice(0, 900), /round\.formatId === 'race-remi'/);
  assert.match(body.slice(0, 900), /!window\.matchMedia\(PHONE_SCREEN_QUERY\)\.matches/);
});

test('the sitting drawing still has the parts that move', () => {
  const drawing = source.split('\n').find((line) => line.includes('id="icon-remi-sitting"'));
  assert.match(drawing, /scale\(\.1\)"><g stroke-width="44"/, 'the outline comes first');
  assert.match(drawing, /<g transform="rotate\(-2 0 300\)">(?!.*<g transform="rotate\(-2 0 300\)">)/, 'the head comes last');
  const leg = chase.match(/const LIFTED_LEG=\[(.*?)\]/)[1].match(/M[\d ]+/g);
  assert.equal(leg.length, 6);
  leg.forEach((start) => assert.ok(drawing.includes(`<path d="${start} `), `leg part ${start}`));
});
