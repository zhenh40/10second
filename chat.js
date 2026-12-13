// Fungsi server untuk Vercel. Alamatnya otomatis menjadi /api/chat.
import { handleChat, sameOrigin, safeParse } from './_ai.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Gunakan POST' });
    return;
  }
  if (!sameOrigin(req.headers.origin, req.headers['x-forwarded-host'] || req.headers.host)) {
    res.status(403).json({ error: 'Asal permintaan tidak diizinkan' });
    return;
  }
  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});
  const out = await handleChat(body, process.env);
  res.status(out.status).json(out.json);
}
