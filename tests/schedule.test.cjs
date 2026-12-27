const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const scheduleCode = slice('    const WEST_SIDE_PLAN', '    // SIDE BAR AND MY CLASS');

function setup({ today = '2027-01-27', headCoach = true, coach = true } = {}) {
  const context = vm.createContext({
    getGurneeDateKey: () => today,
    drawnIcon: name => `<icon ${name}>`,
    escapeHTML: value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    canSeeHiddenPages: () => headCoach,
    isFirebaseSignedIn: () => coach,
    state: { projectorMode: false, activeTab: 'schedule' }
  });
  vm.runInContext(scheduleCode, context);
  const run = code => vm.runInContext(code, context);
  const text = html => html.replace(/<icon ([\w-]+)>/g, '[$1]').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return { run, day: () => text(run(`renderScheduleToday(getSchedule(), '${today}')`)), year: edit => run(`renderScheduleYear(getSchedule(), '${today}', ${edit})`), text };
}

test('the plan matches the calendars, day by day', () => {
  const { run } = setup();
  const days = new Map(Array.from(run('getScheduleDays(getSchedule())'), day => [day.key, `${day.unit.name}: ${day.activity}`]));
  assert.equal(days.size, 176);
  assert.equal(days.get('2026-09-17'), 'Soccer: Games');
  assert.equal(days.get('2026-09-18'), 'Fitness Day: Cooperative Pacer'); // a special day inside Soccer
  assert.equal(days.get('2026-09-30'), 'Soccer: Championship');
  assert.equal(days.get('2026-12-10'), 'Holiday Shop: ');
  assert.equal(days.get('2027-01-27'), 'Floor Hockey: Playoffs');
  assert.equal(days.get('2027-04-29'), 'Fitness Testing: Flex Arm Hang');
  assert.equal(days.has('2027-01-18'), false); // no school
  assert.equal(days.has('2027-01-23'), false); // Saturday
});

test('a school day shows the unit, the activity, the count and what is next', () => {
  const day = setup().day();
  assert.match(day, /Wednesday, January 27th Floor Hockey Playoffs \[hockey\] Day 12 of 14 2 Days Remaining/);
  assert.match(day, /Up Next Tomorrow Championship Floor Hockey Friday Air Hockey Floor Hockey Monday Frisbee New Unit/);
  assert.match(setup({ today: '2027-01-29' }).day(), /Day 14 of 14 Last Day!/);
  assert.match(setup({ today: '2027-01-28' }).day(), /1 Day Remaining/);
});

test('one-day units skip the bar, and the next unit is always in Up Next', () => {
  const day = setup({ today: '2027-01-08' }).day();
  assert.match(day, /Game Day \[whistle\] Up Next/);
  assert.match(setup({ today: '2027-01-11' }).day(), /Tomorrow Passing .* Wednesday Shooting .* Mon, Feb 1st Frisbee New Unit/);
});

