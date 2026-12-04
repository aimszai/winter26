import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

const KEY = 'party_rsvp_2026_12_07';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const data = await redis.hgetall(KEY);
      const entries = data
        ? Object.values(data).sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
          )
        : [];
      return res.status(200).json(entries);
    }

    if (req.method === 'POST') {
      const body =
        typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

      if (!body.name || !String(body.name).trim()) {
        return res.status(400).json({ error: 'Name fehlt' });
      }

      const id =
        body.id || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const entry = {
        id: String(id),
        name: String(body.name).trim(),
        status: body.status || 'yes',
        earliest: typeof body.earliest === 'number' ? body.earliest : 0,
        latest: typeof body.latest === 'number' ? body.latest : 120,
        bringing: body.bringing ? String(body.bringing).trim() : '',
        category: body.category || 'other',
        note: body.note ? String(body.note).trim() : '',
        createdAt: body.createdAt || new Date().toISOString(),
      };

      await redis.hset(KEY, { [entry.id]: entry });
      return res.status(201).json(entry);
    }

    if (req.method === 'DELETE') {
      const id = req.query.id || req.body?.id;
      if (!id) {
        return res.status(400).json({ error: 'ID fehlt' });
      }
      await redis.hdel(KEY, String(id));
      return res.status(200).json({ ok: true, id: String(id) });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('RSVP API Error:', err);
    return res.status(500).json({ error: err.message || 'Serverfehler' });
  }
}
