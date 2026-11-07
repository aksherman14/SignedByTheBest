// Review queue for names fans typed that weren't on our list.
// Protected by the ADMIN_TOKEN environment variable (set it in Netlify →
// Site configuration → Environment variables).
//
// GET  /api/vote-admin                         → pending names + results
// POST /api/vote-admin {action:'approve', key} → adds name to the vote (+1)
// POST /api/vote-admin {action:'reject',  key} → removes it
import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default async (req: Request) => {
  const token = process.env.ADMIN_TOKEN;
  if (!token || req.headers.get('authorization') !== `Bearer ${token}`) return json({ error: 'Unauthorized' }, 401);
  const store = getStore({ name: 'fwc-votes', consistency: 'strong' });

  if (req.method === 'GET') {
    const { blobs } = await store.list({ prefix: 'pending/' });
    const pending = await Promise.all(blobs.map(async (b) => ({ key: b.key, ...((await store.get(b.key, { type: 'json' })) as object) })));
    return json({ pending });
  }

  const { action, key } = (await req.json().catch(() => ({}))) as { action?: string; key?: string };
  if (!key?.startsWith('pending/')) return json({ error: 'Bad key' }, 400);
  const item = (await store.get(key, { type: 'json' })) as { sticker: string; name: string } | null;
  if (!item) return json({ error: 'Not found' }, 404);

  if (action === 'approve') {
    const approved = ((await store.get(`approved/${item.sticker}`, { type: 'json' })) as string[]) ?? [];
    if (!approved.includes(item.name)) approved.push(item.name);
    await store.setJSON(`approved/${item.sticker}`, approved);
    const tally = ((await store.get(`tally/${item.sticker}`, { type: 'json' })) as Record<string, number>) ?? {};
    tally[item.name] = (tally[item.name] ?? 0) + 1;
    await store.setJSON(`tally/${item.sticker}`, tally);
  }
  await store.delete(key);
  return json({ ok: true });
};

export const config: Config = { path: '/api/vote-admin' };
