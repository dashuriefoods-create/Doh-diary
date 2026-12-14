import webpush from 'web-push';
import { getStore } from '@netlify/blobs';
export default async () => {
  const pub = 'BCn2GKVgQUzBwv5FAqJpXDKrvGjZmWcgzdaIgObYcMzrLsY6FSQcgs44wSrpSSwYXf4yC2jrfCM2-ciCx1rZX0M', key = '7hW3_N0yN5UdM_9z3iLauyldgW3pnWpt1u5EAlKDFgA';
  if (!pub || !key) return;
  webpush.setVapidDetails('mailto:salwyn@salcoms.co.za', pub, key);
  const store = getStore({ name: 'push', consistency: 'strong' });
  const { blobs } = await store.list();
  const now = Date.now();
  for (const { key: id } of blobs) {
    const d = await store.get(id, { type: 'json' });
    const due = d?.items.filter(i => i.at <= now) || [];
    if (!due.length) continue;
    try {
      for (const i of due) if (now - i.at < 36e5) await webpush.sendNotification(d.sub, JSON.stringify(i), { TTL: 3600 });
      await store.setJSON(id, { sub: d.sub, items: d.items.filter(i => i.at > now) });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await store.delete(id);
      else console.error(e.statusCode, e.message);
    }
  }
};
export const config = { schedule: '* * * * *' };
