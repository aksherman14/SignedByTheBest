// Checks the sticker data before it goes live. Run with: npm run check
import { existsSync, readFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url), 'utf8'));
const stickers = read('stickers'), teams = read('teams'), fwc = read('fwc');
const STATUSES = new Set(['unknown', 'not_sent', 'mailed', 'resent', 'signed', 'unsigned']);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const problems = [];
const codes = new Set(teams.map((t) => t.code));
const seen = new Set();

for (const s of stickers) {
  const bad = (msg) => problems.push(`${s.id}: ${msg}`);
  if (seen.has(s.id)) bad('duplicate ID');
  seen.add(s.id);
  if (!STATUSES.has(s.status)) bad(`unknown status "${s.status}"`);
  if (!codes.has(s.team)) bad(`unknown team "${s.team}"`);
  if (s.status === 'signed' && !s.image) bad('signed, but has no scan');
  for (const img of [s.image, s.back]) {
    if (img && !existsSync(new URL(`../public${img}`, import.meta.url))) bad(`missing picture ${img}`);
  }
  for (const d of ['sent', 'returned']) if (s[d] && !DATE.test(s[d])) bad(`${d} should be YYYY-MM-DD`);
  if (s.sent && s.returned && s.returned < s.sent) bad('returned before it was sent');
}
for (const p of fwc) if (!seen.has(p.id)) problems.push(`${p.id}: in the vote, but not on the checklist`);

// The data files are public: no private contact details may slip in.
for (const f of ['stickers', 'teams', 'fwc', 'episodes']) {
  const text = JSON.stringify(read(f));
  if (/[\w.+-]+@[\w-]+\.\w+/.test(text)) problems.push(`${f}.json: contains an email address`);
  if (/\b\d{3}[ .-]\d{3}[ .-]\d{4}\b/.test(text)) problems.push(`${f}.json: contains a phone number`);
}

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${stickers.length} stickers, ${teams.length} teams, ${fwc.length} vote cards: all good`);
