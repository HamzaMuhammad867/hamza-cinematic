// Hamza's AI assistant — the chat window on both pages.
//
// Flow: the visitor gives name, email and phone, Hamza is emailed straight
// away ("new chat"), then they chat. The whole conversation, with the
// visitor's journey through the site, is emailed when the chat ends: closed,
// a goodbye, leaving the page, or 5 minutes without a reply (the assistant
// then signs off politely). The window can be minimised (with an unread
// badge), and new replies play a soft chime that can be muted.

const KEY = 'hamza-ai-v2';
const IDLE_MS = 5 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;
const CHIPS = ['What does Hamza do?', 'When can he start?', 'Tell me about his AI work', 'Show me his projects', "I'd like to hire him"];

// ------------------------------------------------------------------ state
let S = { stage: 'form', visitor: null, msgs: [], sent: 0, started: null, ended: false, unread: 0, muted: false, lastBot: 0 };
try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s && s.stage) S = { ...S, ...s }; } catch { /* storage off */ }
if (S.stage === 'otp') S.stage = 'form';
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } };
const journey = () => (typeof window.__journey === 'function' ? window.__journey() : {});

// --------------------------------------------------------------- markup
const root = document.createElement('div');
root.className = 'hx';
root.innerHTML = `
  <button class="hx-fab" type="button" aria-expanded="false" aria-controls="hxPanel">
    <span class="hx-fab__av">H<i></i></span>
    <span class="hx-fab__t"><b>Chat with Hamza's AI</b><small>Usually replies instantly</small></span>
    <span class="hx-badge" hidden>1</span>
  </button>
  <section class="hx-panel" id="hxPanel" role="dialog" aria-label="Chat with Hamza's AI assistant" hidden>
    <header class="hx-head">
      <span class="hx-av">H<i></i></span>
      <div class="hx-who"><b>Hamza's AI assistant</b><small>Online · replies instantly</small></div>
      <button class="hx-ico hx-mute" type="button" aria-label="Mute notification sound" title="Sound on"></button>
      <button class="hx-ico hx-min" type="button" aria-label="Minimise chat" title="Minimise">–</button>
      <button class="hx-ico hx-end" type="button" aria-label="End chat" title="End chat">×</button>
    </header>
    <form class="hx-form" novalidate>
      <p class="hx-form__lede">Hi there! 👋 Before we start, how can Hamza reach you?</p>
      <label>Full name<input name="name" autocomplete="name" required maxlength="80" placeholder="e.g. Sara Khan"></label>
      <label>Email<input name="email" type="email" autocomplete="email" required maxlength="160" placeholder="you@company.com"></label>
      <label>Phone<input name="phone" type="tel" autocomplete="tel" required maxlength="24" placeholder="+971 50 123 4567"></label>
      <p class="hx-err" role="alert"></p>
      <button type="submit" class="hx-go">Start chat</button>
      <p class="hx-fine">Your details and this conversation are shared with Hamza so he can follow up.</p>
    </form>
    <form class="hx-otp" novalidate hidden>
      <p class="hx-form__lede">We've sent you a 6-digit code<span class="hx-otp__where"></span>. Enter it below to start chatting.</p>
      <label class="hx-otp__e">Code sent to your email<input name="emailCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></label>
      <label class="hx-otp__p">Code sent to your phone<input name="phoneCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></label>
      <p class="hx-err" role="alert"></p>
      <button type="submit" class="hx-go">Verify and start chat</button>
      <p class="hx-fine"><button type="button" class="hx-link hx-resend" disabled>Resend code (30s)</button> · <button type="button" class="hx-link hx-back">Edit details</button></p>
    </form>
    <div class="hx-body" hidden>
      <div class="hx-log" aria-live="polite"></div>
      <div class="hx-chips"></div>
      <form class="hx-send">
        <input type="text" name="q" placeholder="Write a message…" autocomplete="off" maxlength="1500" aria-label="Your message">
        <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" fill="currentColor"/></svg></button>
      </form>
      <div class="hx-ended" hidden><p>Chat ended. Thanks for visiting!</p><button type="button" class="hx-new">Start a new chat</button></div>
    </div>
  </section>`;
