// Nightly backup helper (run by .github/workflows/nightly-backup.yml).
// Checks a downloaded copy of clubState and writes a spreadsheet version of it.
// Usage: node tools/backup-scoreboard.cjs <clubState.json> <out.csv>
const fs = require('node:fs');
const path = require('node:path');

function classList() {
  // The class names and grades come from the app itself, so the spreadsheet matches what coaches see.
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const start = html.indexOf('const ALL_CLASSES = [');
  const end = html.indexOf('];', start);
  if (start === -1 || end === -1) return {};
  const list = Function(`return ${html.slice(start + 'const ALL_CLASSES = '.length, end + 1)}`)();
  return Object.fromEntries(list.map(c => [c.id, c]));
}

// Firebase keeps lists as objects with number keys when one is ever missing, so read both shapes.
const asList = value => Array.isArray(value) ? value.filter(Boolean) : value && typeof value === 'object' ? Object.values(value) : [];

function buildCsv(club, classes) {
  const rows = [['Round', 'Round date', 'Finished', 'Squad/Team', 'Classroom', 'Grade', 'Points', 'Streak', 'Status']];
  asList(club.rounds).forEach(round => {
    asList(round.entries).forEach(entry => {
      asList(entry.classes).forEach(cls => {
        const info = classes[cls.classId] || { name: cls.classId || '', grade: '' };
        rows.push([round.name || '', round.roundDate || '', round.completed ? 'Yes' : 'No', entry.teamName || '',
          info.name, info.grade, Number(cls.points) || 0, Number(cls.streak) || 0, cls.status || '']);
      });
    });
  });
  return rows.map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n') + '\n';
}

if (require.main === module) {
  const [input, output] = process.argv.slice(2);
  const club = JSON.parse(fs.readFileSync(input, 'utf8'));
  // An empty or broken copy fails the job, so GitHub emails about it instead of quietly saving nothing useful.
  if (!club || typeof club !== 'object' || asList(club.rounds).length === 0) {
    console.error('::error::The scoreboard came back empty or without rounds. Nothing was saved. Check the app and Firebase today.');
    process.exit(1);
  }
  const csv = buildCsv(club, classList());
  fs.writeFileSync(output, csv);
  console.log(`Saved ${asList(club.rounds).length} rounds, ${csv.trim().split('\n').length - 1} class rows.`);
}

module.exports = { buildCsv, classList, asList };
