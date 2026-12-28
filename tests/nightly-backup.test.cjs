const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { execFileSync } = require('node:child_process');
const { buildCsv, classList } = require('../tools/backup-scoreboard.cjs');

const root = path.join(__dirname, '..');
const script = path.join(root, 'tools', 'backup-scoreboard.cjs');
const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'nightly-backup.yml'), 'utf8');

const club = {
  rounds: [
    { name: 'Round 1 • Classic 12 Showdown', roundDate: '2026-10-15', completed: true,
      entries: [{ teamName: 'Odden', classes: [{ classId: 'odden', points: 16, streak: 6, status: 'Yes' }] }] },
    // Firebase can hand back a list as an object with number keys
    { name: 'Round 2 • Big Cat Teams', roundDate: '2026-12-14', completed: false,
      entries: { 0: { teamName: 'Pumas "PM"', classes: { 0: { classId: 'staats-dombele', points: 12, streak: 0, status: 'No' } } } } }
  ]
};

test('the spreadsheet has one row per class per round, with the names coaches see', () => {
  const classes = classList();
  assert.equal(Object.keys(classes).length >= 12, true);
  const lines = buildCsv(club, classes).trim().split('\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0], '"Round","Round date","Finished","Squad/Team","Classroom","Grade","Points","Streak","Status"');
  assert.match(lines[1], /^"Round 1 • Classic 12 Showdown","2026-10-15","Yes","Odden","Odden","4th|5th/);
  assert.match(lines[2], /"No","Pumas ""PM""","Staats & Dombele","4th","12","0","No"$/);
});

test('an empty or broken copy fails the job and saves nothing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-'));
  for (const bad of ['null', '{}', '{"rounds":[]}']) {
    fs.writeFileSync(path.join(dir, 'in.json'), bad);
    assert.throws(() => execFileSync('node', [script, path.join(dir, 'in.json'), path.join(dir, 'out.csv')], { stdio: 'pipe' }));
    assert.equal(fs.existsSync(path.join(dir, 'out.csv')), false);
  }
  fs.writeFileSync(path.join(dir, 'in.json'), JSON.stringify(club));
  execFileSync('node', [script, path.join(dir, 'in.json'), path.join(dir, 'out.csv')], { stdio: 'pipe' });
  assert.equal(fs.existsSync(path.join(dir, 'out.csv')), true);
});

test('the nightly job only reads: no secrets, no repository writes, copies kept 90 days', () => {
  assert.match(workflow, /cron: '0 3 \* \* \*'/);
  assert.match(workflow, /permissions:\s*\n\s*contents: read/);
  assert.match(workflow, /retention-days: 90/);
  assert.doesNotMatch(workflow, /secrets\.|contents: write|git push|firebase-tools/);
  assert.match(workflow, /TZ=America\/Chicago date \+%F/);
});

test('a keep-alive turns the schedule back on each night without a commit, using only the Actions permission', () => {
  const keepalive = workflow.slice(workflow.indexOf('  keepalive:'));
  assert.match(keepalive, /if: github\.event_name == 'schedule'/);
  assert.match(keepalive, /permissions:\s*\n\s*actions: write/);
  assert.match(keepalive, /gh api -X PUT "repos\/\$\{\{ github\.repository \}\}\/actions\/workflows\/nightly-backup\.yml\/enable"/);
  assert.doesNotMatch(keepalive, /uses:|git push|contents: write/);
});
