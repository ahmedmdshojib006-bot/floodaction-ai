# 🌊 FloodAction AI — AI-Powered Rescue Dispatch & Fleet Optimization System

> **AI-Powered Constrained Rescue Fleet Routing (CVRP), Multilingual Citizen SOS Parser, ML Flood Risk Early Warning & Automated Telegram Bot**  
> *Developed for ClimateSphere AI "Climate Shield" Challenge & AI Builder Congress 2026*

---

## 📌 Executive Summary & Core Focus

**Core Scope:** FloodAction AI is primarily an **AI-Powered Tactical Rescue Dispatch & Fleet Optimization System**, paired with an edge-resilient citizen SOS intake layer for catastrophic flash floods in Bangladesh (Feni, Sylhet, Noakhali, Comilla).

During acute monsoon flash floods, rescue coordination faces three bottlenecks:
1. **Unstructured Cry for Help:** Trapped citizens send emergency messages in unstructured Bangla, Banglish, or English across messaging apps without GPS coordinates.
2. **Sub-optimal Rescue Dispatch:** Rescue boats are dispatched via intuition (Greedy Nearest-First or First-Come-First-Serve), leaving high-urgency infant/elderly clusters stranded and overloading shelters.
3. **Dynamic River Hazards:** Collapsing bridges and submerged levee channels strand boats mid-rescue without fast route recalculation.

**FloodAction AI** turns unformatted distress calls into constraint-safe evacuation sortie schedules:
- **Capacitated Vehicle Routing Problem (CVRP) AI Engine** with measured sub-millisecond compute and `<500ms` end-to-end dynamic rerouting upon bridge/waterway collapse.
- **Multilingual LLM/NLP SOS Parser** (Gemini API + deterministic phonetic alias engine) mapping GPS-less text onto Bangladesh Water Development Board (BWDB) coordinates.
- **Machine Learning Flood Risk Prediction** (Random Forest hydrological model for upstream rainfall, river levels, and inundation horizon forecasting).
- **Tactical War Room, Explainable AI Urgency Lab (Live Simulation Benchmarks) & ISO 22301-Aligned Audit Trail**.

---

## 🏛️ System Architecture

```
                                  [ Citizens / Field Victims ]
                                                │
                          ┌─────────────────────┴─────────────────────┐
                          ▼                                           ▼
                 [ Telegram SOS Bot ]                       [ Web SOS Quick Bar ]
                 (@FloodAction_Bot)                        (PublicSOSForm.jsx)
                          │                                           │
                          └─────────────────────┬─────────────────────┘
                                                ▼
                                   [ POST /api/sos/parse ]
                                                │
                                                ▼
                          ┌───────────────────────────────────────────┐
                          │   LLM & NLP Multilingual Parser Engine   │
                          │  (Gemini-2.5-Flash / Phonetic Heuristics) │
                          └─────────────────────┬─────────────────────┘
                                                │
             ┌──────────────────────────────────┴──────────────────────────────────┐
             ▼                                                                     ▼
[ Local SQLite DB (Async) ]                                        [ WebSocket Server (/ws/live-feed) ]
(SOS Reports, Incident Logs)                                        (Zero-latency broadcast to clients)
             │                                                                     │
             └──────────────────────────────────┬──────────────────────────────────┘
                                                ▼
                                [ React + Vite Tactical Deck ]
   ┌──────────────────────┬──────────────────────┬──────────────────────┬──────────────────────┐
   ▼                      ▼                      ▼                      ▼                      ▼
Crisis & SOS Map    Tactical War Room     AI Urgency Lab       Fleet Logistics      Manifest & Audit
 (React Leaflet)    (River Graph CVRP)    (0-100 XAI Math)   (Fuel & Shelter Beds)  (ISO 22301 Reports)
```

---

## 🚀 Key Modules & Pages

### 1. 🚨 Crisis Map & SOS Triage (`CrisisTriagePage.jsx`)
- Interactive **Leaflet & Satellite Basemap** (Free Esri World Imagery + Boundaries/Places overlay) with no external API key dependencies.
- Severity color-coded markers (Level 5 Red / Critical, Level 4 Orange, Level 3 Yellow, Level 1-2 Blue).
- Real-time WebSocket feed that pushes newly parsed reports instantly to the triage queue.

