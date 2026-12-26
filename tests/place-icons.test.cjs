const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = source.indexOf('    function renderPlaceIcon(');
const context = vm.createContext({ drawnIcon: (name, className, label) => `${name}|${label}` });
vm.runInContext(source.slice(start, source.indexOf('    // Rounds saved before', start)), context);

test('an open round shows paws with no place numbers', () => {
  const icons = [1, 2, 3].map(rank => context.renderPlaceIcon({ completed: false }, rank));
  assert.deepEqual(icons.map(icon => icon.split('|')[0]), ['pack-gold', 'pack-silver', 'pack-bronze']);
  assert.ok(icons.every(icon => !/\d/.test(icon)));
  assert.equal(context.getTopThreeTitle({ completed: false }), 'Leading the Pack');
});

test('a finished round shows the 1st, 2nd and 3rd place medals', () => {
  const icons = [1, 2, 3].map(rank => context.renderPlaceIcon({ completed: true }, rank));
  assert.deepEqual(icons, ['gold|1st Place', 'silver|2nd Place', 'bronze|3rd Place']);
  assert.equal(context.getTopThreeTitle({ completed: true }), 'Top of the Pack');
});

test('every place drawing exists', () => {
  for (const metal of ['gold', 'silver', 'bronze']) {
    assert.ok(source.includes(`<symbol id="icon-${metal}"`));
    assert.ok(source.includes(`<symbol id="icon-pack-${metal}"`));
  }
});
