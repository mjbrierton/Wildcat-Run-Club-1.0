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
  escapeHTML: text => text.replace(/&/g, '&amp;'),
  drawnIcon: name => `icon:${name}`
});
vm.runInContext(slice('    function getEntryGrade(', '    function isBigCatRound('), context);

test('a class beside a medal shows its grade as a label, not a tile', () => {
  // The second icon is how rounds saved before the drawings existed store the grade.
  for (const icon of ['4th', '4\uFE0F\u20E3']) {
    const entry = { icon, teamName: 'Andrada' };
    assert.equal(context.renderPlacedEntryLogo(entry), '');
    assert.match(context.renderEntryGradeLabel(entry), /is-fourth-grade" role="img" aria-label="Fourth Grade">Fourth</);
  }
});

test('teams keep their logo and never repeat a grade already in their name', () => {
  const cats = { icon: '4th', teamName: 'Tigers', cat: 'tiger' };
  assert.equal(context.renderPlacedEntryLogo(cats), 'cat:tiger');
  assert.equal(context.renderEntryGradeLabel(cats), '');
  assert.equal(context.renderEntryGradeLabel({ icon: '5th', teamName: '5th Grade Squad' }), '');
});

test('a class name and its label stay together on one line', () => {
  assert.equal(context.renderNameWithGrade({ icon: '4th', teamName: 'Staats & Dombele' }).replace(/ aria-label="Fourth Grade"/, ''),
    '<span class="fit-name "><span>Staats &amp; Dombele</span><span class="grade-label is-fourth-grade" role="img">Fourth</span></span>');
  assert.equal(context.renderNameWithGrade({ icon: '5th', teamName: '5th Grade Squad' }, '1. '), '1. 5th Grade Squad');
});
