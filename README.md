# HAMZA — Cinematic Portfolio

**Live:** [hamzajamil-pmp.vercel.app](https://hamzajamil-pmp.vercel.app) · **Author:** Hamza Jamil, PMP® · Dubai, UAE

A portfolio that plays like a film. The home page is a five-scene interactive
sequence rendered in WebGL; a second page holds the full story (about, PMP®,
stack, career, work, journal, contact); and an AI assistant on both pages
answers visitors' questions about Hamza and emails him every conversation,
together with where the visitor came from and what they looked at.

No framework and no build step: plain HTML, CSS and ES modules, WebGL 2
shaders, and two small serverless functions.

---

## Contents

- [What's inside](#whats-inside)
- [The film, scene by scene](#the-film-scene-by-scene)
- [The about page](#the-about-page)
- [The AI assistant](#the-ai-assistant)
- [Visitor tracking and notifications](#visitor-tracking-and-notifications)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Run it locally](#run-it-locally)
- [Deploy](#deploy)
- [Configuration](#configuration)
- [Editing the content](#editing-the-content)
- [Accessibility and performance](#accessibility-and-performance)
- [Credits](#credits)

---

## What's inside

| | |
|---|---|
| **Home (`/`)** | A cinematic, scroll-driven WebGL film in five scenes, with a header linking to every section of the about page. |
| **About (`/about/`)** | The full profile: hero portrait, about me, PMP® credential, stack, an interactive career clock, a 3D project arc, journal notes and contact. |
| **AI assistant** | Retrieval-augmented chat (knowledge base + Claude via Vercel AI Gateway, with a retrieval-only fallback). Collects the visitor's name, email and phone first. |
| **Notifications** | Hamza is emailed when a chat starts and receives the full transcript when it ends, along with the visitor's location, device, referrer and page journey. |
| **Analytics** | Vercel Web Analytics for site-wide traffic, plus a per-visitor journey attached to every email. |
| **CV download** | One click from the home header, the finale footer, the about page menu, About section and Contact, and from the assistant (`public/Hamza_Jamil_CV.pdf`). |
| **Verified chats** | Visitors confirm their email and phone with one-time codes before chatting (Brevo email + Twilio Verify SMS/WhatsApp). |

## The film, scene by scene

1. **Welcome to my world.** Hamza walks out of the dark in front of a giant,
   distressed **HAMZA** wordmark rendered as a WebGL texture. Labels, dots,
   arrows and the header draw themselves in. The hero clip is a packed video
   (colour and alpha side by side) composited in a shader and anchored to a
   per-frame tracking box, so his feet always land in the same place.
2. **The builder's universe.** A live WebGL room: twelve floating cards of
   Hamza's real stack (Jira, Node.js, TypeScript, Python, .NET, Docker, Claude,
   OpenAI, LangChain, React, AWS, PostgreSQL), a red light ribbon, particles,
   and a camera that dollies as you scroll. Cards respond to the pointer.
3. **A journey through time.** A giant clock from 2019 to 2026. Moving the
   pointer swings the hand; the year it points at lights up its card
   (Solutions Player, Army Burn Hall, team lead, Teresol, Zainlee, PMP®).
4. **Projects.** A curved wall of twelve glowing screens, one per project,
   rendered at high resolution and warped onto curved glass. Clicking a screen
   opens the work section on the about page.
5. **Finale.** Hamza in front of a giant HAMZA in red fog, with captions, a
   second frame sliding in on extra scroll, and footer links.

## The about page

The previous portfolio, extended: the hero portrait with the HAMZA wordmark
and orbiting chips; **About me** right after the portrait (bio, quick facts,
stat cards); the **PMP®** band with a Credly verification link; the **stack**
universe; the **career clock**; the **project arc** with case-study sheets;
**Journal** notes; and **Contact** with email, LinkedIn, GitHub and the AI
assistant. Its menu: Home · About · PMP® · Stack · Journey · Work · Journal ·
Contact.

## The AI assistant

`src/chat.js` (UI) · `api/chat.js` (endpoint) · `api/_kb.js`, `api/_rag.js`, `api/_profile.js` (brain)

- **Before chatting** the visitor gives name, email and phone (validated),
  then confirms them with 6-digit one-time codes sent to both. Hamza is
  emailed immediately: *"New chat on your portfolio: <name>"*, including
  which details were verified.
- **One-time codes** (`api/otp.js`): email codes are generated server-side,
  sent through Brevo and checked statelessly (the browser only holds a signed
  token with a hash of the code, valid 10 minutes); phone codes use Twilio
  Verify over SMS or WhatsApp. Each channel turns on by itself once its
  environment variables are set; until then the chat starts without codes.
- **Retrieval.** `api/_kb.js` holds ~45 self-contained facts about Hamza
  (roles, projects, stack, PMP®, availability, scheduling, rates, working
  style). `api/_rag.js` ranks them against each question with BM25, light
  stemming and a synonym map, and widens short follow-ups ("tell me more",
  "and when?") with the previous question.
- **Generation.** `api/chat.js` sends the top facts plus a behaviour brief
  (`api/_profile.js`) to Claude through the Vercel AI Gateway. On Vercel the
  gateway is authorised by the deployment's own OIDC token, so no key is
  stored in the repo.
- **Fallback.** If the model is unavailable, the retrieval layer answers by
  itself: greetings, presence checks ("you there?"), unclear or rude messages,
  meeting slots, unknown technologies and off-topic questions all get a
  confident, relevant reply, and it never repeats the same answer twice in a
  row.
- **Window behaviour.** Minimise with an unread badge, a soft notification
  chime (generated with the Web Audio API, mutable), timestamps, quick-reply
  chips, and links made clickable. After **5 minutes without a reply** the
  assistant signs off politely and closes the chat ("Start a new chat" stays
  available). The chat survives moving between the two pages.

## Visitor tracking and notifications

- **`src/track.js`** records the visit in session storage: referrer and UTM
  tags, landing page, device / OS / browser / screen, language, time zone,
  and every page and section viewed with time spent.
- **`api/notify.js`** emails Hamza for three events (`chat-start`, `chat`
  transcript, `contact`). Every email includes the visitor's details, their
  approximate location from Vercel's edge headers (city, region, country) and
  the journey. Replying to the email goes straight to the visitor.
  Delivery uses FormSubmit (no API key; activated once for the site).
- **Vercel Web Analytics** (`/_vercel/insights/script.js`) covers all
  visitors: countries, referrers, devices and top pages, in the Vercel
  dashboard under *Analytics*.

## Tech stack

- **Front end:** HTML, CSS, vanilla JavaScript (ES modules), WebGL 2 / GLSL
- **Serverless:** Vercel Node.js functions (`api/`)
- **AI:** Claude (Anthropic) via Vercel AI Gateway, BM25 retrieval
- **Media pipeline:** Python, OpenCV, NumPy, FFmpeg (H.264 + VP9 packed alpha video)
- **Hosting:** Vercel, with Web Analytics
- **Fonts:** Anton, Oswald, Bodoni Moda, Inter (self-hosted WOFF2)

## Project structure

```
index.html              home: the five-scene film
about/                  the about page (its own HTML, CSS, JS and assets)
api/
  chat.js               assistant endpoint (retrieval + generation)
  notify.js             emails: chat started, transcript, contact form
  otp.js                one-time codes for email and phone
  _kb.js                knowledge base about Hamza
  _rag.js               BM25 retrieval and the retrieval-only replies
  _profile.js           the assistant's behaviour brief and full profile
src/
  main.js               boot, gate and scene wiring
  gl/                   WebGL renderer, stage and per-scene shaders
  scene/                scene 1: wordmark, timeline, hero layout
  scene2/               scene 2: universe room, cards, ribbon, particles
  scene3/               scene 3: the clock and year data (layout3.js)
  scene4/               scene 4: the project wall
  scene6/               the finale
  lib/                  packed-video clip player and helpers
  chat.js               assistant window
  track.js              visitor journey
  home.js               home-page glue
  styles/               CSS per scene, plus chat.css
public/
  media/                hero clip (mp4 + webm), poster, tracking manifest
  tools/                stack card artwork and logo sizes
  years/                career-clock photos and the figure
  projects/             project screens, environment plate, layout
  fin/                  finale plate, portrait, second frame
  fonts/, tex/          fonts, grain and grunge textures
tools/
  serve.py              local static server
  matte.py, qa.py       background removal and matte checks for video
  track.py              per-frame subject tracking for packed clips
vercel.json             serve the project root, no build step
```

## Run it locally

Static preview (the film and about page; the assistant will show its
connection message because the API isn't running):

```bash
python tools/serve.py 5173
# open http://localhost:5173
```

Full stack, including the assistant and emails:

```bash
npm i -g vercel
vercel dev
```

Opening `index.html` straight from disk won't work: browsers block the video
and WebGL textures on `file://` pages.

## Deploy

The repo deploys to Vercel as-is. `vercel.json` disables the build step and
serves the project root (without it, Vercel would publish only `public/`).

1. Import the repository in Vercel (framework preset: *Other*).
2. Enable **Web Analytics** in the project.
3. For AI answers, enable **AI Gateway** credits for the team (a card is
   needed for the free monthly credits). Without it the assistant runs on the
   retrieval layer alone.

## Configuration

Optional environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `AI_GATEWAY_API_KEY` | deployment OIDC token | Use a gateway key instead of OIDC |
| `CHAT_MODEL` | `anthropic/claude-haiku-4.5` | Model the assistant uses |
| `NOTIFY_TO` | `hamzamuhammad867@gmail.com` | Where chat and contact emails go |
| `OTP_SECRET` | none | Signing key for one-time codes (required for either channel) |
| `BREVO_API_KEY`, `BREVO_SENDER` | none | Email codes: Brevo API key and a verified sender address |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID` | none | Phone codes via a Twilio Verify service |
| `TWILIO_CHANNEL` | `sms` | `sms` or `whatsapp` |

## Editing the content

| What | Where |
|---|---|
| Assistant facts | `api/_kb.js` (one entry per fact: `tags` = how people ask, `a` = the answer) |
| Assistant behaviour | `api/_profile.js` |
| Header links and captions | `index.html` |
| Career clock years | `src/scene3/layout3.js` (`YEARS`) and `public/years/` |
| Stack cards | `public/tools/*.png`, `public/tools/logos.json`, `src/scene2/cards.js` |
| Project screens | `public/projects/p01…p12.png` (curved, 3× resolution) |
| About page content | `about/index.html`, `about/js/main.js` |
| CV | replace `public/Hamza_Jamil_CV.pdf` (same name keeps every link working) |

## Accessibility and performance

- `prefers-reduced-motion` lands each scene on its finished composition.
- Screen-reader text mirrors every visual label; the chat is a labelled
  dialog with a live region.
- Scenes render only while visible; device pixel ratio is capped at 2.
- Media is encoded once to H.264 and VP9; images are WebP/JPEG/PNG sized for
  their on-screen use.

## Credits

Design, photography direction, content and code: **Hamza Jamil**.
Fonts are used under the SIL Open Font License. Brand logos on the stack cards
belong to their respective owners and are shown to name the tools used.

© 2026 Hamza Jamil. All rights reserved.
