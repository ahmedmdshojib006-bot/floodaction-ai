export const DEFAULT_DOCS_STATE = {
  meta: {
    title: 'FloodAction AI',
    subtitle: 'AI-Powered Flood Rescue Dispatch, Multilingual SOS Parsing & Sub-500ms Boat Routing System',
    version: '2.0.0',
    lastPublishedAt: '2026-12-14T15:50:00Z',
    repoUrl: 'https://github.com/ahmedmdshojib006-bot/floodaction-ai',
    liveAppUrl: 'https://glistening-llama-c79fde.netlify.app',
    backendApiUrl: 'https://floodaction-ai-backend.onrender.com',
    telegramBotHandle: '@flood_action_test_bot'
  },
  accessControl: {
    // Active public judging window by default for Dec 2026 AI Builders Congress Grand Finale;
    // Admin Panel also supports instant ON/OFF toggle and June 10-14 / custom date-time scheduling.
    visibilityMode: 'scheduled',
    startAt: '2026-12-14T00:00',
    endAt: '2026-12-31T23:59',
    scheduleLabel: 'AI Builders Congress 2026 Grand Finale Window'
  },
  team: {
    teamName: 'Error 403',
    track: 'AI Builders Congress 2026 • ClimateSphere AI Finalist',
    members: [
      {
        id: 'member-1',
        name: 'Md Abu Yusuf',
        role: 'Team Lead • Full-Stack & AI Architecture',
        email: 'ahmedmdshojib006@gmail.com',
        avatarUrl: '',
        bio: 'Architected the FastAPI + WebSocket backend, Telegram SOS pipeline, CVRP dispatcher, and React Tactical UI.'
      },
      {
        id: 'member-2',
        name: 'Md. Adib Mahnun',
        role: 'ML Hydrology & Simulation Validation',
        email: 'adib241-15-600@diu.edu.bd',
        avatarUrl: '',
        bio: 'Contributed to hydrological risk modeling, comparative CVRP benchmark verification, and testing.'
      },
      {
        id: 'member-3',
        name: 'Mahfuzur Rahman Evan',
        role: 'Geo-Spatial UX, Field Data & Presentation',
        email: 'rahman241-35-297@diu.edu.bd',
        avatarUrl: '',
        bio: 'Designed geo-spatial triage workflows, disaster coordinate mapping, and final presentation assets.'
      },
      {
        id: 'member-4',
        name: 'Anik Paul',
        role: 'Frontend Engineering & Product Systems',
        email: 'anik241-35-041@diu.edu.bd',
        avatarUrl: '',
        bio: 'Built interactive dashboard views, responsive triage interfaces, and live documentation UX.'
      },
      {
        id: 'member-5',
        name: 'AL KAFI RONY',
        role: 'Backend Integration & System QA',
        email: '',
        avatarUrl: '',
        bio: 'Supported disaster data structuring, end-to-end validation checks, and deployment verification.'
      },
      {
        id: 'member-6',
        name: 'Abdulganiyyu Muhammad Tukur',
        role: 'AI Research, Strategy & Documentation',
        email: 'abdulganiyyumuhammadtukur87@gmail.com',
        avatarUrl: '',
        bio: 'Contributed to AI triage evaluation, technical whitepaper synthesis, and compliance mapping.'
      }
    ]
  },
  diagrams: {
    architectureTitle: 'System Architecture: UI -> FastAPI / WS -> AI & CVRP Engines -> Persistence',
    architectureNodes: [
      { id: 'ui', layer: 'Client Layer', title: 'React 19 + Leaflet UI (Netlify)', detail: 'SOS Map, Dispatch Room, AI Lab, Logistics, Audit, /docs' },
      { id: 'api', layer: 'API & Realtime Bridge', title: 'FastAPI + WebSocket (Render)', detail: '/api/sos, /api/risk, /api/docs, /ws/live-feed, Telegram Poller' },
      { id: 'services', layer: 'AI & Optimization Layer', title: 'Gemini + RF + CVRP + Dijkstra', detail: 'Bangla/Banglish Parser, Hydrological RF, Sub-500ms Rerouter' },
      { id: 'db', layer: 'Persistence & Edge Cache', title: 'SQLite Async + LocalStorage', detail: 'sos_reports, flood_zones, docs_states + offline browser fallback' }
    ],
    dataFlowSteps: [
      { step: '01 Input', title: 'Unstructured Citizen SOS', detail: 'Telegram Bot (@flood_action_test_bot) or Web Bar in Bangla, Banglish, or English (with or without GPS).' },
      { step: '02 Parse & Enrich', title: 'Multilingual AI Extractor', detail: 'Gemini 2.5 Flash + deterministic Bangladesh upazila/district gazetteer outputs location, headcount, needs, severity.' },
      { step: '03 Optimize', title: 'Urgency + CVRP + Dijkstra', detail: 'Computes composite urgency score, plans multi-trip constrained boat schedules, and reroutes blocked channels.' },
      { step: '04 Deliver', title: 'Live WebSocket + Bot Reply', detail: 'Broadcasts incident pin to Leaflet Crisis Map in real time and sends structured Bengali/English receipt on Telegram.' },
      { step: '05 Audit', title: 'Manifest & Feedback Loop', detail: 'Logs operational trails aligned with ISO 22301 & UN OCHA clusters; marks SOS Boat Sent / Safe across clients.' }
    ]
  },
  pitchDeck: [
    {
      id: 'problem',
      title: 'Problem',
      headline: 'Zero-GPS distress chaos meets blind manual boat dispatch.',
      body: 'During flash floods across Feni, Noakhali, Comilla, and Sylhet, thousands of SOS calls arrive in colloquial Bangla, Banglish, and English without GPS pins. Control rooms track requests on ad-hoc sheets and dispatch boats by guesswork—wasting precious hours while high-risk medical and vulnerable cases wait.',
      bullets: [
        'Unstructured Bangla & phonetic Banglish messages break rigid forms.',
        'Nearest-boat / first-come dispatch ignores boat seat limits, shelter beds, and blocked waterways.'
      ]
    },
    {
      id: 'solution',
      title: 'Solution',
      headline: 'End-to-end multilingual SOS triage + constrained rescue boat CVRP.',
      body: 'FloodAction AI ingests unstructured Telegram & Web SOS messages, extracts verified Bangladesh upazila coordinates and severity (1–5), feeds an explainable multi-criteria Urgency Engine, and generates multi-trip boat routes with sub-500ms dynamic channel rerouting.',
      bullets: [
        'Works over live Telegram Bot (@flood_action_test_bot) and browser WebSocket sync.',
        'Degrades gracefully into Edge Offline fallback if internet drops.'
      ]
    },
    {
      id: 'why-now',
      title: 'Why Now',
      headline: 'Severe climate-driven monsoon surges demand real-time AI dispatch.',
      body: 'Recent unprecedented eastern and northeastern Bangladesh floods demonstrated that communication chaos—not only boat scarcity—bottlenecks early evacuation. Lightweight LLM parsing paired with browser-speed graph routing now runs reliably on commodity hardware and free/low-cost cloud infrastructure.',
      bullets: [
        'Ubiquitous smartphone messaging (Telegram/Web) already reaches affected citizens.',
        'Fast hybrid parsing + deterministic heuristics ensure resilience even without cloud LLM quotas.'
      ]
    },
    {
      id: 'product-demo',
      title: 'Product Demo',
      headline: 'Five guided tactical modules + live cloud Telegram bridge.',
      body: 'Operators land on 1. SOS Map with Today (Latest) filtering and instant Show on map zoom, switch to 2. Dispatch Room to compute CVRP multi-trip boat missions, validate performance in 3. AI Lab, manage capacity in 4. Boats & Shelters, and export manifests in 5. Audit Report.',
      bullets: [
        'Live Demo Bot: @flood_action_test_bot',
        'Live Production App: https://glistening-llama-c79fde.netlify.app'
      ]
    },
    {
      id: 'market',
      title: 'Market Opportunity',
      headline: 'Focused wedge in Bangladesh flood-prone upazilas, scaling regionally.',
      body: 'Initial focus covers high-frequency flood districts across Bangladesh (Feni, Noakhali, Comilla, Sylhet, Sunamganj, Kurigram) serving District Disaster Management Committees, volunteer marine squads, and humanitarian clusters, before expanding across South Asian river-delta municipalities.',
      bullets: [
        'Primary Wedge: 60+ flood-vulnerable upazila emergency control rooms.',
        'Regional Expansion: NGO & UN cluster coordination agencies across deltaic South Asia.'
      ]
    },
    {
      id: 'business-model',
      title: 'Business Model',
      headline: 'Public-sector SaaS + humanitarian cluster deployment licensing.',
      body: 'FloodAction AI adopts an open civic core with tiered institutional SaaS licensing for government disaster command centers, NGO consortium deployments, and telecom/LoRa gateway add-ons—keeping citizen SOS reporting 100% free.',
      bullets: [
        'Tier 1: Open Community & Volunteer Dispatch Core (Free for citizens).',
        'Tier 2: District Command SaaS + Custom Telemetry Connectors & Training.',
        'Tier 3: NGO / INGO Multi-District Operations & Offline Edge Nodes.'
      ]
    },
    {
      id: 'traction',
      title: 'Traction',
      headline: 'Selected Finalist at AI Builders Congress 2026 (ClimateSphere AI).',
      body: 'Built and deployed end-to-end by Team ERROR 403—running live cloud backend on Render with integrated Telegram Bot polling, React + Leaflet WebSocket UI on Netlify, automated parser evaluation tests, and transparent simulation benchmarking.',
      bullets: [
        'Grand Finalist — AI Builders Congress 2026 (26 Dec, DIU Ashulia Campus).',
        'Full cloud stack live across Netlify (Frontend) and Render (FastAPI + Bot).'
      ]
    },
    {
      id: 'competition',
      title: 'Competition',
      headline: 'Bridging generic chat groups and heavy GIS dashboards.',
      body: 'Conventional disaster response relies on fragmented WhatsApp/Telegram threads or static post-disaster maps. FloodAction AI uniquely fuses multilingual SOS parsing directly into capacity-constrained rescue boat scheduling and real-time rerouting.',
      bullets: [
        'WhatsApp/Manual Sheets: No structured urgency ranking or geo-clustering.',
        'Generic GIS Maps: Passive markers only—no CVRP multi-trip boat optimizer.'
      ]
    },
    {
      id: 'advantage',
      title: 'Unique Advantage',
      headline: 'Banglish-first parser + capacity-aware boat math + sub-500ms reroute.',
      body: 'Engineered specifically for Bangladesh delta hydrology: understands phonetic local names ("Laksham", "Parshuram", "nouka lagbe"), explicitly respects boat seats and shelter capacities across multiple trips, and separates simulation evidence transparently from field trials.',
      bullets: [
        'Colloquial Bangla, Banglish & English gazetteer with coordinates across districts.',
        'Edge Ready offline triage engine in browser.'
      ]
    },
    {
      id: 'gtm',
      title: 'Go-To-Market',
      headline: 'Pilot with university rescue volunteers and Upazila disaster cells.',
      body: 'Launch initial field exercises with volunteer boat networks and campus climate clubs via zero-install Telegram & mobile web links, then formalize Upazila Disaster Management Committee (UzDMC) tabletop drills ahead of peak monsoon.',
      bullets: [
        'Phase 1: Volunteer responder drills in Feni/Noakhali/Sylhet.',
        'Phase 2: Municipal control room integration & SMS/LoRa fallback.'
      ]
    },
    {
      id: 'team-slide',
      title: 'Team',
      headline: 'Team ERROR 403 — Builders uniting AI systems & local flood context.',
      body: 'Built cleanly from engineering fundamentals for speed, reliability, and honest evaluation. See the dedicated Team ERROR 403 showcase grid directly below for member roles, photos, and direct contact details.',
      bullets: [
        'Primary Contact: ahmedmdshojib006@gmail.com',
        'Full Team Showcase Grid included immediately below.'
      ]
    },
    {
      id: 'vision',
      title: 'Vision',
      headline: 'No life lost to delayed dispatch in climate-induced floods.',
      body: 'Our mission is to transform every distressed phone message into an instant, optimized rescue route—turning flood chaos into coordinated survival across Bangladesh and vulnerable river deltas worldwide.',
      bullets: [
        'Zero blind dispatch.',
        'Sub-second adaptive routing across changing floodwaters.'
      ]
    }
  ],
  sections: [
    {
      id: 'product-overview',
      badge: 'B',
      title: 'Product Overview',
      summary: 'FloodAction AI is an AI-powered Rescue Dispatch and Constrained Route Optimization System built for emergency flood operations.',
      bullets: [
        'Target Users: Disaster control room commanders, volunteer rescue boat captains, humanitarian WASH/Health coordinators, and trapped citizens.',
        'Core Use Cases: Zero-GPS multilingual SOS intake, live map pinning & Today filtering, multi-trip constrained boat scheduling (CVRP), blocked-channel dynamic rerouting, and audit reporting.'
      ]
    },
    {
      id: 'feature-matrix',
      badge: 'C',
      title: 'Feature Matrix',
      summary: 'Live operational capability status synced alongside the active deployment environment.',
      bullets: [
        'LIVE — Multilingual Telegram Bot (@flood_action_test_bot) & Web SOS triage with Show on Map & Today (Latest) filter.',
        'LIVE — Capacity-Constrained Multi-Trip Boat Optimizer (CVRP) + Shelter Bed & Boat Fleet Logistics.',
        'LIVE — Interactive Dijkstra Shortest-Path Sub-500ms Dynamic Channel Rerouting & 100x Stress Profiler.',
        'LIVE — Edge Offline Fallback Engine (browser cache + heuristic parser + routing when backend drops).',
        'PLANNED — SMS Gateway & LoRa Mesh hardware bridge for complete cellular blackout resilience.'
      ]
    },
    {
      id: 'architecture',
      badge: 'D',
      title: 'Architecture Diagram',
      summary: 'Four-tier modular architecture uniting Netlify React SPA, Render FastAPI + WebSocket + Telegram runtime, AI/CVRP engines, and SQLite async storage.',
      bullets: [
        'Frontend lazily loads /docs so operational triage stays snappy.',
        'Telegram polling runs asynchronously inside FastAPI lifespan when deployed on Render.'
      ]
    },
    {
      id: 'data-flow',
      badge: 'E',
      title: 'Data Flow Diagram',
      summary: 'Real-time signal pipeline from noisy citizen text to verified rescue mission execution and audit logging.',
      bullets: [
        'Input -> Parsing (Gemini 2.5 Flash + Gazetteer) -> Hydrological RF Risk -> CVRP Route Plan -> WebSocket Broadcast -> Status Feedback Loop.'
      ]
    },
    {
      id: 'tech-stack',
      badge: 'F',
      title: 'Technology Stack',
      summary: 'Verified production stack directly powering FloodAction AI v2.0.',
      bullets: [
        'Frontend: React 19.3, Vite 8.3, Tailwind CSS 4.3, Leaflet 1.9 + React-Leaflet 5.0, Lucide Icons, Canvas Confetti.',
        'Backend: Python 3.12.7, FastAPI, Uvicorn, SQLAlchemy Async + aiosqlite (SQLite), Pydantic, python-telegram-bot >= 20.0.',
        'AI & ML: Google GenAI (gemini-2.5-flash) with deterministic NLP-Heuristic parser fallback; Scikit-Learn RandomForest Hydrological Pipeline; Client/Server CVRP & Dijkstra.',
        'Infrastructure: Netlify (Frontend Static SPA + Edge CDN), Render Web Service (FastAPI + Telegram Poller), GitHub CI/CD.'
      ]
    },
    {
      id: 'api-docs',
      badge: 'G',
      title: 'API Documentation',
      summary: 'Live REST & WebSocket surface exposed by the FastAPI backend (interactive Swagger available at /docs on the backend host).',
      bullets: [
        'GET /api/health — System health check returning DB, parser, risk model, and WebSocket status.',
        'GET /api/sos/list?limit=100 — Filtered SOS reports ordered newest-first (filters: severity_score, priority_level, district, status).',
        'POST /api/sos/submit & POST /api/sos/parse — Parse natural-language Bangla/Banglish/English SOS, persist to SQLite, broadcast NEW_SOS_REPORT via WS.',
        'PATCH /api/sos/{report_id}/status — Update status (PENDING -> DISPATCHED -> RESOLVED) and emit SOS_STATUS_UPDATED.',
        'GET /api/sos/stats — Real-time counts (pending, dispatched, resolved, critical, total_people_at_risk).',
        'GET /api/risk/zones, POST /api/risk/predict, POST /api/risk/recalculate — Hydrological RF flood prediction & zone scoring.',
        'POST /api/webhook/telegram & WS /ws/live-feed — Telegram ingestion and bidirectional real-time event stream.',
        'GET/PUT /api/docs/state & POST /api/docs/verify-admin — Persisted /docs configuration, schedule, and PIN-protected admin updates.'
      ]
    },
    {
      id: 'data-layer',
      badge: 'H',
      title: 'Data Layer',
      summary: 'Hybrid SQLite persistence paired with local offline browser resilience.',
      bullets: [
        'sos_reports table: Stores raw_message, source (WEB/TELEGRAM), sender_info, extracted location/district, people_count, critical_needs JSON, severity 1–5, lat/lng, status, UTC timestamps.',
        'flood_zones table: Monitored Bangladesh delta stations with rainfall_48h_mm, river_water_level_m, elevation_m, threshold, and ML flood risk scores.',
        'docs_states table: Stores published/draft JSON and revision history for /docs governance.',
        'Privacy & Hygiene: No citizen national ID or financial PII collected; coordinates resolve to public/landmark upazila level when exact GPS is absent.'
      ]
    },
    {
      id: 'ai-layer',
      badge: 'I',
      title: 'AI Layer & Optimization Math',
      summary: 'Four coordinated intelligence engines designed for explainability and bounded latency.',
      bullets: [
        'Multilingual SOS Parser: Combines Gemini structured extraction with deterministic Bangla/Banglish phonetic gazetteer & keyword rules (location, headcount, boat/medical/water/food/shelter needs).',
        'Hydrological ML Risk Model: Scikit-Learn RandomForest pipeline scoring inundation risk from 48h rainfall, river level vs danger threshold, and ground elevation.',
        'Multi-Criteria Urgency Formula: Default weighted sum 0.35*(Water Rise) + 0.25*(Vulnerable %) + 0.25*(Food Depletion) + 0.15*(Medical Emergency), customizable live in 3. AI Lab.',
        'Constrained Boat CVRP + Dijkstra Rerouter: Computes multi-trip capacity-respecting pickup/drop-off schedules and dynamically reroutes around blocked waterways within a <500ms budget.'
      ]
    },
    {
      id: 'roadmap',
      badge: 'J',
      title: 'Product Roadmap',
      summary: 'Structured progression from Congress Finalist prototype to field-tested municipal deployment.',
      bullets: [
        'Short Term (0–3 Months): AI Builders Congress 2026 Grand Finale showcase, multi-boat live tabletop validation with volunteer groups, persisted cloud Postgres upgrade.',
        'Mid Term (3–9 Months): SMS/USSD fallback gateway, WhatsApp Cloud API adapter, dynamic boat GPS crew companion mode.',
        'Long Term (9–18 Months): Hardware LoRa mesh node relay support and integration with Upazila Disaster Management & FFWC hydrological telemetry.'
      ]
    },
    {
      id: 'performance',
      badge: 'K',
      title: 'Performance & Scalability',
      summary: 'Measured optimization speed and client-side resiliency architecture.',
      bullets: [
        'Routing Latency: In-browser 100x stress profiler measures Dijkstra shortest-path and full CVRP rerouting directly in 3. AI Lab under the <500ms operational budget.',
        'Simulation Disclosure: Comparative heuristics metrics (CVRP vs Greedy Distance vs FCFS) represent controlled Feni–Sylhet delta simulation benchmarks, clearly distinguished from live field outcomes.',
        'Code-Splitting & Edge Caching: /docs is lazy-loaded via React.lazy so core dispatch views load rapidly; free-tier cloud spin-down is mitigated via /api/health wake-up and client Edge Offline fallback.'
      ]
    },
    {
      id: 'security',
      badge: 'L',
      title: 'Security & Governance',
      summary: 'Practical role separation, secret isolation, and compliance alignment.',
      bullets: [
        'Access Control: Public Viewer role vs PIN-protected Super Admin editing & visibility scheduling (default admin passcode controllable via DOCS_ADMIN_PIN env var).',
        'Credential Hygiene: TELEGRAM_BOT_TOKEN and GEMINI_API_KEY isolated in server environment variables; never exposed in client bundles.',
        'Standards Alignment: Operational audit trails structurally aligned with ISO 22301 continuity principles and UN OCHA humanitarian cluster taxonomy (architecture alignment; not third-party certified).'
      ]
    },
    {
      id: 'analytics',
      badge: 'M',
      title: 'Live System Analytics',
      summary: 'Real-time operational telemetry mirrored directly from the application state.',
      bullets: [
        'Live counters directly reflect active WebSocket stream state, pending/dispatched/resolved SOS reports, affected headcounts, fleet boats, and shelter capacity.'
      ]
    },
    {
      id: 'contributors',
      badge: 'N',
      title: 'Team & Contributors',
      summary: 'Maintained by Team ERROR 403 for AI Builders Congress 2026.',
      bullets: [
        'Repository: https://github.com/ahmedmdshojib006-bot/floodaction-ai',
        'See the interactive Team ERROR 403 Grid in the Pitch Deck above to inspect roles or add/update teammate portraits and emails.'
      ]
    },
    {
      id: 'changelog',
      badge: 'O',
      title: 'Changelog',
      summary: 'Verified engineering release timeline.',
      bullets: [
        'v2.0.0 (Dec 14, 2026) — Added live /docs YC-style Pitch Deck + Technical Whitepaper with ON/OFF/Schedule access control, Team Showcase, Admin WYSIWYG Editor & Markdown/PDF export.',
        'v1.8.0 (Dec 13, 2026) — Cloud deployment via Render Blueprint (unified FastAPI + Telegram Bot) and Netlify dynamic wss:// bridge.',
        'v1.6.0 (Dec 13, 2026) — Interactive card-to-map Show on map focus zoom & Today (Latest) triage filtering with Bangladesh coordinate expansion.',
        'v1.5.0 (Dec 2026) — Added 3. AI Lab simulation vs real-world transparency banner, 100x reroute stress profiler, and honest ISO/UN OCHA audit labeling.',
        'v1.0.0 (Nov 2026) — Initial release of FloodAction AI triage map, Telegram SOS bot, and multi-trip CVRP dispatch room.'
      ]
    }
  ]
};
