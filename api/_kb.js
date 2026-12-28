// Hamza's knowledge base: the retrieval side of the assistant (the "R" in RAG).
//
// Each entry is one self-contained fact with the words people use to ask
// about it. /api/chat ranks entries against the visitor's question (BM25 with
// synonyms), then either hands the best ones to Claude as context or, when
// the model is unavailable, replies with the best-matching answer itself.

module.exports = [
  // ---------------------------------------------------------------- overview
  { id: 'summary', tags: 'who is hamza about him overview introduce summary profile background tell me describe himself what does he do',
    a: 'Hamza Jamil is a PMP®-certified Technical Project Manager and full-stack / AI engineer based in Dubai. Over 7+ years he has delivered 40+ projects for UAE and international clients: SaaS platforms, AI agents and chatbots, and enterprise systems. He is unusual in that he both leads delivery and still builds the software himself.' },
  { id: 'why', tags: 'why hire him should we choose strengths best good at unique stand out value fit right candidate advantage compare',
    a: 'Hamza brings three things that rarely come in one person: PMP® delivery discipline (6+ enterprise launches ahead of schedule and ~20% under budget), hands-on engineering in Node.js, React, Python and .NET, and real AI experience with MCP chatbots, LangChain pipelines and agents in production. He can also start immediately.' },
  { id: 'numbers', tags: 'achievements results impact numbers metrics accomplishments track record kpis success',
    a: 'Some of Hamza\'s results: 40+ projects delivered over 7+ years; 6+ enterprise launches ahead of schedule and ~20% under budget; rollout timelines cut by 30%; platform adoption up 40%; client productivity up ~40%; operating costs down 35–40% and revenue up ~25% on the systems he delivered; legacy code made 40% faster and easier to maintain.' },

  // ------------------------------------------------------- availability etc.
  { id: 'avail', tags: 'available availability start join when free open to work looking for job immediately can he start begin',
    a: 'Hamza is available immediately, for full-time roles or project work. He is based in Dubai (UTC+4) and can start as soon as you need him.' },
  { id: 'notice', tags: 'notice period serve resign current employer leave',
    a: 'There is no notice period: Hamza can start immediately.' },
  { id: 'time', tags: 'time timezone zone hours working hours schedule call meeting interview slot when talk speak meet gmt utc',
    a: 'Hamza is in Dubai, Gulf Standard Time (UTC+4). He is flexible for calls and interviews, usually within UAE business hours, and happy to adjust for other time zones. Tell me the day and time that suit you and I\'ll make sure he gets it.' },
  { id: 'remote', tags: 'remote hybrid onsite on-site office relocate relocation abroad move country work from home wfh',
    a: 'Hamza is based in Dubai and is open to on-site, hybrid or remote arrangements. If the role is elsewhere, he\'s happy to discuss what works.' },
  { id: 'location', tags: 'where located location based live city country dubai uae emirates',
    a: 'Hamza lives and works in Dubai, United Arab Emirates.' },
  { id: 'salary', tags: 'salary pay rate rates price cost charge expected compensation package budget fee hourly daily money',
    a: 'Hamza tailors his rate or salary expectations to the role, scope and engagement type. Share a little about the position or project and I\'ll pass it to him so he can come back with a figure.' },
  { id: 'freelance', tags: 'freelance contract consulting consultant part time part-time project basis short term gig side',
    a: 'Yes, alongside full-time roles Hamza takes on project and consulting work: delivery leadership, AI chatbots and agents, SaaS builds and IT strategy. Tell me what you have in mind and I\'ll get the details to him.' },

  // -------------------------------------------------------------- experience
  { id: 'exp', tags: 'experience years career history jobs worked companies employers background resume path',
    a: 'Hamza has 7+ years of experience: Software Project Manager at Zainlee Technologies, Dubai (Feb 2024 – present); Software Design Engineer at Teresol (Nov 2022 – Sep 2023); Project Manager for IT operations at Army Burn Hall College (Jan – May 2020); and Web Developer & Team Lead at Solutions Player (Feb 2019 – Nov 2022).' },
  { id: 'zainlee', tags: 'zainlee technologies latest recent current currently now employer company job software project manager role',
    a: 'At Zainlee Technologies in Dubai (Feb 2024 – present) Hamza is Software Project Manager: he has delivered 6+ enterprise projects ahead of schedule and ~20% under budget, cut rollout timelines by 30%, lifted platform adoption by 40%, and shipped AI agent, LLM and automation products into production. He also runs company IT end to end.' },
  { id: 'teresol', tags: 'teresol software design engineer pakistan 2022 2023 enterprise banking bank fintech financial',
    a: 'At Teresol (Nov 2022 – Sep 2023) Hamza was a Software Design Engineer on enterprise banking software: he translated stakeholder requirements into technical delivery for data-heavy financial-services systems integrated with REST APIs, and refactoring legacy code for 40% better speed and maintainability.' },
  { id: 'solutions', tags: 'solutions player web developer team lead 2019 2022 php wordpress codeigniter mentor',
    a: 'At Solutions Player (Feb 2019 – Nov 2022) Hamza was Web Developer & Team Lead: he led web teams and client implementations for international platforms in PHP, CodeIgniter, WordPress and JavaScript, accelerated delivery by 25%, and trained and mentored developers.' },
  { id: 'burnhall', tags: 'army burn hall college it operations project manager 2020 servers networks vendors',
    a: 'In 2020 Hamza was Project Manager for IT operations at Army Burn Hall College: he ran servers, networks, vendors and the IT roadmap, and delivered .NET and PHP internal systems.' },
  { id: 'lead', tags: 'leadership lead team manage people team size managed mentor coach developers stakeholders',
    a: 'Hamza has led development teams since 2019: as Team Lead at Solutions Player he trained and mentored developers, and as Software Project Manager at Zainlee he led cross-functional delivery across engineering, operations, vendors and client stakeholders.' },

  // ------------------------------------------------------------ PM & methods
  { id: 'pmp', tags: 'pmp certified certification certificate pmi project management professional credly verify credential',
    a: 'Hamza holds the Project Management Professional (PMP)® certification from PMI, earned October 2026 and valid to October 2029. You can verify it on Credly: credly.com/badges/a06035dd-7807-4182-8dcf-40117b003f98' },
  { id: 'method', tags: 'methodology approach process how does he work agile scrum waterfall hybrid kanban sprints delivery style manage projects',
    a: 'Hamza runs hybrid delivery: a predictive plan for contracts, budgets and milestones, with two-week sprints inside it. Clients see a working build every fortnight, risks are reviewed weekly, and every dependency has a named owner. That approach is how he delivered 6+ enterprise launches early and under budget.' },
  { id: 'tools_pm', tags: 'jira confluence tools trello asana ms project tracking reporting',
    a: 'For delivery Hamza works with Jira and Scrum, risk and budget tracking (CapEx / OpEx), stakeholder reporting, and vendor and contract management.' },
  { id: 'risk', tags: 'risk budget scope change control stakeholder communication reporting governance',
    a: 'Hamza manages scope, risk and budget explicitly: scope frozen per release, a weekly risk review with clear responses, earned-value style tracking, and short written updates for stakeholders, so nobody is surprised.' },

  // ------------------------------------------------------------------- AI
  { id: 'ai', tags: 'ai artificial intelligence llm gpt genai generative machine learning ml agents agentic',
    a: 'AI is central to Hamza\'s recent work: MCP-based chatbots on OpenAI and Anthropic Claude, LangChain pipelines for resume tailoring and job-fit scoring, generated content with Gemini and Replicate, and AI agents and automation running in production at Zainlee.' },
  { id: 'mcp', tags: 'mcp model context protocol tools tool servers',
    a: 'Hamza builds with the Model Context Protocol: his chatbot platform exposes booking, CRM and knowledge-base tools through MCP servers, so the same tools work with OpenAI and Claude models, and every tool call is logged, scoped and testable.' },
  { id: 'langchain', tags: 'langchain prompt chains rag retrieval embeddings vector',
    a: 'Hamza uses LangChain with OpenAI for prompt chains, for example resume tailoring and job-to-profile fit scoring in Job Hunter AI, running on FastAPI with Celery and Redis queues.' },

  // --------------------------------------------------------------- projects
  { id: 'projects', tags: 'projects portfolio work examples built case studies products delivered showcase',
    a: 'Highlights of Hamza\'s work: Like Home (property-management SaaS live in Dubai), an NLP chatbot platform with MCP, Job Hunter AI, GuestFlow (open-source, .NET 8 on Azure), enterprise IT at Zainlee, and 40+ client web platforms. Which one would you like to hear about?' },
  { id: 'likehome', tags: 'like home likehome property management real estate saas tenants rent landlord dubai',
    a: 'Like Home is a property-management SaaS live in Dubai that Hamza led at Zainlee: Property Management and Finance web apps plus Agents and Owners mobile apps on Google Play and the App Store, on Parse Server (Node.js), React 18, Vite and Tailwind, with bilingual English/Arabic financial reports, Python OCR document scanning and automated contract PDFs.' },
  { id: 'chatbot', tags: 'chatbot chat bot nlp whatsapp telegram instagram messenger conversational social autopilot',
    a: 'Hamza delivered an NLP chatbot SaaS for WhatsApp, Telegram, Instagram and Messenger on Node.js and Express, with an MCP-based AI chat module on OpenAI and Claude, a social-media autopilot (scheduled, generated content via Gemini and Replicate), Stripe subscriptions and Socket.io notifications.' },
  { id: 'jobhunter', tags: 'job hunter jobhunter ai job application resume tailoring automation aihawk',
    a: 'Job Hunter AI is Hamza\'s own AI job-application SaaS, in progress: it tailors resumes per job with LLMs, scores job-to-profile fit and automates applications, built with LangChain, OpenAI, FastAPI, Celery, Redis, Selenium and a React front end.' },
  { id: 'guestflow', tags: 'guestflow hotel guest requests rooms availability open source github dotnet azure terraform',
    a: 'GuestFlow is Hamza\'s open-source hotel system: front-desk teams log guest requests and track live room availability. It\'s built on .NET 8 / C#, React + TypeScript, SQL Server and Redis, deployed with Terraform on Azure Container Apps, with xUnit, Playwright and k6 tests and GitHub Actions CI/CD. Code: github.com/HamzaMuhammad867/guestflow' },
  { id: 'it', tags: 'enterprise it infrastructure security networks microsoft 365 zoho sophos dr bcp helpdesk itsm cio',
    a: 'At Zainlee Hamza also ran enterprise IT: the IT roadmap with business cases and ROI, Zoho CRM / Books / Desk, Microsoft 365 identity and access, networks, firewalls and VPN across branches, PBX/VoIP, security policies and incident response, backup, DR and BCP, helpdesk SLAs and the IT budget.' },
  { id: 'clients', tags: 'clients client websites web platforms industries customers international uae',
    a: 'Between 2019 and 2023 Hamza delivered 40+ web platforms for UAE and international clients, owning client communication, timelines and post-launch support, and delivering 25% faster than before.' },

  // ------------------------------------------------------------------ stack
  { id: 'stack', tags: 'stack skills technologies tech languages frameworks tools programming expertise',
    a: 'Hamza\'s stack: Node.js/Express, TypeScript, React/Next.js, Python/FastAPI, .NET 8/C#, PostgreSQL, MySQL, SQL Server, MongoDB and Redis, Docker, Terraform, Azure and AWS, plus AI with OpenAI, Claude, Gemini, LangChain and MCP. On the delivery side: PMP®, Scrum, Jira, budgets and stakeholder management.' },
  { id: 'react', tags: 'frontend front-end react next nextjs vue vuejs angular redux tailwind material ui javascript typescript css html',
    a: 'On the front end Hamza works in React and Next.js, plus Vue.js, with TypeScript, Redux Toolkit, Tailwind CSS, Material UI and Vite.' },
  { id: 'node', tags: 'backend back-end node nodejs express api rest webhooks socket python fastapi django flask dotnet .net c# csharp java laravel php microservices oauth parse',
    a: 'On the back end Hamza builds with Node.js and Express (REST APIs, webhooks, Socket.io, JWT/Passport), Python and FastAPI (SQLAlchemy, Celery, Redis queues), and .NET 8 / C# (minimal APIs, EF Core, xUnit), plus Laravel (PHP), Parse Server, microservices, OAuth 2.0 and webhooks.' },
  { id: 'cloud', tags: 'cloud devops azure aws gcp docker kubernetes terraform ci cd github actions nginx vercel deployment infrastructure',
    a: 'For cloud and DevOps Hamza uses Azure (Container Apps, Monitor) and AWS, Vercel, Linux VPS and Nginx, with Docker, Terraform and GitHub Actions CI/CD.' },
  { id: 'data', tags: 'database databases sql postgres postgresql mysql sql server mongodb redis data',
    a: 'Hamza works with PostgreSQL, MySQL, SQL Server, MongoDB and Redis (caching and queues).' },
  { id: 'mobile', tags: 'mobile app apps ios android react native flutter play store app store',
    a: 'Hamza led the Like Home Agents and Owners mobile apps, published on Google Play and the App Store, alongside the web platform they share a Parse Server backend with.' },

  // ------------------------------------------------------------- background
  { id: 'edu', tags: 'education degree university college study studied bsc bachelor qualification uet',
    a: 'Hamza holds a B.Sc. in Information Technology from the University of Engineering & Technology, Pakistan (2015–2019).' },
  { id: 'lang', tags: 'languages speak english urdu arabic hindi communication',
    a: 'Hamza works in English and also speaks Urdu.' },
  { id: 'person', tags: 'personality kind of person like as a person character values culture team player soft skills age old married family',
    a: 'People who work with Hamza describe calm, organised delivery: he plans carefully, communicates early and plainly, and stays hands-on. He bridges engineers and business stakeholders, and still enjoys writing code himself.' },
  { id: 'hobby', tags: 'hobbies hobby free time weekends fun interests passion outside work',
    a: 'Outside client work Hamza keeps building: his own products like Job Hunter AI and the open-source GuestFlow, and he follows what\'s new in AI agents and MCP. He genuinely enjoys shipping things.' },
  { id: 'industries', tags: 'industries domains sectors real estate hospitality hotel education saas fintech retail',
    a: 'Hamza has delivered across banking and fintech (Teresol, payment modules), real estate and property management (Like Home), hospitality (GuestFlow), education (Army Burn Hall College), customer engagement and social media (the chatbot platform), recruitment tech (Job Hunter AI) and enterprise IT, plus 40+ client web platforms.' },

  // ---------------------------------------------------------------- contact
  { id: 'contact', tags: 'contact email reach phone number linkedin github get in touch message him',
    a: 'You can reach Hamza at hamzamuhammad867@gmail.com, on LinkedIn (linkedin.com/in/mhamza867) or GitHub (github.com/HamzaMuhammad867). I\'ve also got your details from the start of this chat, so he can come back to you directly.' },
  { id: 'cv', tags: 'cv resume curriculum vitae download pdf send copy',
    a: 'Of course! You can download Hamza\'s CV here: hamzajamil-pmp.vercel.app/public/Hamza_Jamil_CV.pdf (there\'s also a "CV" button in the menu at the top of the page).' },
  { id: 'banking', tags: 'banking bank fintech financial finance payments payment fintech domain industry experience',
    a: 'Hamza has banking and fintech experience: at Teresol he delivered enterprise banking software (data-heavy financial-services systems on REST APIs), and his SaaS work includes fintech payment modules, Stripe subscriptions and finance workflows such as rent schedules, payments, collections, wallets and payouts in Like Home.' },
  { id: 'visa', tags: 'visa work permit sponsorship sponsor residence legal right to work uae employment visa',
    a: 'Hamza holds a valid UAE employment visa, is based in Dubai and can join immediately.' },
  { id: 'hire', tags: 'hire hiring recruit recruiting role position vacancy opening job offer interview opportunity work with him project for us proposal quote collaborate',
    a: 'That\'s great to hear. Tell me a little about the role or project (title, scope and timeline) and I\'ll make sure Hamza gets it along with your contact details. He usually replies within a day.' },
];
