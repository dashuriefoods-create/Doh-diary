import webpush from 'web-push';
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
const OK = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//i;
const err = (m, status) => Response.json({ ok: false, error: m }, { status });
export default async (req) => {
  const pub = 'BCn2GKVgQUzBwv5FAqJpXDKrvGjZmWcgzdaIgObYcMzrLsY6FSQcgs44wSrpSSwYXf4yC2jrfCM2-ciCx1rZX0M', key = '7hW3_N0yN5UdM_9z3iLauyldgW3pnWpt1u5EAlKDFgA';
  if (req.method === 'GET') return Response.json({ key: pub }, { headers: { 'Cache-Control': 'no-store' } });
  const b = await req.json().catch(() => null);
  if (!b?.sub?.endpoint || !OK.test(b.sub.endpoint)) return err('Bad subscription', 400);
  const id = createHash('sha256').update(b.sub.endpoint).digest('hex');
  const items = (b.items || []).slice(0, 200).map(i => ({ k: String(i.k).slice(0, 80), at: Number(i.at), title: String(i.title).slice(0, 100), body: String(i.body).slice(0, 200) }));
  try { await getStore({ name: 'push', consistency: 'strong' }).setJSON(id, { sub: b.sub, items }); }
  catch (e) { return err('Storage error: ' + e.message, 500); }
  if (b.test) {
    try {
      webpush.setVapidDetails('mailto:salwyn@salcoms.co.za', pub, key);
      await webpush.sendNotification(b.sub, JSON.stringify({ title: 'My Diary', body: 'Notifications are working' }), { TTL: 600, urgency: 'high' });
    } catch (e) { return err('Push service refused it (' + (e.statusCode || '?') + ')', 502); }
  }
  return Response.json({ ok: true });
};