### 2. 🗺️ Tactical War Room (`WarRoomPage.jsx`)
- Topological River Delta Graph (`8 nodes, 14 bidirectional river channels`) connecting Base Station, Shelters (`S1`, `S2`), and Villages (`V1` Parshuram, `V2` Companiganj, `V3` Fulgazi, `V4` Gowainghat, `V5` Chhagalnaiya).
- **CVRP Multi-Trip Dispatch Optimizer**: Computes mathematically optimal vessel allocation under boat capacity, speed, and shelter headroom constraints using continuous vessel timelines.
- **Dynamic Rerouting Engine (`<500ms` Budget)**: Live-timed via `performance.now()` (~`0.18ms` avg / `p95 <0.5ms` CVRP solve on V8 JS Engine; `<50ms` end-to-end UI update) whenever bridges collapse or channels block.
- **Autonomous Fleet Simulation**: Real-time canvas playback of rescue vessels picking up civilians and delivering them to shelters.

### 3. 🧪 AI Urgency Lab & Explainer (`AiLabPage.jsx`)
- **Explainable AI (XAI)** mathematical formulation:
  $$\text{Urgency}(V_i) = w_1 \cdot \hat{W}_i + w_2 \cdot \hat{V}_i + w_3 \cdot \hat{F}_i + w_4 \cdot \hat{M}_i$$
  *(Where $W$ = Water rise rate, $V$ = Vulnerable population %, $F$ = Food depletion, $M$ = Medical emergency).*
- **Sensitivity Sandbox**: Live interactive sliders to adjust weights in real-time with automatic re-normalization and feature contribution stacks.
- **Live Simulation-Based Comparative Benchmark**: Runs `FloodAction CVRP`, `Greedy Distance-Only`, and `First-Come First-Serve (FCFS)` side-by-side live in the browser (`src/utils/benchmarkEngine.js`) — clearly separated from live field telemetry:
  - *Permanent Shelter Constraint (33 available beds out of 73 marooned)*: CVRP rescues **100.0% (`33/33`)** of high-risk civilians before critical surge windows (`89 min`, `68.2 km`), vs Greedy **54.5% (`18/33`)** and FCFS **0.0% (`0/33`, `140 min`, `114.4 km`)**.
  - *Expanded Staging Capacity (73 total beds)*: CVRP reaches **100.0% (`73/73`)** within node critical surge windows vs Greedy **69.9% (`51/73`)** and FCFS **54.8% (`40/73`)**.

### 4. ⚓ Fleet & Safe Haven Logistics (`LogisticsPage.jsx`)
- Vessel telemetry (`Boat 1` & `Boat 2`): Evacuation capacity (`10` and `6` pax), cruising speed (`25` and `35 km/h`), hull integrity, and marine fuel reserve controls.
- Safe Haven Shelter saturation control (`Feni Pilot High School`, `Sylhet Govt. College`): Elevation, bed saturation %, food supply days, and on-demand relief tent deployment (+10 beds).

### 5. 📜 Manifest & Audit Reports (`AuditPage.jsx`)
- **ISO 22301-Aligned Operational Audit Trail & UN OCHA Cluster Mapping**: Generates immutable ISO-8601 dispatch logs, manual override records, and humanitarian need categories (`WASH`, `Shelter/Food`, `Health/Medical`). *(Workflow-aligned for governance auditability; not externally third-party certified.)*
- Live-measured rerouting telemetry display (`performance.now()`) and one-click **Export Complete Audit (JSON)** and **Print Order**.

---

## 🤖 Automated Telegram Bot Integration

- **Bot Token Config:** Loaded via `backend/.env` (`TELEGRAM_BOT_TOKEN="9000868174:AAFZKZqn4KVtEtPvCylLIdXJIrGySMScz2o"`).
- **Commands:**
  - `/start`: Bilingual greeting explaining how to request emergency flood help.
  - `/help`: Example SOS texts in Bangla, Banglish, and English.
