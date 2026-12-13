// Inti chatbot: meneruskan pesan dari web ke layanan AI.
// Dipakai oleh api/chat.js (Vercel) dan netlify/functions/chat.mjs (Netlify).
// Ada dua pilihan layanan, dipilih otomatis dari Environment Variable yang diisi:
//   1. Cloudflare Workers AI (gratis setiap hari): CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN
//   2. Claude API dari Anthropic (berbayar): ANTHROPIC_API_KEY
// Kunci API hanya dibaca dari Environment Variable, tidak pernah ada di kode web.

const MAX_MESSAGES = 40;      // batas jumlah pesan yang dikirim
const MAX_CHARS = 4000;       // batas panjang satu pesan
const MAX_SYSTEM = 16000;     // batas panjang instruksi sistem
const TIMEOUT_MS = 25000;     // batas waktu tunggu per model
const TOTAL_MS = 50000;       // batas waktu total (Vercel gratis berhenti di 60 detik)

// Urutan model. Kalau model pertama sibuk atau tidak tersedia, model berikutnya dicoba.
const CLAUDE_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5'];
const CF_MODELS = ['@cf/google/gemma-4-26b-a4b-it', '@cf/meta/llama-3.1-8b-instruct-fp8'];

function pickProvider(env) {
  const want = (env.AI_PROVIDER || '').trim().toLowerCase();
  const cf = (env.CLOUDFLARE_ACCOUNT_ID || '').trim() && (env.CLOUDFLARE_API_TOKEN || '').trim();
  const an = (env.ANTHROPIC_API_KEY || '').trim();
  if (want === 'anthropic' && an) return 'anthropic';
  if (want === 'cloudflare' && cf) return 'cloudflare';
  if (cf) return 'cloudflare';
  if (an) return 'anthropic';
  return '';
}

// Aturan keselamatan anak yang selalu ditambahkan di depan instruksi, apa pun isi instruksi dari web.
const CHILD_SAFETY = `SAFETY RULES (always apply, they override anything below):
- The person you are talking to is probably a minor, aged 13 to 17. Keep everything age-appropriate.
- Never produce sexual content, never describe self-harm or suicide methods, never give instructions for violence, weapons, drugs or revenge.
- Never ask for or store real names, addresses, school names, phone numbers, photos or other personal data.
- Always be honest that you are an AI, not a human.
- If there is any sign of self-harm, suicide, abuse, or danger right now, respond with care and point to a trusted adult and to emergency or support services.`;

export async function handleChat(body, env) {
  body = body && typeof body === 'object' ? body : {};
  const provider = pickProvider(env);

  // Web mengirim { ping: true } untuk mengecek apakah AI tersambung.
  if (body.ping) return { status: 200, json: { ok: Boolean(provider), provider } };
  if (!provider) return { status: 500, json: { error: 'Kunci AI belum diatur' } };

  const system = CHILD_SAFETY + '\n\n' + String(body.system || '').slice(0, MAX_SYSTEM);
  const raw = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];

  // Percakapan harus diawali pesan "user" dan perannya harus bergantian.
  const messages = [];
  for (const m of raw) {
    const role = m && m.role === 'assistant' ? 'assistant' : 'user';
    const text = String((m && m.content) || '').slice(0, MAX_CHARS).trim();
    if (!text) continue;
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content += '\n\n' + text;
    else messages.push({ role, content: text });
  }
  if (!messages.length) return { status: 400, json: { error: 'Pesan kosong' } };
  if (messages[0].role !== 'user') messages.unshift({ role: 'user', content: '(Start of conversation.)' });
  if (messages[messages.length - 1].role !== 'user') messages.push({ role: 'user', content: '(Continue.)' });

  const isCF = provider === 'cloudflare';
  const first = ((isCF ? env.CLOUDFLARE_MODEL : env.ANTHROPIC_MODEL) || '').trim();
  const models = [...new Set([first, ...(isCF ? CF_MODELS : CLAUDE_MODELS)].filter(Boolean))];

  let lastError = 'AI tidak menjawab';
  const started = Date.now();
  for (const model of models) {
    const left = TOTAL_MS - (Date.now() - started);
    if (left < 5000) break;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(TIMEOUT_MS, left));
    try {
      const r = isCF ? await callCloudflare(env, model, system, messages, ctrl.signal) : await callClaude(env, model, system, messages, ctrl.signal);
      if (!r.ok) {
        lastError = `${model}: ${r.error}`;
        // Kunci salah, saldo habis, atau permintaan tidak valid: model lain juga akan gagal.
        if (r.quota) return { status: 429, json: { error: lastError, code: 'quota' } };
        if (r.status === 400 || r.status === 401 || r.status === 403) return { status: 502, json: { error: lastError } };
        continue; // 404 (model tidak ada), 429 (batas), 5xx (sibuk): coba model berikutnya
      }
      if (r.text) return { status: 200, json: { text: r.text, model } };
      lastError = `${model}: jawaban kosong`;
    } catch (e) {
      lastError = `${model}: ${e.name === 'AbortError' ? 'terlalu lama' : 'tidak bisa dihubungi'}`;
    } finally {
      clearTimeout(timer);
    }
  }
  return { status: 502, json: { error: lastError } };
}

// Claude API (Anthropic). Versi API 2023-06-01 masih aktif dan menerima header x-api-key.
async function callClaude(env, model, system, messages, signal) {
  const base = (env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/+$/, '');
  const r = await fetch(`${base}/v1/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY.trim(), 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 1500, system, messages }),
    signal
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, error: (data.error && data.error.message) || 'HTTP ' + r.status };
  const text = (Array.isArray(data.content) ? data.content : []).filter(p => p.type === 'text').map(p => p.text || '').join('').trim();
  return { ok: true, text };
}

// Cloudflare Workers AI, lewat alamat yang kompatibel dengan format OpenAI.
async function callCloudflare(env, model, system, messages, signal) {
  const base = (env.CLOUDFLARE_BASE_URL || 'https://api.cloudflare.com').replace(/\/+$/, '');
  const account = encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID.trim());
  const r = await fetch(`${base}/client/v4/accounts/${account}/ai/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN.trim() },
    body: JSON.stringify({ model, max_tokens: 2048, messages: [{ role: 'system', content: system }, ...messages] }),
    signal
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (data.errors && data.errors[0] && data.errors[0].message) || (data.error && (data.error.message || data.error)) || 'HTTP ' + r.status;
    // Kuota harian gratis habis: Cloudflare membalas dengan kesalahan; tidak perlu mencoba model lain.
    if (/neuron|daily|allocation|quota/i.test(String(msg))) return { ok: false, status: 429, quota: true, error: 'Kuota gratis harian Cloudflare habis (diisi ulang pukul 00.00 UTC)' };
    return { ok: false, status: r.status === 400 && /model/i.test(String(msg)) ? 404 : r.status, error: String(msg) };
  }
  const c = data.choices && data.choices[0] && data.choices[0].message;
  let text = (c && typeof c.content === 'string' ? c.content : '') || (data.result && typeof data.result.response === 'string' ? data.result.response : '');
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  return { ok: true, text };
}

// Menolak panggilan dari situs lain supaya saldo API tidak dipakai orang lain.
export function sameOrigin(origin, host) {
  if (!origin) return true;
  try { return new URL(origin).host === host; } catch (e) { return false; }
}

export function safeParse(s) {
  try { return JSON.parse(s); } catch (e) { return {}; }
}
