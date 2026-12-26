const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = source.slice(
  source.indexOf('    let sidebarHideTimer = null;'),
  source.indexOf("      if (typeof setMobileDockScrollHidden === 'function') {", source.indexOf('    function toggleSidebar('))
) + '\n}';

function menu() {
  const element = (...names) => {
    const classes = new Set(names);
    return { offsetWidth: 288, classList: { add: n => classes.add(n), remove: n => classes.delete(n), contains: n => classes.has(n) } };
  };
  const sidebar = element('translate-x-full', 'invisible');
  const backdrop = element('hidden');
  const timers = new Map();
  let next = 1;
  const context = {
    document: { getElementById: id => (id === 'left-sidebar' ? sidebar : backdrop) },
    editCoachName() {},
    requestAnimationFrame() { throw new Error('opening must not wait for a later frame'); },
    setTimeout: run => { timers.set(next, run); return next++; },
    clearTimeout: id => timers.delete(id)
  };
  vm.createContext(context);
  vm.runInContext(code, context);
  return {
    toggle: open => context.toggleSidebar(open),
    runTimers: () => { const waiting = [...timers.values()]; timers.clear(); waiting.forEach(run => run()); },
    seen: () => !sidebar.classList.contains('invisible') && sidebar.classList.contains('translate-x-0'),
    hidden: () => sidebar.classList.contains('invisible'),
    covered: () => !backdrop.classList.contains('hidden')
  };
}

test('the menu stays in view when it opens right after closing', () => {
  const m = menu();
  m.toggle(true);
  m.toggle(false);
  m.toggle(true);
  m.runTimers();
  assert.ok(m.seen());
  assert.ok(m.covered());
});

test('closing right after opening leaves neither the menu nor the dark cover', () => {
  const m = menu();
  m.toggle(true);
  m.toggle(false);
  m.runTimers();
  assert.ok(m.hidden());
  assert.ok(!m.covered());
});

test('the slide animates position only, never whether the menu can be seen', () => {
  const tag = source.match(/<aside id="left-sidebar"[^>]*>/)[0];
  assert.match(tag, /transition-transform/);
  assert.doesNotMatch(tag, /transition-all/);
});