- **Natural Language Parsing Flow:**
  1. Instant acknowledgement: *"🔄 আপনার মেসেজটি AI দ্বারা প্রসেস করা হচ্ছে..."*
  2. Forward to `POST /api/sos/parse`.
  3. Extract location, victim count, critical needs, severity score, and coordinates.
  4. Instant WebSocket broadcast (`/ws/live-feed`) to the frontend map.
  5. Reply back to citizen with a clean, formatted Telegram card.
- **Hazard Auto-Detection:** Messages stating bridge collapse (e.g., *"fulgachi bridge ti venge geche"*) automatically mark the corresponding channel as blocked in the Tactical War Room and trigger dynamic fleet rerouting!

---

## 🛠️ Installation & Setup Guide

### Prerequisites
- Python 3.10+ (Recommended: Python 3.12)
- Node.js 18+ & npm

### 1. Clone & Install Dependencies
```bash
# Clone the repository
cd flood-action

# Install Frontend packages
npm install

# Install Backend packages
pip install -r backend/requirements.txt
```

### 2. Environment Configuration
Create or verify `backend/.env`:
```env
TELEGRAM_BOT_TOKEN="9000868174:AAFZKZqn4KVtEtPvCylLIdXJIrGySMScz2o"
BACKEND_URL="http://localhost:8000"
GEMINI_API_KEY="your-gemini-api-key-optional"
```
*(Note: If `GEMINI_API_KEY` is not provided, the system seamlessly operates on its built-in rule-based NLP Heuristic Engine with zero interruption).*

---

## 💻 Running the Platform (Terminal Commands)

Open 3 separate terminals:

### 🟢 Terminal 1: FastAPI Backend Server
```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
*Backend runs at `http://localhost:8000` (Interactive API Docs: `http://localhost:8000/docs`).*

### 🔵 Terminal 2: Telegram Bot Polling Service
```bash
python backend/run_bot.py
```
*Listens for live citizen messages on Telegram.*

### 🟠 Terminal 3: React + Vite Frontend
```bash
npm run dev
```
*Dashboard opens at `http://localhost:5173`.*

---

## 🧪 Quick Test & Demo Scenarios

1. **One-Click Congress Demo:** Click the purple **`Congress Demo`** button on the top navigation bar to run an automated, 5-step tour demonstrating incoming SOS, CVRP route calculation, river debris injection, and autonomous vessel playback.
2. **Telegram Live SOS Test:** Send the following text to the Telegram bot:
   > *"ফেনী পরশুরাম ৩ তলায় ১০ জন আটকা, বাচ্চা আছে, খাবার ও বোট লাগবে দ্রুত"*
   - Observe instant Telegram confirmation.
   - Observe real-time red marker appearance on `http://localhost:5173` without refreshing.
3. **Hazard Dynamic Rerouting Test:** Send:
   > *"fulgachi bridge ti venge geche, bachte chai"*
   - Observe Fulgazi channel (`V3-S1`) turning red on the Tactical War Map.
   - Observe CVRP engine automatically rerouting vessels via bypass channels with measured compute & end-to-end latency logged (`<500ms` budget).
4. **Reproducible Parser & Routing Verification Suites:**
   ```bash
   # Verify Bangla/Banglish/English SOS extraction accuracy (15 GPS-less messages)
   python backend/evaluate_parser.py
   ```
   - Measures 100% location/district/headcount/needs precision on the 15-message evaluation set at `<0.1 ms/msg` local fallback speed.

---

## 📡 Edge & Offline Resilience

In catastrophic situations where cell towers or internet connections are completely severed:
- **Local-First Core:** The FastAPI backend, SQLite database, and CVRP AI Engine run 100% locally on an edge laptop/LAN with zero cloud dependency.
- **Store-and-Forward:** Telegram cloud queues incoming citizen messages until temporary satellite or cellular connection is restored.
- **Hardware Fallback Readiness:** Compatible with 2G GSM modem dongles for SMS parsing, local satellite uplinks (Starlink/VSAT), and VHF Marine Radio manual entries via the Crisis Form.

---

## 📄 License & Credits
Developed for the **ClimateSphere AI "Climate Shield" Challenge** (Disaster Response & Flood Action).  
Built with FastAPI, React, Leaflet, TailwindCSS, python-telegram-bot, and Google Gemini API.
