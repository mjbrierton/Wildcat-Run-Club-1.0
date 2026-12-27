const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));

function setup(activeTab, saved = '') {
  const elements = {};
  const element = () => {
    const classes = new Set();
    const attributes = {};
    return {
      classes,
      classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
      setAttribute: (name, value) => { attributes[name] = value; },
      getAttribute: name => attributes[name]
    };
  };
  const context = vm.createContext({
    device: saved,
    state: { activeTab },
    document: { getElementById: id => (elements[id] ||= element()) }
  });
  vm.runInContext(`
    const readDeviceSetting = () => device;
    const writeDeviceSetting = (key, value) => { device = value; };
    ${slice('    const RUN_CLUB_FOLDER_KEY', '    function toggleClassroomProfileMenu(')}
  `, context);
  vm.runInContext('showRunClubFolder()', context);
  return { context, tap: () => vm.runInContext('toggleRunClubFolder()', context), isOpen: () => !elements['run-club-folder'].classes.has('hidden'), isLit: () => elements['run-club-folder-btn'].classes.has('border-emerald-400/50') };
}

test('the folder starts open, and the device remembers when it is closed', () => {
  const menu = setup('quicklook');
  assert.equal(menu.isOpen(), true);
  menu.tap();
  assert.equal(menu.isOpen(), false);
  assert.equal(menu.context.device, 'closed');
  assert.equal(setup('quicklook', 'closed').isOpen(), false);
  menu.tap();
  assert.equal(menu.isOpen(), true);
});

test('a closed folder lights up only for a page inside it', () => {
  assert.equal(setup('badges', 'closed').isLit(), true);
  assert.equal(setup('badges').isLit(), false);
  assert.equal(setup('schedule', 'closed').isLit(), false);
});

test('the folder holds the Run Club pages in order, and each button is in the menu once', () => {
  const folder = slice('<div id="run-club-folder"', '        <button id="tab-btn-walkthrough"');
  assert.deepEqual([...folder.matchAll(/id="tab-btn-(\w+)"/g)].map(match => match[1]), ['badges', 'trends', 'rounds', 'formats', 'whywerun']);
  ['quicklook', 'badges', 'trends', 'rounds', 'formats', 'whywerun', 'walkthrough'].forEach(tab => {
    assert.equal(source.split(`id="tab-btn-${tab}"`).length, 2);
  });
});

test('Classroom Profiles sits right under Home, and its list has no small scrolling window', () => {
  const order = ['id="tab-btn-quicklook"', 'id="menu-classes-section"', 'id="run-club-folder-btn"'].map(id => source.indexOf(id));
  assert.ok(order[0] > 0 && order[0] < order[1] && order[1] < order[2]);
  assert.equal(source.split('id="classprofile-dropdown-list"').length, 2);
  assert.doesNotMatch(source.match(/<div id="classprofile-dropdown-list"[^>]*>/)[0], /max-h|overflow/);
});
