// "Who should sign it?" fan vote for the FWC special stickers.
//
// GET  /api/vote?sticker=FWC-14            → current results
// POST /api/vote {sticker, name}           → validate + cast vote
//   - name matches a valid person          → vote counted
//   - close to a valid name / a surname    → { status: 'suggest', names } (fan picks one)
//   - unknown but plausible name           → saved for review (not shown publicly)
//   - one vote per person per sticker
//
// Data lives in Netlify Blobs (store "fwc-votes"), no database needed.
import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { polls, validNames, matchName, isOpen, norm } from '../../src/lib/vote-core';

type Tally = Record<string, number>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export default async (req: Request, context: Context) => {
  const store = getStore({ name: 'fwc-votes', consistency: 'strong' });
  const url = new URL(req.url);

  const results = async (id: string) => {
    const tally = ((await store.get(`tally/${id}`, { type: 'json' })) as Tally) ?? {};
    const rows = Object.entries(tally).map(([name, votes]) => ({ name, votes })).sort((a, b) => b.votes - a.votes);
    return { sticker: id, total: rows.reduce((n, r) => n + r.votes, 0), results: rows };
  };

  if (req.method === 'GET') {
    const id = url.searchParams.get('sticker');
    if (id) {
      if (!polls.some((p) => p.id === id)) return json({ error: 'Unknown sticker' }, 404);
      return json(await results(id));
    }
    return json(await Promise.all(polls.filter(isOpen).map((p) => results(p.id))));
  }

  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let body: { sticker?: string; name?: string };
  try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const poll = polls.find((p) => p.id === body.sticker);
  if (!poll) return json({ error: 'Unknown sticker' }, 404);
  if (!isOpen(poll)) return json({ status: 'closed', message: 'This one isn’t open for voting.' });

  const approved = ((await store.get(`approved/${poll.id}`, { type: 'json' })) as string[]) ?? [];
  const m = matchName(body.name ?? '', validNames(poll, approved));

  if (m.kind === 'invalid') return json({ status: 'invalid', message: m.reason }, 422);
  if (m.kind === 'suggest') return json({ status: 'suggest', names: m.names });

  const voter = await sha(`${poll.id}|${context.ip}|${req.headers.get('user-agent') ?? ''}`);
  const voteKey = `voters/${poll.id}/${voter}`;
  if (await store.get(voteKey)) return json({ status: 'already', message: 'You already voted for this one. Thanks!' }, 409);

  if (m.kind === 'unknown') {
    // Plausible but not on our list: keep it for review, don't show it publicly.
    const key = `pending/${poll.id}/${Date.now()}-${voter.slice(0, 8)}`;
    await store.setJSON(key, { sticker: poll.id, name: (body.name ?? '').trim().slice(0, 60), at: new Date().toISOString() });
    await store.set(voteKey, 'pending');
    return json({ status: 'review', message: 'We don’t have that name on our list yet. We’ll check it, and if it’s a fit it joins the vote.' });
  }

  const tally = ((await store.get(`tally/${poll.id}`, { type: 'json' })) as Tally) ?? {};
  // Merge accent/case variants into one bucket
  const existing = Object.keys(tally).find((k) => norm(k) === norm(m.name)) ?? m.name;
  tally[existing] = (tally[existing] ?? 0) + 1;
  await store.setJSON(`tally/${poll.id}`, tally);
  await store.set(voteKey, '1');
  return json({ status: 'ok', name: existing, ...(await results(poll.id)) });
};

export const config: Config = { path: '/api/vote' };
