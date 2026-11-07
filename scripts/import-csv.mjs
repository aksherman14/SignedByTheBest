// Convert a tracking spreadsheet (exported as CSV) into the site's data files.
// Usage: npm run import:csv -- path/to/tracker.csv
//
// Columns (header row, any order):
//   id, team, team_name, flag, player, club, status, sent, returned, image, sponsor_name, sponsor_country
// status: not_sent | mailed | resent | signed | unsigned
// dates:  YYYY-MM-DD
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('Usage: npm run import:csv -- tracker.csv'); process.exit(1); }

function parse(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const [head, ...rows] = parse(readFileSync(file, 'utf8'));
const h = head.map((x) => x.trim().toLowerCase());
const get = (r, k) => (r[h.indexOf(k)] ?? '').trim();
const STATUSES = new Set(['not_sent', 'mailed', 'resent', 'signed', 'unsigned']);

const teams = new Map();
const stickers = rows.map((r, i) => {
  const team = get(r, 'team').toUpperCase();
  if (!teams.has(team)) teams.set(team, { code: team, name: get(r, 'team_name') || team, flag: get(r, 'flag') || '🏳️' });
  const status = get(r, 'status').toLowerCase() || 'not_sent';
  if (!STATUSES.has(status)) console.warn(`Row ${i + 2}: unknown status "${status}"`);
  const s = { id: get(r, 'id') || `${team}-${i + 1}`, team, player: get(r, 'player'), club: get(r, 'club'), status };
  for (const k of ['sent', 'returned', 'image']) if (get(r, k)) s[k] = get(r, k);
  if (get(r, 'sponsor_name')) s.sponsor = { name: get(r, 'sponsor_name'), country: get(r, 'sponsor_country') };
  return s;
});

writeFileSync('src/data/stickers.json', JSON.stringify(stickers, null, 2) + '\n');
writeFileSync('src/data/teams.json', JSON.stringify([...teams.values()], null, 2) + '\n');
console.log(`Imported ${stickers.length} stickers across ${teams.size} teams.`);
