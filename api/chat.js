// POST /api/chat — the portfolio assistant (retrieval-augmented).
//
// 1. Retrieve: rank Hamza's knowledge base against the conversation (_rag.js).
// 2. Generate: send the top facts plus the brief (_profile.js) to Claude via
//    the Vercel AI Gateway, authorised by the deployment's OIDC token (or an
//    AI_GATEWAY_API_KEY if one is added).
// If the model is unavailable, the retrieval layer answers on its own, so a
// visitor always gets a proper reply.

const SYSTEM = require('./_profile.js');
const { rank, reply: offline } = require('./_rag.js');

const MODEL = process.env.CHAT_MODEL || 'anthropic/claude-haiku-4.5';
const MAX_TURNS = 30;
const MAX_CHARS = 2000;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST only' }); }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const visitor = body.visitor && typeof body.visitor === 'object'
    ? { name: String(body.visitor.name || '').slice(0, 80) } : {};
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Send the conversation ending with a user message.' });
  }

  const fallback = () => res.status(200).json({ reply: offline(messages, visitor), mode: 'kb' });
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!token) return fallback();

  // retrieval: the last question, widened with the one before for follow-ups
  const users = messages.filter((m) => m.role === 'user').map((m) => m.content);
  const hits = rank(users.slice(-2).join(' '), 6);
  const context = hits.map((h, i) => `[${i + 1}] ${h.d.a}`).join('\n');
  const system = `${SYSTEM}\n\nVISITOR\nName: ${visitor.name || 'unknown'}. They already gave their email and phone before the chat started, so do not ask for them again.\n\nMOST RELEVANT FACTS FOR THIS QUESTION (use these first)\n${context || '(none matched; rely on the facts above)'}`;

  try {
    const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 500, temperature: 0.4, messages: [{ role: 'system', content: system }, ...messages] }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('gateway', r.status, JSON.stringify(data).slice(0, 300)); return fallback(); }
    const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!text || !text.trim()) return fallback();
    return res.status(200).json({ reply: text.trim(), mode: 'ai' });
  } catch (e) {
    console.error('chat', e);
    return fallback();
  }
};
