// Pure logic for the "Who should sign it?" fan vote. Shared by the Netlify
// function (server) and the tests, so validation is identical everywhere.
import fwcRaw from '../data/fwc.json';
import stickersRaw from '../data/stickers.json';

export interface FwcPoll {
  id: string; num: number; title: string; status: string; note?: string;
  /** 'album' = any player in the album, 'album:CAN' = that team's players */
  pool: string[];
  /** Extra valid names (legends, coaches, officials) */
  names: string[];
  /** Shown as quick-pick buttons */
  featured: string[];
}

export const polls: FwcPoll[] = fwcRaw as FwcPoll[];
const albumPlayers = (stickersRaw as { team: string; player: string; kind?: string; set?: string }[])
  .filter((s) => (s.kind ?? 'player') === 'player');

/** Lowercase, no accents, single spaces, letters only. "Müller" → "muller" */
export const norm = (v: string) =>
  v.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/ø/g, 'o')
    .toLowerCase().replace(/[^a-z' -]/g, ' ').replace(/[-']/g, ' ').replace(/\s+/g, ' ').trim();

export const isOpen = (p: FwcPoll) => p.pool.length > 0 || p.names.length > 0 || p.status !== 'not_sent';

/** Every valid name for this sticker (display form), deduped. */
export function validNames(p: FwcPoll, approved: string[] = []): string[] {
  const out = new Map<string, string>();
  const add = (n: string) => { const k = norm(n); if (k && !out.has(k)) out.set(k, n); };
  for (const src of p.pool) {
    const team = src.split(':')[1];
    for (const s of albumPlayers) if (!team || s.team === team) add(s.player);
  }
  p.names.forEach(add);
  p.featured.forEach(add);
  approved.forEach(add);
  return [...out.values()];
}

function lev(a: string, b: string) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 3) return 99;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export type MatchResult =
  | { kind: 'match'; name: string }
  | { kind: 'suggest'; names: string[] }
  | { kind: 'unknown' }
  | { kind: 'invalid'; reason: string };

const BLOCK = /(https?:|www\.|\.com|<|>|@|\d{3,})/i;

/** Validate a fan's typed name against the sticker's list of valid people. */
export function matchName(input: string, valid: string[]): MatchResult {
  const raw = (input ?? '').trim();
  if (raw.length < 2 || raw.length > 60) return { kind: 'invalid', reason: 'Please enter a real name (2–60 letters).' };
  if (BLOCK.test(raw)) return { kind: 'invalid', reason: 'Just the person’s name, please.' };
  const q = norm(raw);
  if (!/[a-z]{2}/.test(q)) return { kind: 'invalid', reason: 'Please enter a real name.' };

  const idx = valid.map((name) => ({ name, k: norm(name), parts: norm(name).split(' ') }));
  // 1. exact (accent/case-insensitive)
  const exact = idx.find((v) => v.k === q);
  if (exact) return { kind: 'match', name: exact.name };
  // 2. a single surname / mononym that points at exactly one person ("messi", "kaka")
  const byPart = idx.filter((v) => v.parts.includes(q) && q.length >= 3);
  if (byPart.length === 1) return { kind: 'suggest', names: [byPart[0].name] };
  if (byPart.length > 1) return { kind: 'suggest', names: byPart.slice(0, 4).map((v) => v.name) };
  // 3. typos
  const close = idx
    .map((v) => ({ ...v, d: Math.min(lev(q, v.k), ...v.parts.filter((p) => p.length >= 4).map((p) => lev(q, p))) }))
    .filter((v) => v.d <= (q.length > 8 ? 2 : 1))
    .sort((a, b) => a.d - b.d);
  if (close.length) return { kind: 'suggest', names: close.slice(0, 4).map((v) => v.name) };
  return { kind: 'unknown' };
}
