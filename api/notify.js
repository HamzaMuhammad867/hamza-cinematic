// POST /api/notify — emails Hamza about visitors.
//
//   kind "chat-start"  a visitor opened a chat and gave their details
//   kind "chat"        the conversation so far (sent on close, leave, timeout)
//   kind "contact"     the contact form
//
// Every email carries the visitor's details, their approximate location
// (from Vercel's edge headers) and their journey through the site.
// Delivery goes through FormSubmit (activated for this site); NOTIFY_TO can
// override the address.

const TO = process.env.NOTIFY_TO || 'hamzamuhammad867@gmail.com';
const SITE = 'https://hamza-cinematic.vercel.app/';
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

function geo(req) {
  const h = req.headers;
  const dec = (v) => { try { return decodeURIComponent(v || ''); } catch { return v || ''; } };
  const parts = [dec(h['x-vercel-ip-city']), dec(h['x-vercel-ip-country-region']), h['x-vercel-ip-country']].filter(Boolean);
  return parts.length ? parts.join(', ') : 'unknown';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).send('POST only'); }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const v = b.visitor || {};
  const who = {
    visitor_name: clip(v.name || b.name, 120) || 'not given',
    visitor_email: clip(v.email || b.email, 200) || 'not given',
    visitor_phone: clip(v.phone, 60) || 'not given',
    verified: clip(v.verified, 40) || 'not enabled',
    location: geo(req),
  };
  const jr = b.journey && typeof b.journey === 'object' ? b.journey : {};
  const trail = {};
  for (const k of ['came_from', 'landing_page', 'campaign', 'device', 'language', 'visitor_time_zone', 'time_on_site', 'visit_id']) if (jr[k]) trail[k] = clip(jr[k], 400);
  if (jr.journey) trail.journey = clip(jr.journey, 4000);

  let subject, fields;
  if (b.kind === 'contact') {
    if (!b.email || !b.message) return res.status(400).send('Missing email or message');
    subject = `Portfolio message from ${who.visitor_name}`;
    fields = { ...who, message: clip(b.message, 5000), ...trail };
  } else if (b.kind === 'chat-start') {
    if (!v.email) return res.status(400).send('Missing visitor');
    subject = `New chat on your portfolio: ${who.visitor_name}`;
    fields = { ...who, status: 'Started a chat with your AI assistant just now. The full conversation follows when it ends.', ...trail };
  } else if (b.kind === 'chat') {
    const t = Array.isArray(b.transcript) ? b.transcript.slice(-80) : [];
    const said = t.filter((m) => m && m.role === 'user');
    if (!said.length) return res.status(400).send('Empty chat');
    const why = { closed: 'visitor closed the chat', idle: 'chat closed after 5 minutes of no reply', leave: 'visitor left the page', bye: 'visitor said goodbye' }[b.reason] || clip(b.reason, 60);
    subject = `Portfolio chat with ${who.visitor_name} (${said.length} message${said.length > 1 ? 's' : ''})`;
    fields = {
      ...who,
      chat_ended: why || 'in progress',
      transcript: t.map((m) => `${m.role === 'user' ? (v.name || 'VISITOR').toUpperCase() : 'AI ASSISTANT'}: ${clip(m.content, 3000)}`).join('\n\n'),
      ...trail,
    };
  } else {
    return res.status(400).send('Unknown kind');
  }
  if (who.visitor_email.includes('@')) fields.email = who.visitor_email; // "reply" goes straight to the visitor

  try {
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TO)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: SITE.replace(/\/$/, ''), Referer: SITE },
      body: JSON.stringify({ _subject: subject, _template: 'table', _captcha: 'false', ...fields }),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || String(out.success) === 'false') {
      console.error('formsubmit', r.status, JSON.stringify(out).slice(0, 300));
      return res.status(502).json({ ok: false, detail: out.message || 'mail relay refused' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('notify', e);
    return res.status(502).json({ ok: false });
  }
};
