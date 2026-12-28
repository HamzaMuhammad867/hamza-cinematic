// Visitor journey: where a visitor came from and what they looked at.
//
// Kept in sessionStorage for the visit (both pages share it), and attached to
// every chat and contact email so Hamza knows who he's talking to: referrer,
// campaign tags, device, language, time zone, and each page and section seen
// with the time spent. Site-wide traffic (all visitors, countries, sources,
// top pages) comes from Vercel Web Analytics, loaded alongside this file.

const KEY = 'hamza-journey-v1';
const now = () => Date.now();
let j;
try { j = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { j = null; }
if (!j) {
  const q = new URLSearchParams(location.search);
  const utm = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref']) if (q.get(k)) utm[k] = q.get(k);
  const ua = navigator.userAgent;
  const device = /Mobi|Android|iPhone/i.test(ua) ? 'Mobile' : /iPad|Tablet/i.test(ua) ? 'Tablet' : 'Desktop';
  const os = /Windows/i.test(ua) ? 'Windows' : /Mac OS X/i.test(ua) && !/iPhone|iPad/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Linux/i.test(ua) ? 'Linux' : 'Other';
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  j = {
    id: Math.random().toString(36).slice(2, 10), start: now(),
    referrer: document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : 'Direct / no referrer',
    landing: location.pathname, utm,
    device: `${device} · ${os} · ${browser} · ${screen.width}×${screen.height}`,
    lang: navigator.language, tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    steps: [],
  };
}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(j)); } catch { /* private mode */ } };

const page = location.pathname.startsWith('/about') ? 'About page' : 'Home (cinematic)';
j.steps.push({ t: now(), what: `Opened ${page}`, page });
save();

// sections seen, with time spent in each
const SECTIONS = page === 'About page'
  ? [['top', 'Hero'], ['about', 'About me'], ['pmp', 'PMP®'], ['stack', 'Stack'], ['journey', 'Journey'], ['work', 'Work'], ['journal', 'Journal'], ['contact', 'Contact']]
  : [['universe', "Builder's universe"], ['chrono', 'Journey through time'], ['gallery', 'Projects gallery'], ['fin', 'Finale']];
let current = null, since = now();
function enter(label) {
  if (current === label) return;
  if (current) {
    const secs = Math.round((now() - since) / 1000);
    const last = j.steps[j.steps.length - 1];
    if (last && last.what === `Viewed ${current}`) last.secs = (last.secs || 0) + secs;
  }
  current = label; since = now();
  const last = j.steps[j.steps.length - 1];
  if (!last || last.what !== `Viewed ${label}`) j.steps.push({ t: now(), what: `Viewed ${label}`, page, secs: 0 });
  if (j.steps.length > 60) j.steps.splice(1, j.steps.length - 60);
  save();
}
const io = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting && e.intersectionRatio >= 0.45) enter(e.target.dataset.trackLabel);
}, { threshold: [0.45] });
for (const [id, label] of SECTIONS) {
  const el = document.getElementById(id);
  if (el) { el.dataset.trackLabel = label; io.observe(el); }
}
if (page === 'Home (cinematic)') enter('Opening film');
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (a && /^https?:/.test(a.href) && !a.href.startsWith(location.origin)) { j.steps.push({ t: now(), what: `Clicked ${a.textContent.trim().slice(0, 40)} (${a.hostname})`, page }); save(); }
  if (e.target.closest('.g-card, [data-case], .card')) { j.steps.push({ t: now(), what: 'Opened a project', page }); save(); }
});
addEventListener('pagehide', () => { enter('__leave__'); j.steps = j.steps.filter((s) => s.what !== 'Viewed __leave__'); save(); });

// a readable summary for the emails
window.__journey = function journey() {
  enter(current || 'Opening film');
  const mins = Math.max(1, Math.round((now() - j.start) / 60000));
  const fmt = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return {
    visit_id: j.id,
    came_from: j.referrer,
    landing_page: j.landing,
    campaign: Object.keys(j.utm).length ? Object.entries(j.utm).map(([k, v]) => `${k}=${v}`).join(', ') : 'none',
    device: j.device,
    language: j.lang,
    visitor_time_zone: j.tz,
    time_on_site: `${mins} min`,
    journey: j.steps.map((s) => `${fmt(s.t)}  ${s.what}${s.secs ? ` (${s.secs}s)` : ''}`).join('\n'),
  };
};
