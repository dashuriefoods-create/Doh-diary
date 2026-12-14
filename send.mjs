import webpush from 'web-push';
import { getStore } from '@netlify/blobs';
const DEAD = [400, 401, 403, 404, 410]; /* subscription no longer usable */
export default async () => {
  const pub = 'BCn2GKVgQUzBwv5FAqJpXDKrvGjZmWcgzdaIgObYcMzrLsY6FSQcgs44wSrpSSwYXf4yC2jrfCM2-ciCx1rZX0M', key = '7hW3_N0yN5UdM_9z3iLauyldgW3pnWpt1u5EAlKDFgA';
  webpush.setVapidDetails('mailto:salwyn@salcoms.co.za', pub, key);
  const store = getStore({ name: 'push', consistency: 'strong' });
  const { blobs } = await store.list();
  const now = Date.now();
  for (const { key: id } of blobs) {
    try {
      const d = await store.get(id, { type: 'json' });
      const items = d?.items || [];
      const due = items.filter(i => i.at <= now);
      if (!due.length) continue;
      let dead = false;
      const sentOrExpired = new Set();
      for (const i of due) {
        if (now - i.at >= 36e5) { sentOrExpired.add(i); continue; } /* too late, drop */
        try {
          await webpush.sendNotification(d.sub, JSON.stringify(i), { TTL: 3600, urgency: 'high' });
          sentOrExpired.add(i);
        } catch (e) {
          console.error('push failed', id.slice(0, 8), e.statusCode, e.body || e.message);
          if (DEAD.includes(e.statusCode)) { dead = true; break; }
          /* temporary error: keep item, retry next minute until it expires */
        }
      }
      if (dead) { await store.delete(id); continue; }
      await store.setJSON(id, { sub: d.sub, items: items.filter(i => !sentOrExpired.has(i)) });
    } catch (e) { console.error('send loop', e.message); }
  }
};
export const config = { schedule: '* * * * *' };
