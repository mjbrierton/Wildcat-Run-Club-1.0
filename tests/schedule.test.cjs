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
  return { run, day: () => text(run(`renderScheduleDay(getSchedule(), '${today}', '${today}')`)), year: edit => run(`renderScheduleYear(getSchedule(), '${today}', ${edit})`), text };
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

test('the arrows skip weekends and stop at the ends of the plan', () => {
  const { run } = setup();
  const move = (view, key, step) => run(`getScheduleMove(getSchedule(), '${view}', '${key}', ${step})`);
  assert.equal(move('day', '2027-01-29', 1), '2027-02-01');
  assert.equal(move('day', '2027-01-24', -1), '2027-01-22');
  assert.equal(move('day', '2026-08-19', -1), '');
  assert.equal(move('week', '2027-01-27', 1), '2027-02-01');
  assert.equal(move('week', '2027-06-02', 1), '');
  assert.equal(move('month', '2026-12-26', 1), '2027-01-01');
  assert.equal(move('month', '2027-01-31', 1), '2027-02-01');
  assert.equal(move('month', '2026-08-31', -1), '');
  assert.equal(move('month', '2027-07-04', -1), '2027-06-01'); // summer can still go back
});

test('another day never borrows the words for today', () => {
  const { run, text } = setup();
  const day = key => text(run(`renderScheduleDay(getSchedule(), '${key}', '2027-01-27')`));
  assert.match(day('2027-02-02'), /^Tuesday, February 2nd Frisbee .* Up Next Mon, Feb 8th Health Talk/);
  assert.match(day('2027-01-26'), /Up Next Today Playoffs/);
  assert.doesNotMatch(day('2026-09-15'), /Tomorrow|Today/);
});

test('Week shows Monday to Friday, with today marked', () => {
  const { run, text } = setup();
  const week = key => run(`renderScheduleWeek(getSchedule(), '${key}', '2027-01-27')`);
  assert.match(text(week('2027-01-27')), /^Jan 25th – 29th Mon 25th \[hockey\] Floor Hockey Games .* Fri 29th \[hockey\] Floor Hockey Air Hockey$/);
  assert.equal(week('2027-01-27').match(/is-today/g).length, 1);
  assert.doesNotMatch(week('2027-02-01'), /is-today/);
  assert.match(text(week('2027-01-18')), /Mon 18th No School/);
  assert.match(text(week('2026-12-28')), /^Dec 28th – Jan 1st/);
});

test('Month stretches units across their days and names the one-day events', () => {
  const { run, text } = setup();
  const month = text(run("renderScheduleMonth(getSchedule(), '2027-01-27', '2027-01-27')"));
  assert.match(month, /^January Mon Tue Wed Thu Fri 1 No School 4 5 6 7 8 No School Cooperative Games \[why-physical\] \[whistle\] 11 12 13 14 15 \[hockey\] Floor Hockey/);
  assert.match(month, /Key Dates \[why-physical\] Thu, Jan 7th Kids Heart Challenge Kick-Off \[whistle\] Fri, Jan 8th Game Day$/);
  assert.doesNotMatch(month, / (2|3|9|10|30|31) /); // weekends are left out
  assert.match(text(run("renderScheduleMonth(getSchedule(), '2026-11-02', '2027-01-27')")), /Key Dates .*Mon, Nov 30th Volleyball Begins/);
});

test('a month with one event says Key Date', () => {
  const { run, text } = setup();
  const headings = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'].map(month => {
    const html = run(`renderScheduleMonth(getSchedule(), '${month}-01', '2027-01-27')`);
    return [(html.match(/Key Dates?(?=<)/) || [''])[0], (html.match(/flex items-center gap-3 py-1/g) || []).length];
  });
  headings.forEach(([heading, count]) => assert.equal(heading, count === 0 ? '' : count === 1 ? 'Key Date' : 'Key Dates'));
  assert.ok(headings.some(([, count]) => count === 1));
  assert.doesNotMatch(scheduleCode, /'Special Day|>Special Day/);
});

test('the unit view groups special days inside their unit', () => {
  const s = setup();
  const unit = key => s.run(`getScheduleUnit(getScheduleUnits(getScheduleDays(getSchedule())), '${key}').unit.name`);
  assert.equal(unit('2026-09-18'), 'Soccer'); // a Fitness Day inside Soccer
  assert.equal(unit('2026-12-30'), 'Cooperative Games'); // a break shows what is next
  assert.equal(unit('2027-07-01'), 'Field Day');
  const html = s.text(s.run("renderScheduleUnit(getSchedule(), '2026-09-18', '2026-09-18')"));
  assert.match(html, /Soccer Mon, Sep 14th to Wed, Sep 30th .* Fitness Day: Cooperative Pacer .* Championship/);
});

test('the week opens on the next school week during a break', () => {
  const { run } = setup();
  const start = (view, today) => run(`getScheduleStart(getSchedule(), '${view}', '${today}')`);
  assert.equal(start('week', '2026-12-30'), '2027-01-05');
  assert.equal(start('week', '2027-01-09'), '2027-01-11'); // Saturday
  assert.equal(start('week', '2027-01-27'), '2027-01-27');
  assert.equal(start('day', '2026-12-30'), '2026-12-30');
});

test('students get Day, Week, Month and Unit, and only the Head Coach gets Year', () => {
  assert.match(source, /viewButton\('unit', 'Unit'\)\}\$\{canEdit \? viewButton\('year', 'Year'\) : ''\}/);
  assert.match(source, /if \(tabName === 'schedule'\) \{ scheduleView = 'week'; scheduleDate = ''; \}/);
});
