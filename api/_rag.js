// Retrieval and the assistant's offline replies.
//
// rank(): BM25 over the knowledge base, with light stemming and a synonym map
// so "can he join next week" finds the availability entry. reply(): answers
// a turn without an LLM, using the conversation for context: it handles
// greetings, unclear or rude input and follow-ups, combines two facts when a
// question spans topics, and never sends the same answer twice in a row.

const KB = require('./_kb.js');

const STOP = new Set('a an the is are was were be been am do does did has have had of to in on at for with and or but if it its this that these those he him his she her they them you your i me my we our us can could would should will shall may might what which who whom how tell about please any some just also really much many more most very there here ok okay'.split(' '));
const SYN = {
  job: 'role position hire', hire: 'hiring recruit role', role: 'position job', start: 'available join', join: 'available start',
  free: 'available', salary: 'rate pay compensation', pay: 'salary rate', cost: 'rate price', price: 'rate cost',
  skill: 'stack technology', skills: 'stack technologies', tech: 'stack technology', know: 'stack skills', experienced: 'experience',
  certified: 'pmp certification', certificate: 'pmp certification', cert: 'pmp certification', degree: 'education', study: 'education',
  bot: 'chatbot', chatbots: 'chatbot', agent: 'ai agents', llms: 'llm ai', openai: 'ai gpt', claude: 'ai llm', gemini: 'ai llm',
  meeting: 'call time schedule', call: 'meeting time', interview: 'time schedule hire', timing: 'time hours', hour: 'hours time',
  wfh: 'remote', relocate: 'relocation remote', move: 'relocation', phone: 'contact', mail: 'contact email', reach: 'contact',
  project: 'projects work', work: 'projects experience', built: 'projects', portfolio: 'projects', company: 'zainlee experience',
  latest: 'zainlee recent', recent: 'zainlee latest', previous: 'experience', manage: 'method lead', management: 'method pmp',
  team: 'lead leadership', pm: 'pmp method management lead', manager: 'pmp method lead', delivery: 'method pmp', leader: 'lead leadership', db: 'database', database: 'data', devops: 'cloud', infra: 'cloud infrastructure',
  frontend: 'react', backend: 'node api', vue: 'react frontend', vuejs: 'react frontend', laravel: 'node backend php', now: 'zainlee current', currently: 'zainlee current', employer: 'zainlee current', react: 'frontend', node: 'node', python: 'backend fastapi', dotnet: 'backend .net',
};
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '').replace(/[^\w.#+-]/g, '');
function tokens(text, syn = true) {
  const out = [];
  for (let w of String(text).toLowerCase().split(/[^\w.#+-]+/)) {
    w = w.replace(/^[.#+-]+|[.]+$/g, '');
    if (!w || STOP.has(w)) continue;
    out.push(stem(w));
    if (syn && SYN[w]) for (const s of SYN[w].split(' ')) out.push(stem(s));
  }
  return out;
}

const DOCS = KB.map((d) => {
  const toks = tokens(`${d.tags} ${d.tags} ${d.a}`);
  const tf = new Map(); for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
  return { ...d, tf, len: toks.length };
});
const AVG = DOCS.reduce((s, d) => s + d.len, 0) / DOCS.length;
const DF = new Map();
for (const d of DOCS) for (const t of d.tf.keys()) DF.set(t, (DF.get(t) || 0) + 1);

function rank(query, k = 5) {
  const q = [...new Set(tokens(query))];
  const own = new Set(tokens(query, false));
  if (!q.length) return [];
  const N = DOCS.length, k1 = 1.4, b = 0.7;
  return DOCS.map((d) => {
    let s = 0;
    for (const t of q) {
      const f = d.tf.get(t); if (!f) continue;
      const idf = Math.log(1 + (N - DF.get(t) + 0.5) / (DF.get(t) + 0.5));
      s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / AVG));
    }
    const direct = own.has(stem(d.id));
    if (s > 0 && direct) s += 4;
    if (s > 0 && d.id === 'why' && q.includes('why')) s += 3;
    return { d, s, direct };
  }).filter((x) => x.s > 0).sort((a, b2) => b2.s - a.s).slice(0, k);
}

// technologies Hamza doesn't list, mapped to the closest thing he does use
const NEAR = {
  kubernetes: 'cloud', k8s: 'cloud', helm: 'cloud', gcp: 'cloud', 'google cloud': 'cloud', jenkins: 'cloud', ansible: 'cloud',
  java: 'node', spring: 'node', golang: 'node', go: 'node', rust: 'node', ruby: 'node', rails: 'node', django: 'node', flask: 'node',
  angular: 'react', svelte: 'react', jquery: 'react',
  oracle: 'data', dynamodb: 'data', cassandra: 'data', firebase: 'data', supabase: 'data',
  flutter: 'mobile', swift: 'mobile', kotlin: 'mobile', 'react native': 'mobile',
  tensorflow: 'ai', pytorch: 'ai', 'hugging face': 'ai', huggingface: 'ai', llamaindex: 'langchain',
  salesforce: 'it', sap: 'it', hubspot: 'it', servicenow: 'it',
};
const KNOWN = /vue|laravel|node|express|typescript|javascript|react|next|python|fastapi|\.net|dotnet|c#|azure|aws|docker|terraform|postgres|mysql|sql server|mongo|redis|langchain|mcp|openai|claude|gemini|jira|scrum|zoho|php|wordpress|codeigniter|tailwind|redux|vite|selenium|celery|nginx|vercel|microsoft 365/;
function unknownTech(text) {
  const t = ' ' + text.toLowerCase() + ' ';
  for (const k of Object.keys(NEAR)) if (new RegExp(`[^a-z]${k.replace(/[.+]/g, '\\$&')}[^a-z]`).test(t)) return [k, NEAR[k]];
  return null;
}

// -------------------------------------------------------------- offline reply
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const RUDE = /\b(fuck|f\*ck|shit|stupid|idiot|dumb|useless|bullshit|crap|shut up|hate you|wtf)\b/i;
const GREET = /^(hi+|hello+|hey+|salam|assalam[\w\s]*|good (morning|afternoon|evening)|yo|hiya)\b/i;
const THANKS = /\b(thanks?|thank you|thx|great|perfect|awesome|cool|nice|got it|okay|ok|alright)\b/i;
const BYE = /\b(bye|goodbye|see you|that'?s all|nothing else|no thanks)\b/i;
const PRESENCE = /^(you there|u there|are you there|anyone( there)?|hello\?*|there\??|still there|wake up)\W*$/i;
const BOT = /\b(are you (a )?(bot|human|real|ai)|who are you|what are you)\b/i;

const pick = (arr, n) => arr[n % arr.length];
const first = (name) => (name ? ` ${String(name).split(/\s+/)[0]}` : '');

function reply(messages, visitor = {}) {
  const users = messages.filter((m) => m.role === 'user');
  const n = users.length;
  const last = String(users[n - 1]?.content || '').trim();
  const prevA = [...messages].reverse().find((m) => m.role === 'assistant')?.content || '';
  const nm = first(visitor.name);
  const fresh = (s) => (prevA && prevA.trim() === s.trim() ? null : s);

  if (!last || /^[\W_]+$/.test(last) || last.length < 2) {
    return pick([
      `No problem${nm}, take your time. You can ask me things like "What has Hamza built with AI?", "When can he start?" or "What's his experience as a project manager?"`,
      `I'm here${nm}! Would you like to hear about Hamza's projects, his AI work, his PMP® delivery experience, or his availability?`,
    ], n);
  }
  if (PRESENCE.test(last)) return pick([`Yes${nm}, I'm right here! What would you like to know about Hamza?`, `Still here${nm}! Ask me anything about Hamza's work, skills or availability.`], n);
  if (RUDE.test(last)) return pick([
    `Sorry if I missed the mark${nm}. Let me be more useful: what are you looking for? A project manager, an AI engineer, or someone to build a product? I'll tell you exactly how Hamza fits.`,
    `Understood${nm}. If it helps, here's the quick version: Hamza is a PMP®-certified project manager and AI engineer in Dubai, available now. What would be most useful to you?`,
  ], n);
  if (BOT.test(last)) return `I'm Hamza's AI assistant, trained on his career, projects and skills, so think of me as the colleague who knows his work best. What would you like to know${nm ? ',' + nm : ''}?`;
  if (GREET.test(last) && last.split(/\s+/).length <= 4) return `Hi${nm}! Great to meet you. What would you like to know about Hamza: his experience, projects, skills or availability?`;
  if (BYE.test(last)) return `Thanks for stopping by${nm}! Hamza will be in touch soon. Have a great day! 👋`;
  if (EMAIL_RE.test(last) && last.split(/\s+/).length <= 6) return `Thank you${nm}! Noted. Is there anything you'd like me to pass on to Hamza, such as the role, timeline or budget?`;

  // proposed meeting slot
  if (/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\btomorrow\b|\b\d{1,2}(:\d{2})?\s?(am|pm)\b/i.test(last) && !/\?\s*$/.test(last)) {
    return `Perfect${nm}, I've noted "${last.slice(0, 80)}" for Hamza. He'll confirm with you by email. Anything else you'd like to add?`;
  }

  if (THANKS.test(last) && last.split(/\s+/).length <= 4) {
    return pick([`You're welcome${nm}! Anything else you'd like to know?`, `Glad that helps${nm}! Is there anything else about Hamza I can tell you?`], n);
  }
  const ut = unknownTech(last);
  if (ut && !KNOWN.test(last.toLowerCase())) {
    const near = KB.find((d) => d.id === ut[1]);
    return `${ut[0][0].toUpperCase() + ut[0].slice(1)} isn't one of the tools Hamza lists, but he works with closely related ones and picks up new stacks quickly. ${near.a}`;
  }

  // retrieval: use the question; for short follow-ups ("tell me more", "and when?") lean on the previous question
  let hits = rank(last);
  const shortFollow = last.split(/\s+/).length <= 5 && /^(and|but|so|what about|how about|more|why|how|when|really|which|tell me more|go on|details?|anything else)\b/i.test(last);
  const ownWords = tokens(last, false).length;
  if (shortFollow && n > 1 && ownWords <= 1) {
    const widened = rank(`${users[n - 2].content} ${last}`);
    if (widened.length) hits = widened;
  }

  if (hits.length && hits[0].s >= 1.2) {
    // skip an answer we just gave; add a second fact when the question spans two topics
    const usable = hits.filter((h) => !prevA.includes(h.d.a.slice(0, 60)));
    const top = usable[0] || hits[0];
    let out = top.d.a;
    const second = usable.find((h) => h !== top && h.d.id !== top.d.id && ((h.direct && h.s >= top.s * 0.5) || (h.s >= top.s * 0.85 && h.s >= 3)));
    if (second && !/\?$/.test(out.trim())) out += `\n\n${second.d.a}`;
    if (usable.length === 0) {
      out = pick([
        `To add a little more: ${hits[1] ? hits[1].d.a : KB.find((d) => d.id === 'numbers').a}`,
        `Here's another angle: ${KB.find((d) => d.id === 'why').a}`,
      ], n);
    }
    return fresh(out) || KB.find((d) => d.id === 'numbers').a;
  }

  // nothing relevant: stay helpful, never refuse
  return pick([
    `Good question${nm}. I'm focused on Hamza's professional side, so let me point you to what I know best: his experience leading delivery (6+ enterprise launches early and under budget), his AI work (MCP chatbots, LangChain, agents in production) and his availability (immediately). Which would help most?`,
    `I'd love to help with that${nm}. The most useful thing I can tell you is how Hamza could help you: he's a PMP®-certified project manager who still builds, in Node.js, React, Python, .NET and AI. Do you have a role or project in mind?`,
    `Let me make sure you get what you need${nm}: are you hiring for a role, looking for help on a project, or just getting to know Hamza's work? I can go into detail on any of those.`,
  ], n);
}

module.exports = { rank, reply, KB };
