const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const context = vm.createContext({
  resolveBigCatKey: entry => entry.cat || '',
  renderBigCatLogoSVG: key => `cat:${key}`,
  drawnIcon: name => `icon:${name}`
});
vm.runInContext(slice('    function getEntryGrade(', '    function isBigCatRound('), context);

test('a class beside a medal shows its grade as a label, not a tile', () => {
  // The second icon is how rounds saved before the drawings existed store the grade.
  for (const icon of ['4th', '4\uFE0F\u20E3']) {
    const entry = { icon, teamName: 'Andrada' };
    assert.equal(context.renderPlacedEntryLogo(entry), '');
    assert.match(context.renderEntryGradeLabel(entry), />4th Grade</);
  }
});

test('teams keep their logo and never repeat a grade already in their name', () => {
  const cats = { icon: '4th', teamName: 'Tigers', cat: 'tiger' };
  assert.equal(context.renderPlacedEntryLogo(cats), 'cat:tiger');
  assert.equal(context.renderEntryGradeLabel(cats), '');
  assert.equal(context.renderEntryGradeLabel({ icon: '5th', teamName: '5th Grade Squad' }), '');
});
