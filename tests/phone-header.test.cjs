const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup(rounds = []) {
  const element = () => ({ textContent: '', classes: {}, classList: { toggle(name, on) { this.owner.classes[name] = on; } } });
  const elements = { 'header-page-title': element(), 'header-club-name': element() };
  Object.values(elements).forEach(el => { el.classList.owner = el; });
  const context = vm.createContext({
    state: { activeTab: 'quicklook' },
    document: { getElementById: id => elements[id] },
    getRoundById: id => rounds.find(round => round.id === id) || null,
    shownRoundName: round => round.name
  });
  vm.runInContext(slice('    function getHeaderTitle(', '    function renderNavigation('), context);
  return { elements, show(tab) { context.state.activeTab = tab; context.showHeaderTitle(); return elements['header-page-title'].textContent; } };
}

test('Home keeps Wildcat Run Club, and other pages swap in their own title on phones only', () => {
  const { elements, show } = setup();
  const club = elements['header-club-name'];
  assert.equal(show('badges'), 'Badges');
  assert.deepEqual(club.classes, { hidden: true, 'md:inline': true });
  assert.equal(show('quicklook'), '');
  assert.deepEqual(club.classes, { hidden: false, 'md:inline': false });
  assert.match(source, /id="header-page-title" class="md:hidden"/);
});

test('Every page has a header title', () => {
  const { show } = setup();
  const pages = slice('const viewMap = {', '};').match(/\w+(?=: 'view-)/g).filter(page => page !== 'quicklook');
  assert.ok(pages.length >= 10);
  for (const page of pages) assert.ok(show(page), page);
});

test('A round shows its short name, whatever a coach called it', () => {
  const { show } = setup([{ id: 'round-3', name: 'Round 3 • Big Cat Teams' }, { id: 'odd', name: 'Turkey Trot' }]);
  assert.equal(show('round-3'), 'Round 3');
  assert.equal(show('odd'), 'Round');
});
