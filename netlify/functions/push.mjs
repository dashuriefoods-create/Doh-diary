import webpush from 'web-push';
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
const OK = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//i;
export default async (req) => {
  const pub = 'BCn2GKVgQUzBwv5FAqJpXDKrvGjZmWcgzdaIgObYcMzrLsY6FSQcgs44wSrpSSwYXf4yC2jrfCM2-ciCx1rZX0M', key = '7hW3_N0yN5UdM_9z3iLauyldgW3pnWpt1u5EAlKDFgA';
  if (!pub || !key) return new Response('Keys missing', { status: 500 });
  if (req.method === 'GET') return Response.json({ key: pub });
  const b = await req.json().catch(() => null);
  if (!b?.sub?.endpoint || !OK.test(b.sub.endpoint)) return new Response('Bad request', { status: 400 });
  const id = createHash('sha256').update(b.sub.endpoint).digest('hex');
  const items = (b.items || []).slice(0, 200).map(i => ({ k: String(i.k).slice(0, 80), at: Number(i.at), title: String(i.title).slice(0, 100), body: String(i.body).slice(0, 200) }));
  await getStore({ name: 'push', consistency: 'strong' }).setJSON(id, { sub: b.sub, items });
  if (b.test) {
    webpush.setVapidDetails('mailto:salwyn@salcoms.co.za', pub, key);
    await webpush.sendNotification(b.sub, JSON.stringify({ title: 'My Diary', body: 'Notifications are working' }));
  }
  return Response.json({ ok: true });
};
