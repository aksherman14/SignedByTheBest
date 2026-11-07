import teamsRaw from '../data/teams.json';
import stickersRaw from '../data/stickers.json';
import episodesRaw from '../data/episodes.json';
import { SITE, LOST_AFTER_DAYS, PAY } from '../config';

export type Status = 'not_sent' | 'mailed' | 'resent' | 'signed' | 'unsigned' | 'lost';

export interface Sponsor { name: string; country?: string }
export interface Sticker {
  id: string;
  team: string;
  player: string;
  club?: string;
  status: Status;
  sent?: string;
  returned?: string;
  image?: string;
  back?: string;
  featured?: boolean;
  sponsor?: Sponsor;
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
export const stickers: Sticker[] = (stickersRaw as Sticker[]).map((s) => ({ ...s, status: effectiveStatus(s) }));
export const episodes: Episode[] = (episodesRaw as Episode[]).sort((a, b) => b.number - a.number);

export const teamByCode = (code: string) => teams.find((t) => t.code === code);
export const stickersFor = (code: string) => stickers.filter((s) => s.team === code);

export const STATUS_LABEL: Record<Status, string> = {
  not_sent: 'Not sent yet',
  mailed: 'In the mail',
  resent: 'Resent',
  signed: 'Signed',
  unsigned: 'Back unsigned',
  lost: 'Lost in the mail',
};

export const isWaiting = (s: Sticker) => s.status === 'mailed' || s.status === 'resent';

/** Which support button a sticker gets, if any. */
export function supportAction(s: Sticker): { label: string; href: string } | null {
  if (s.sponsor || s.status === 'signed') return null;
  const ref = encodeURIComponent(s.id);
  if (isWaiting(s)) {
    return { label: `Sponsor this letter · $${PAY.pricePerLetter}`, href: PAY.sponsorLetter ? `${PAY.sponsorLetter}?client_reference_id=${ref}` : '/support#coming-soon' };
  }
  return { label: `Adopt & send · $${PAY.pricePerLetter}`, href: PAY.adoptSticker ? `${PAY.adoptSticker}?client_reference_id=${ref}` : '/support#coming-soon' };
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
    sponsors: stickers.filter((s) => s.sponsor).length,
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
