const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup({ coach = true, canShow = true } = {}) {
  const calls = [];
  const context = vm.createContext({
    PHONE_SCREEN_QUERY: '',
    document: { getElementById: () => ({ open: false }), body: { classList: { contains: () => false } } },
    window: { matchMedia: () => ({ matches: true }) },
    state: { projectorMode: false },
    getCurrentLiveRound: () => ({ completed: false }),
    isFirebaseSignedIn: () => coach,
    showMobileTimerDialog: () => { calls.push('dialog'); return canShow; },
    openPhoneTimerRemote: () => calls.push('remote'),
    showToast: () => calls.push('toast')
  });
  vm.runInContext(slice('    function toggleTimerFullscreen()', '    // Phone remote:') + slice('    function canCoachLiveRound()', '    function updateMobileFloatingTimerButton()') + slice('    function openMobileTimerPopup()', '    // Moves the timer into'), context);
  return { context, calls };
}

test('the floating Timer button opens the same remote as Fullscreen on the round page', () => {
  assert.match(slice('id="mobile-floating-timer-btn"', '</button>'), /onclick="openMobileTimerPopup\(\)"/);
  const floating = setup();
  floating.context.openMobileTimerPopup();
  const roundPage = setup();
  roundPage.context.toggleTimerFullscreen();
  assert.deepEqual(floating.calls, ['dialog', 'remote']);
  assert.deepEqual(roundPage.calls, floating.calls);
});

test('only a signed-in coach can open it, and an old browser gets a message instead', () => {
  const visitor = setup({ coach: false });
  visitor.context.openMobileTimerPopup();
  assert.deepEqual(visitor.calls, []);
  const oldBrowser = setup({ canShow: false });
  oldBrowser.context.openMobileTimerPopup();
  assert.deepEqual(oldBrowser.calls, ['dialog', 'toast']);
});
