import teamsRaw from '../data/teams.json';
import stickersRaw from '../data/stickers.json';
import episodesRaw from '../data/episodes.json';
import { SITE, LOST_AFTER_DAYS } from '../config';

export type Status = 'unknown' | 'not_sent' | 'mailed' | 'resent' | 'signed' | 'unsigned' | 'lost';

export interface Sponsor { name: string; country?: string }
export interface Sticker {
  id: string;
  team: string;
  /** Number on the sticker (ARG 19 → 19) */
  num?: number;
  /** 'base' album or 'update' set */
  set?: 'base' | 'update';
  /** 'team' = team photo (#13), mailed to the head coach */
  kind?: 'player' | 'team';
  /** For team photos: who it was mailed to */
  coach?: string;
  player: string;
  club?: string;
  status: Status;
  sent?: string;
  returned?: string;
  image?: string;
  back?: string;
  featured?: boolean;
  /** Everyone who bought a stamp for this sticker (unlimited). */
  supporters?: Sponsor[];
  /** Legacy single sponsor; merged into supporters. */
  sponsor?: Sponsor;
  /** Player's official social handles, without @, for tagging in shares. */
  ig?: string;
  x?: string;
}
export interface Team { code: string; name: string; flag: string }
export interface Episode {
  number: number; title: string; date: string;
  youtubeId?: string; instagram?: string; summary?: string;
}

const DAY = 86_400_000;
export const daysBetween = (a: string, b: Date | string = new Date()) =>
  Math.max(0, Math.floor((new Date(b).getTime() - new Date(a).getTime()) / DAY));

// A letter still waiting past LOST_AFTER_DAYS is shown as "lost".
function effectiveStatus(s: Sticker): Status {
  if ((s.status === 'mailed' || s.status === 'resent') && s.sent && daysBetween(s.sent) >= LOST_AFTER_DAYS) {
    return 'lost';
  }
  return s.status;
}

export const teams: Team[] = teamsRaw as Team[];
export const stickers: Sticker[] = (stickersRaw as Sticker[]).map((s) => ({
  ...s,
  status: effectiveStatus(s),
  supporters: [...(s.supporters ?? []), ...(s.sponsor ? [s.sponsor] : [])],
}));
export const stickerLabel = (s: Sticker) => (s.set === 'update' ? `${s.team} U${s.num}` : `${s.team} ${s.num ?? ''}`).trim();
export const stickerById = (id: string) => stickers.find((s) => s.id.toLowerCase() === id.toLowerCase());
export const slug = (s: Sticker) => s.id.toLowerCase();
export const episodes: Episode[] = (episodesRaw as Episode[]).sort((a, b) => b.number - a.number);

export const teamByCode = (code: string) => teams.find((t) => t.code === code);
export const stickersFor = (code: string) => stickers.filter((s) => s.team === code);

export const STATUS_LABEL: Record<Status, string> = {
  unknown: 'Not logged yet',
  not_sent: 'Not sent yet',
  mailed: 'In the mail',
  resent: 'Resent',
  signed: 'Signed',
  unsigned: 'Back unsigned',
  lost: 'Lost in the mail',
};

export const isWaiting = (s: Sticker) => s.status === 'mailed' || s.status === 'resent';

export const supporterLabel = (p: Sponsor) => `${p.name}${p.country ? ` ${flagOf(p.country)}` : ''}`;

/** Country code (US, GB…) → flag emoji; anything else is shown as-is. */
export function flagOf(c: string) {
  return /^[A-Za-z]{2}$/.test(c)
    ? String.fromCodePoint(...[...c.toUpperCase()].map((ch) => 0x1f1a5 + ch.charCodeAt(0)))
    : c;
}

/** Players ranked by number of stamps. */
export const mostSupported = (n = 10) =>
  stickers.filter((s) => s.supporters!.length).sort((a, b) => b.supporters!.length - a.supporters!.length).slice(0, n);

/** Fans ranked by stamps given (anonymous excluded). */
export function topGivers(n = 10) {
  const m = new Map<string, { name: string; country?: string; count: number }>();
  for (const s of stickers) for (const p of s.supporters!) {
    if (/^anon/i.test(p.name)) continue;
    const k = `${p.name}|${p.country ?? ''}`.toLowerCase();
    m.set(k, { ...p, count: (m.get(k)?.count ?? 0) + 1 });
  }
  return [...m.values()].sort((a, b) => b.count - a.count).slice(0, n);
}

export function stats() {
  const signed = stickers.filter((s) => s.status === 'signed');
  const returned = stickers.filter((s) => s.returned);
  const waiting = stickers.filter(isWaiting);
  const lettersSent = Math.max(SITE.lettersSent, stickers.filter((s) => s.sent).length);
  const turnarounds = signed.filter((s) => s.sent && s.returned).map((s) => daysBetween(s.sent!, s.returned!));
  const avg = turnarounds.length ? Math.round(turnarounds.reduce((a, b) => a + b, 0) / turnarounds.length) : 0;
  return {
    total: SITE.totalStickers,
    signed: signed.length,
    returned: returned.length,
    // Until every letter is in the data, assume anything not back yet is still in flight.
    waiting: Math.max(waiting.length, lettersSent - returned.length - signed.filter((s) => !s.returned).length),
    lettersSent,
    sponsors: stickers.reduce((n, s) => n + s.supporters!.length, 0),
    avgDays: avg,
    pct: Math.round((signed.length / SITE.totalStickers) * 1000) / 10,
  };
}

export const latestSigned = (n = 8) =>
  stickers
    .filter((s) => s.status === 'signed')
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || (b.returned ?? '').localeCompare(a.returned ?? ''))
    .slice(0, n);

export const featured = () => stickers.find((s) => s.featured && s.image) ?? stickers.find((s) => s.status === 'signed' && s.image);

export const fmtDate = (d?: string) =>
  d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