document.body.appendChild(root);
const $ = (s) => root.querySelector(s);
const fab = $('.hx-fab'), panel = $('.hx-panel'), badge = $('.hx-badge');
const form = $('.hx-form'), err = $('.hx-err'), body = $('.hx-body'), log = $('.hx-log'), chips = $('.hx-chips');
const send = $('.hx-send'), input = send.querySelector('input'), ended = $('.hx-ended'), muteBtn = $('.hx-mute');
const otp = $('.hx-otp'), otpErr = otp.querySelector('.hx-err'), resend = $('.hx-resend');

// ---------------------------------------------------------------- sound
let actx = null;
function chime() {
  if (S.muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    [[880, 0], [1320, 0.09]].forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.12, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35);
      o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.4);
    });
  } catch { /* audio unavailable */ }
}
function paintMute() {
  muteBtn.innerHTML = S.muted
    ? '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M4 9v6h4l5 4V5L8 9zM16 9l5 6m0-6-5 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  muteBtn.title = S.muted ? 'Sound off' : 'Sound on';
  muteBtn.setAttribute('aria-label', S.muted ? 'Unmute notification sound' : 'Mute notification sound');
}
muteBtn.addEventListener('click', () => { S.muted = !S.muted; save(); paintMute(); if (!S.muted) chime(); });

// --------------------------------------------------------------- render
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const linkify = (s) => esc(s)
  .replace(/([\w.+-]+@[\w-]+\.[\w.-]+)/g, '\u0000$1\u0001')
  .replace(/\b((?:https?:\/\/)?(?:[\w-]+\.)+(?:com|co|ai|app|io|net|org)(?:\/[^\s<\u0000]*)?)(?![^\u0000]*\u0001)/g, (m) => `<a href="${m.startsWith('http') ? m : 'https://' + m}" target="_blank" rel="noopener">${m}</a>`)
  .replace(/\u0000([^\u0001]+)\u0001/g, '<a href="mailto:$1">$1</a>');
const hhmm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function bubble(m) {
  const d = document.createElement('div');
  d.className = `hx-msg hx-msg--${m.role}`;
  d.innerHTML = `<p>${linkify(m.content)}</p><time>${hhmm(m.t || Date.now())}</time>`;
  log.appendChild(d); log.scrollTop = log.scrollHeight;
  return d;
}
function render() {
  paintMute();
  const inChat = S.stage === 'chat';
  form.hidden = S.stage !== 'form'; otp.hidden = S.stage !== 'otp'; body.hidden = !inChat;
  if (!inChat) return;
  log.replaceChildren(); S.msgs.forEach(bubble);
  chips.replaceChildren(...(S.ended || S.msgs.some((m) => m.role === 'user') ? [] : CHIPS.map((c) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.addEventListener('click', () => ask(c)); return b;
  })));
  send.hidden = S.ended; ended.hidden = !S.ended;
}
function setBadge() { badge.hidden = !S.unread; badge.textContent = String(Math.min(9, S.unread)); }

// ------------------------------------------------------------ messaging
function push(role, content) {
  const m = { role, content, t: Date.now() };
  S.msgs.push(m);
  if (role === 'assistant') {
    S.lastBot = m.t;
    if (!root.classList.contains('is-open')) { S.unread++; setBadge(); }
    chime();
  }
  save(); bubble(m);
  return m;
}
function transcript(reason) {
  if (!S.visitor || !S.msgs.some((m) => m.role === 'user') || S.msgs.length <= S.sent) return;
  const payload = JSON.stringify({ kind: 'chat', reason, visitor: S.visitor, transcript: S.msgs.map(({ role, content }) => ({ role, content })), journey: journey() });
  S.sent = S.msgs.length; save();
  if (reason === 'leave' && navigator.sendBeacon) navigator.sendBeacon('/api/notify', new Blob([payload], { type: 'application/json' }));
  else fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => { S.sent = 0; save(); });
}
function endChat(reason, goodbye) {
  if (S.ended) return;
  if (goodbye) push('assistant', goodbye);
  S.ended = true; save();
  transcript(reason);
  render();
}