test('days off show the date and count the days until a new unit begins', () => {
  const holiday = setup({ today: '2026-12-26' }).day();
  assert.match(holiday, /^Saturday, December 26th No School See you Tuesday, January 5th! When You're Back Tue, Jan 5th Cooperative Games 2 x 2 Fitness 10 Days Until New Unit Begins$/);
  assert.match(setup({ today: '2027-01-04' }).day(), /1 Day Until New Unit Begins/);
  // Floor Hockey is already under way, so the new unit is Frisbee.
  assert.match(setup({ today: '2027-01-18' }).day(), /Tomorrow Floor Hockey Games Mon, Feb 1st Frisbee New Unit 14 Days Until New Unit Begins/);
  assert.match(setup({ today: '2027-06-10' }).day(), /That's a Wrap! See you next school year!/);
  assert.doesNotMatch(holiday, /Remaining|\[calendar\]/);
});

test('the wait for a new unit never overfills the bar, on any day off', () => {
  const { run } = setup();
  const waits = run(`(() => {
    const days = getScheduleDays(getSchedule()), list = [];
    for (let key = '2026-08-01'; key < '2027-06-30'; key = addDays(key, 1)) {
      const wait = !days.some(day => day.key === key) && getNewUnitCountdown(days, key);
      if (wait) list.push(wait);
    }
    return list;
  })()`);
  assert.ok(waits.length > 100);
  waits.forEach(wait => assert.ok(wait.left > 0 && wait.done >= 0 && wait.done + wait.left === wait.total));
});

test('Whole Year starts with this month and puts past months last, in order', () => {
  const months = today => Array.from(setup({ today }).year(false).matchAll(/<h3[^>]*>([^<]+)</g), match => match[1]).join(' ');
  assert.equal(months('2026-12-26'), 'December January February March April May June Past Months August September October November');
  assert.equal(months('2026-08-01'), 'August September October November December January February March April May June');
  assert.match(months('2027-06-20'), /^June Past Months August .* May$/);
  assert.match(months('2027-07-04'), /^Past Months August .* June$/);
});

test('Whole Year marks what is happening now, also on weekends and breaks', () => {
  const marked = today => { const s = setup({ today }); return Array.from(s.year(false).matchAll(/<div class="schedule-row is-today[^>]*>[\s\S]*?<\/div>/g), match => s.text(match[0])).join(' | '); };
  assert.match(marked('2026-12-26'), /^[^|]*No School$/);
  assert.match(marked('2027-01-23'), /^11th–29th Floor Hockey 14 Days$/);
  assert.match(marked('2027-01-27'), /^11th–29th Floor Hockey Day 12 of 14$/);
});

test('only the Head Coach gets edit buttons', () => {
  const s = setup();
  assert.doesNotMatch(s.year(false), /editScheduleItem/);
  assert.match(s.year(true), /editScheduleItem\('unit', 'unit-\d+'\)/);
  assert.match(s.text(s.year(false)), /11th–29th Floor Hockey Day 12 of 14/);
  const locked = setup({ headCoach: false });
  locked.run("editScheduleItem('unit', 'unit-1')");
  assert.equal(locked.run('scheduleDraft'), null);
});

test('a unit cannot partly cover another, but a special day may sit inside one', () => {
  const { run } = setup();
  const problem = (starts, ends, name = 'New') => run(`scheduleDraft = { kind: 'unit', id: '', name: '${name}', starts: '${starts}', ends: '${ends}', days: {} }; getScheduleProblem()`);
  assert.match(problem('2027-01-25', '2027-02-02'), /Floor Hockey already has Jan 11th to Jan 29th/);
  assert.equal(problem('2027-01-20', '2027-01-20'), '');
  assert.match(problem('2027-01-20', '2027-01-20', ' '), /name/);
  assert.match(problem('2027-06-09', '2027-06-08'), /after the first day/);
  assert.match(problem('2027-06-12', '2027-06-13'), /no school days/);
});

test('saved entries that cannot be drawn are left out', () => {
  const { run } = setup();
  const plan = run(`normalizeSchedule({ units: { a: { name: 'Golf', starts: '2027-06-03', ends: '2027-06-04' }, b: { name: 'Bad', starts: 'x', ends: '' }, c: null, "d'": { name: 'Odd', starts: '2027-06-03', ends: '2027-06-04' } } })`);
  assert.deepEqual(Array.from(plan.units, unit => unit.name), ['Golf']);
  assert.equal(plan.daysOff.length, 0);
});

test('the schedule is saved apart from the scores', () => {
  assert.doesNotMatch(scheduleCode, /clubState|saveState|firebaseStateRef\.|state\.rounds|\.points\b/);
  assert.match(scheduleCode, /ref\('schedule'\)\.transaction/);
});

test('dates end in st, nd, rd or th', () => {
  const { run } = setup();
  const ends = Array.from(run('[1, 2, 3, 4, 10, 11, 12, 13, 20, 21, 22, 23, 24, 30, 31].map(withEnding)'));
  assert.deepEqual(ends, ['1st', '2nd', '3rd', '4th', '10th', '11th', '12th', '13th', '20th', '21st', '22nd', '23rd', '24th', '30th', '31st']);
  assert.equal(run("formatDateKey('2027-01-27', { weekday: 'long', month: 'long', day: 'numeric' })"), 'Wednesday, January 27th');
});
