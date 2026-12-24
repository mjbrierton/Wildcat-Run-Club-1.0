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
  // Facing us on the run, she uses the same face with her tongue moved to the side.
  const tongue = chase.match(/const TONGUE=\[(.*?)\]/)[1].match(/M[-\d ]+/g);
  assert.equal(tongue.length, 3);
  tongue.forEach((start) => assert.ok(drawing.includes(`<path d="${start} `), `tongue part ${start}`));
  // Eating her treat, she uses it without the mouth too.
  const lips = chase.match(/LIPS=\[(.*?)\]/)[1].match(/M[-\d ]+/g);
  assert.equal(lips.length, 2);
  lips.forEach((start) => assert.ok(drawing.includes(`<path d="${start} `), `mouth part ${start}`));
});

test('the launch box offers every setting, starts on the trail and saves the choice', () => {
  const context = vm.createContext({ window: {}, Image: class {}, Path2D: class {} });
  vm.runInContext(chase, context);
  const offered = [...source.matchAll(/name="remi-setting" value="(\w+)"/g)].map((match) => match[1]);
  assert.deepEqual(offered, [...context.window.RemiChase.settings]);
  assert.match(source, /name="remi-setting" value="trail" checked/);
  assert.match(source, /meta\.remiSetting = document\.querySelector\('input\[name="remi-setting"\]:checked'\)/);
  assert.match(source, /getSetting: \(\) => getRoundById\(state\.activeRoundId\)\?\.meta\?\.remiSetting/);
});

test('a round with no setting, or one we do not know, runs on the trail', () => {
  assert.match(chase, /SETTINGS\[options\.getSetting\(\)\]\|\|SETTINGS\.trail/);
});

test('her bark is a file in the site, with its credit beside it', () => {
  const file = chase.match(/new Audio\('\.\/(assets\/[\w-]+\.mp3)'\)/)[1];
  assert.ok(fs.statSync(path.join(__dirname, '..', file)).size > 1000);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'assets', 'CREDITS.txt'), 'utf8'), /remi-bark\.mp3[\s\S]+Massachusetts Institute of Technology[\s\S]+by-sa/);
});

test('one button mutes all her barks, on this device only, and nothing is spelled out', () => {
  assert.doesNotMatch(chase, /WOOF|YUM/);
  assert.equal(chase.match(/sound\.play\(\)/g).length, 1);
  assert.match(chase, /!options\.getMuted\(\)\)\{sound\.currentTime=0;sound\.play\(\)/);
  assert.match(source, /getMuted: \(\) => remiBarksMuted/);
  assert.match(source, /let remiBarksMuted = readDeviceSetting\(REMI_BARKS_KEY\) === 'off';/, 'sound starts on');
  const toggle = source.match(/function toggleRemiBarks\(\) \{[\s\S]*?\n    \}/)[0];
  assert.match(toggle, /writeDeviceSetting\(REMI_BARKS_KEY/);
  assert.doesNotMatch(toggle, /saveState|sendTimerTap/);
});
