const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const context = vm.createContext({});
vm.runInContext(source.slice(
  source.indexOf('    const DEVICE_VIEW_KEYS = ['),
  source.indexOf('    let state = loadState();')
), context);

const rounds = () => [{ id: 'round-1', completed: true }, { id: 'round-2', completed: false }];

test('another coach\'s page, timer panel, and profile do not move this device', () => {
  const merged = context.keepDeviceView(
    { activeTab: 'badges', activeRoundId: 'round-1', showTimer: false, selectedProfileClassId: 'puma', rounds: rounds(), score: 99 },
    { activeTab: 'round-2', activeRoundId: 'round-2', showTimer: true, selectedProfileClassId: 'tiger' }
  );
  assert.equal(merged.activeTab, 'round-2');
  assert.equal(merged.activeRoundId, 'round-2');
  assert.equal(merged.showTimer, true);
  assert.equal(merged.selectedProfileClassId, 'tiger');
  assert.equal(merged.score, 99);
});

test('a device goes to Quick Look if the round it was viewing is deleted', () => {
  const merged = context.keepDeviceView(
    { activeTab: 'badges', activeRoundId: 'round-2', rounds: rounds() },
    { activeTab: 'round-3', activeRoundId: 'round-3' }
  );
  assert.equal(merged.activeTab, 'quicklook');
  assert.equal(merged.activeRoundId, 'round-2');
});

test('when an older round was left open, the newest open round is the live one', () => {
  const merged = context.keepDeviceView(
    { activeTab: 'quicklook', activeRoundId: 'round-2', rounds: [...rounds(), { id: 'round-3', completed: false }] },
    { activeTab: 'quicklook', activeRoundId: 'round-2' }
  );
  assert.equal(merged.activeRoundId, 'round-3');
  const live = vm.createContext({ state: { rounds: [...rounds(), { id: 'round-3', completed: false }] } });
  vm.runInContext(source.slice(source.indexOf('    function getUnfinishedRound('), source.indexOf('    function getCurrentLiveRound(')), live);
  assert.equal(live.getUnfinishedRound().id, 'round-3');
});
