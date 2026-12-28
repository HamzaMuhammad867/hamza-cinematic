// /api/otp — one-time codes that verify a visitor's email and phone before
// they can chat.
//
//   GET                                  -> { email: bool, phone: bool }  which channels are live
//   POST { action:"send", name, email, phone }      -> { token, sent:{email,phone} }
//   POST { action:"verify", token, email, phone, emailCode, phoneCode } -> { ok, proof }
//
// Email codes are generated here, sent through Brevo, and checked statelessly:
// the client holds a signed token with a hash of the code, never the code.
// Phone codes go through Twilio Verify (SMS or WhatsApp), which keeps its own
// state. A channel switches on as soon as its environment variables exist:
//
//   OTP_SECRET                     signing key (required for either channel)
//   BREVO_API_KEY, BREVO_SENDER    email: API key and a verified sender address
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID, TWILIO_CHANNEL (sms|whatsapp)

const crypto = require('crypto');

const SECRET = process.env.OTP_SECRET || '';
const TTL_MS = 10 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailLive = () => !!(SECRET && process.env.BREVO_API_KEY && process.env.BREVO_SENDER);
const phoneLive = () => !!(SECRET && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_VERIFY_SID);

const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
const hashCode = (code, email) => sign(`code:${code}:${email.toLowerCase()}`);
const e164 = (p) => { const d = String(p || '').replace(/[^\d+]/g, ''); return d.startsWith('+') ? d : `+${d.replace(/^00/, '')}`; };
function seal(obj) { const body = b64(JSON.stringify(obj)); return `${body}.${sign(body)}`; }
function open(token) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return null;
  const want = sign(body);
  if (want.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(mac))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

async function sendEmail(to, name, code) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:28px;background:#0b0707;color:#f3ece8;border-radius:14px">
    <p style="margin:0 0 6px;font-size:13px;letter-spacing:.2em;color:#e7b98e">HAMZA JAMIL · PORTFOLIO</p>
    <h1 style="margin:0 0 18px;font-size:22px">Your verification code</h1>
    <p style="margin:0 0 18px">Hi ${String(name || '').replace(/[<>&]/g, '')}, use this code to start chatting with Hamza's AI assistant:</p>
    <p style="font-size:34px;letter-spacing:10px;font-weight:bold;margin:0 0 18px;color:#ff4a3d">${code}</p>
    <p style="margin:0;color:#a2958f;font-size:13px">It expires in 10 minutes. If you didn't request it, you can ignore this email.</p></div>`;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Hamza Jamil', email: process.env.BREVO_SENDER },
      to: [{ email: to, name: name || to }],
      subject: `${code} is your verification code`,
      htmlContent: html,
      textContent: `Your verification code is ${code}. It expires in 10 minutes.`,
    }),
  });
  if (!r.ok) throw new Error(`brevo ${r.status} ${(await r.text()).slice(0, 200)}`);
}

function twilio(path, params) {
  const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
  return fetch(`https://verify.twilio.com/v2/Services/${process.env.TWILIO_VERIFY_SID}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json({ email: emailLive(), phone: phoneLive() });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'GET or POST' }); }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const email = String(b.email || '').trim().toLowerCase();
  const phone = e164(b.phone);

  if (b.action === 'send') {
    if (!EMAIL_RE.test(email) || phone.length < 8) return res.status(400).json({ error: 'Please check your email and phone number.' });
    const sent = { email: false, phone: false };
    const claims = { email, phone, exp: Date.now() + TTL_MS };
    try {
      if (emailLive()) {
        const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
        await sendEmail(email, b.name, code);
        claims.eh = hashCode(code, email); sent.email = true;
      }
      if (phoneLive()) {
        const r = await twilio('Verifications', { To: phone, Channel: process.env.TWILIO_CHANNEL || 'sms' });
        if (!r.ok) throw new Error(`twilio ${r.status} ${(await r.text()).slice(0, 200)}`);
        sent.phone = true;
      }
    } catch (e) {
      console.error('otp send', e.message);
      return res.status(502).json({ error: "We couldn't send your code. Please check your details and try again." });
    }
    claims.ch = sent;
    return res.status(200).json({ token: SECRET ? seal(claims) : '', sent });
  }

  if (b.action === 'verify') {
    const c = open(b.token);
    if (!c || c.exp < Date.now() || c.email !== email || c.phone !== phone) return res.status(400).json({ ok: false, error: 'Your code has expired. Please request a new one.' });
    const bad = [];
    if (c.ch.email && c.eh !== hashCode(String(b.emailCode || '').trim(), email)) bad.push('email');
    if (c.ch.phone) {
      try {
        const r = await twilio('VerificationCheck', { To: phone, Code: String(b.phoneCode || '').trim() });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || d.status !== 'approved') bad.push('phone');
      } catch { bad.push('phone'); }
    }
    if (bad.length) return res.status(400).json({ ok: false, bad, error: `That ${bad.join(' and ')} code isn't right. Please check and try again.` });
    return res.status(200).json({ ok: true, proof: seal({ email, phone, verified: c.ch, at: Date.now() }) });
  }
  return res.status(400).json({ error: 'Unknown action' });
};
