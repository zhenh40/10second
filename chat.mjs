// Fungsi server untuk Netlify. Alamatnya diatur menjadi /api/chat (lihat config di bawah).
import { handleChat, sameOrigin, safeParse } from '../../api/_ai.js';

export default async (req) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Gunakan POST' }), { status: 405, headers });
  const url = new URL(req.url);
  if (!sameOrigin(req.headers.get('origin'), req.headers.get('x-forwarded-host') || url.host)) {
    return new Response(JSON.stringify({ error: 'Asal permintaan tidak diizinkan' }), { status: 403, headers });
  }
  const body = safeParse(await req.text());
  const out = await handleChat(body, process.env);
  return new Response(JSON.stringify(out.json), { status: out.status, headers });
};

export const config = { path: '/api/chat' };
