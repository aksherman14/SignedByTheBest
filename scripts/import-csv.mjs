// Update sticker statuses from a tracking spreadsheet exported as CSV.
// Usage: npm run import:csv -- path/to/tracker.csv
//
// Only rows that match an existing sticker id are updated; the checklist itself
// is never replaced. Header row (any order, only `id` is required):
//   id, status, sent, returned, club, image
// id:     sticker number, e.g. ARG-19, USA-2 (also accepts "ARG 19" or "ARG19")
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

const PATH = 'src/data/stickers.json';
const stickers = JSON.parse(readFileSync(PATH, 'utf8'));
const byId = new Map(stickers.map((s) => [s.id, s]));
const normId = (v) => v.trim().toUpperCase().replace(/^([A-Z]{3})[\s-]?(\d+)$/, '$1-$2');

const [head, ...rows] = parse(readFileSync(file, 'utf8'));
const h = head.map((x) => x.trim().toLowerCase());
const get = (r, k) => (r[h.indexOf(k)] ?? '').trim();
const STATUSES = new Set(['not_sent', 'mailed', 'resent', 'signed', 'unsigned']);

let updated = 0;
const missing = [];
rows.forEach((r, i) => {
  const id = normId(get(r, 'id'));
  const s = byId.get(id);
  if (!s) { missing.push(`row ${i + 2}: ${id}`); return; }
  const status = get(r, 'status').toLowerCase();
  if (status) {
    if (!STATUSES.has(status)) console.warn(`Row ${i + 2}: unknown status "${status}"`);
    else s.status = status;
  }
  for (const k of ['sent', 'returned', 'club', 'image']) if (get(r, k)) s[k] = get(r, k);
  updated++;
});

writeFileSync(PATH, '[\n' + stickers.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n');
console.log(`Updated ${updated} stickers.`);
if (missing.length) console.warn(`No match for ${missing.length} rows:\n  ` + missing.join('\n  '));