let idle = 0;
function armIdle() {
  clearTimeout(idle);
  if (S.stage !== 'chat' || S.ended) return;
  const wait = Math.max(1000, IDLE_MS - (Date.now() - S.lastBot));
  idle = setTimeout(() => {
    const first = (S.visitor?.name || '').split(/\s+/)[0];
    endChat('idle', `It's been a few minutes, so I'll close our chat for now. Thanks for stopping by${first ? `, ${first}` : ''}! Hamza will be in touch soon. Have a wonderful day! 👋`);
  }, wait);
}

let busy = false;
async function ask(text) {
  text = String(text || '').trim();
  if (!text || busy || S.ended) return;
  busy = true; chips.replaceChildren(); clearTimeout(idle);
  push('user', text);
  const typing = document.createElement('div');
  typing.className = 'hx-msg hx-msg--assistant hx-typing'; typing.innerHTML = '<i></i><i></i><i></i>';
  log.appendChild(typing); log.scrollTop = log.scrollHeight;
  const minWait = new Promise((r) => setTimeout(r, 650));
  let reply;
  try {
    const r = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: S.msgs.map(({ role, content }) => ({ role, content })), visitor: { name: S.visitor?.name } }),
    });
    const d = await r.json().catch(() => ({}));
    reply = r.ok && d.reply ? d.reply : null;
  } catch { reply = null; }
  await minWait;
  typing.remove();
  push('assistant', reply || "I'm having a brief connection hiccup. Could you send that again? Meanwhile, you can also reach Hamza at hamzamuhammad867@gmail.com.");
  busy = false;
  if (/\b(bye|goodbye|that'?s all|see you)\b/i.test(text)) { setTimeout(() => endChat('bye'), 400); return; }
  armIdle();
}

// --------------------------------------------------------------- events
let pending = null, otpToken = '', otpSent = { email: false, phone: false }, resendTimer = 0;
async function channels() {
  try { const r = await fetch('/api/otp'); return r.ok ? await r.json() : { email: false, phone: false }; } catch { return { email: false, phone: false }; }
}
function startChat(v) {
  S = { ...S, stage: 'chat', visitor: v, msgs: [], sent: 0, ended: false, started: Date.now() };
  save(); render();
  fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'chat-start', visitor: v, journey: journey() }), keepalive: true }).catch(() => {});
  const first = v.name.split(/\s+/)[0];
  push('assistant', `Nice to meet you, ${first}! I'm Hamza's AI assistant. I know his experience, projects, skills and availability inside out. What would you like to know?`);
  render(); armIdle(); setTimeout(() => input.focus(), 80);
}
function armResend() {
  let n = 30; resend.disabled = true; clearInterval(resendTimer);
  resendTimer = setInterval(() => { n--; resend.textContent = n > 0 ? `Resend code (${n}s)` : 'Resend code'; if (n <= 0) { resend.disabled = false; clearInterval(resendTimer); } }, 1000);
}
async function sendCodes() {
  const r = await fetch('/api/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'send', ...pending }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "We couldn't send your code.");
  otpToken = d.token; otpSent = d.sent;
  const where = [otpSent.email && 'your email', otpSent.phone && 'your phone'].filter(Boolean).join(' and ');
  otp.querySelector('.hx-otp__where').textContent = where ? ` to ${where}` : '';
  otp.querySelector('.hx-otp__e').hidden = !otpSent.email;
  otp.querySelector('.hx-otp__p').hidden = !otpSent.phone;
  armResend();
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(form));
  v.name = (v.name || '').trim(); v.email = (v.email || '').trim(); v.phone = (v.phone || '').trim();
  if (v.name.length < 2) { err.textContent = 'Please enter your name.'; return; }
  if (!EMAIL_RE.test(v.email)) { err.textContent = 'Please enter a valid email address.'; return; }
  if (!PHONE_RE.test(v.phone)) { err.textContent = 'Please enter a valid phone number, with country code.'; return; }
  err.textContent = '';
  const go = form.querySelector('.hx-go'); go.disabled = true; go.textContent = 'Please wait…';
  try {
    const live = await channels();
    if (!live.email && !live.phone) { startChat({ ...v, verified: 'not enabled' }); return; }
    pending = v;
    await sendCodes();
    S.stage = 'otp'; save(); render();
    setTimeout(() => otp.querySelector('label:not([hidden]) input').focus(), 80);
  } catch (ex) { err.textContent = ex.message; }
  finally { go.disabled = false; go.textContent = 'Start chat'; }
});
otp.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(otp));
  if ((otpSent.email && !/^\d{6}$/.test(f.emailCode || '')) || (otpSent.phone && !/^\d{6}$/.test(f.phoneCode || ''))) { otpErr.textContent = 'Please enter the 6-digit code.'; return; }
  const go = otp.querySelector('.hx-go'); go.disabled = true; go.textContent = 'Verifying…';
  try {
    const r = await fetch('/api/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verify', token: otpToken, email: pending.email, phone: pending.phone, emailCode: f.emailCode, phoneCode: f.phoneCode }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) { otpErr.textContent = d.error || 'That code isn\'t right.'; return; }
    otpErr.textContent = ''; otp.reset();
    const verified = [otpSent.email && 'email', otpSent.phone && 'phone'].filter(Boolean).join(' + ');
    startChat({ ...pending, verified });
  } catch { otpErr.textContent = 'Something went wrong. Please try again.'; }
  finally { go.disabled = false; go.textContent = 'Verify and start chat'; }
});
resend.addEventListener('click', async () => { otpErr.textContent = ''; try { await sendCodes(); otpErr.textContent = 'A new code is on its way.'; } catch (ex) { otpErr.textContent = ex.message; } });
$('.hx-back').addEventListener('click', () => { S.stage = 'form'; save(); render(); });
send.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
$('.hx-new').addEventListener('click', () => {
  S = { ...S, msgs: [], sent: 0, ended: false, started: Date.now() };
  const first = (S.visitor?.name || '').split(/\s+/)[0];
  save(); render();
  push('assistant', `Welcome back${first ? `, ${first}` : ''}! What else would you like to know about Hamza?`);
  render(); armIdle();
});

function open() {
  panel.hidden = false;
  requestAnimationFrame(() => root.classList.add('is-open'));
  fab.setAttribute('aria-expanded', 'true');
  S.unread = 0; setBadge(); save();
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  setTimeout(() => (S.stage === 'chat' ? input : form.querySelector('input')).focus(), 250);
}
function minimise() {
  root.classList.remove('is-open'); fab.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!root.classList.contains('is-open')) panel.hidden = true; }, 300);
}
fab.addEventListener('click', () => (root.classList.contains('is-open') ? minimise() : open()));
$('.hx-min').addEventListener('click', minimise);
$('.hx-end').addEventListener('click', () => {
  if (S.stage === 'chat' && !S.ended && S.msgs.some((m) => m.role === 'user')) {
    const first = (S.visitor?.name || '').split(/\s+/)[0];
    endChat('closed', `Thanks for chatting${first ? `, ${first}` : ''}! Hamza will be in touch soon. Have a great day! 👋`);
    setTimeout(minimise, 1600);
  } else minimise();
});
document.addEventListener('click', (e) => { if (e.target.closest('[data-open-chat]')) open(); });
addEventListener('pagehide', () => transcript('leave'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') transcript('leave'); });

render(); setBadge(); armIdle();
