const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = source.indexOf('    let homeBoardOpen = false;');
const code = source.slice(start, source.indexOf('    function renderQuickLook() {', start));

function makeHome(classCount) {
  const makeElement = () => ({
    style: {}, attributes: {}, hidden: true, innerHTML: '', scrolled: 0,
    classList: { toggle(name, on) { this.owner.hidden = on; } },
    setAttribute(name, value) { this.attributes[name] = value; },
    getBoundingClientRect: () => ({ top: -200 }),
    scrollIntoView() { this.scrolled += 1; }
  });
  const elements = {};
  const getElementById = id => {
    if (!elements[id]) {
      elements[id] = makeElement();
      elements[id].classList.owner = elements[id];
    }
    return elements[id];
  };
  const ranked = Array.from({ length: classCount }, (_, i) => ({ rank: i + 1, entry: { id: `e${i + 1}`, teamName: `Class ${i + 1}` } }));
  const context = vm.createContext({
    document: { getElementById },
    renderPlacedEntryLogo: () => '',
    renderNameWithGrade: entry => entry.teamName,
    getEntryTotalPoints: () => 5
  });
  vm.runInContext(code, context);
  context.renderQuickLook = () => context.renderHomeBoard({ id: 'round-3' }, ranked);
  context.renderQuickLook();
  return { context, button: getElementById('ql-expand-btn'), board: getElementById('ql-full-board'), card: getElementById('ql-snapshot-card') };
}

test('Expand shows every class after the top three, and Close Leaderboard puts them away', () => {
  const { context, button, board, card } = makeHome(12);
  assert.equal(button.textContent, 'Expand');
  assert.equal(board.hidden, true);

  context.toggleHomeBoard();
  assert.equal(button.textContent, 'Close Leaderboard');
  assert.equal(button.attributes['aria-expanded'], 'true');
  assert.equal(board.hidden, false);
  assert.deepEqual([...board.innerHTML.matchAll(/>(Class \d+)</g)].map(match => match[1]),
    [4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `Class ${n}`));
  assert.equal(card.scrolled, 0);

  context.toggleHomeBoard();
  assert.equal(button.textContent, 'Expand');
  assert.equal(board.hidden, true);
  assert.equal(card.scrolled, 1);
});

test('a round with only two teams has nothing to expand', () => {
  assert.equal(makeHome(2).button.style.display, 'none');
});

test('expanding stays on Home and on this device', () => {
  assert.doesNotMatch(code, /switchTab|saveState|state\.|localStorage/);
});
