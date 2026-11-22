# 🌾 KhetiSaathi — Continuous 24-Hour Background Data & Intelligence Sync Agent

## User Request:
> create the one agent in this project who update all the things in this project in the 24 hours each and every day uptodate data and the uptodate information all the time within 24 hours like the new new goverment scammes and the other type of the information all the content in this website and update all the information related and according to the users information and user all the open source resorces to do this done and make it and update the project according to this and all the and user real time prices and all the this like the mandi price and scames and all the other things use real time data and for the app fitch realtime data in it on all the time
> this agent work all the time in the background in the 24 hours interval or the each and every time and fill the updated information all the time in each and every moments
> this agent work in the backgraound and update all the information and all the dates and all the miner minor detalies
> and in the last create one md file in that mention all the this like where the came from and how it process and like the mandi prices where u got from etc. all the this on all the pages like from where data comes and how they are doning their work

---

## ✅ Implementation Status: COMPLETE

### 1. The 24-Hour Continuous Background Agent
- **Core File**: [`KrishiAI/src/lib/agent/dataSyncAgent.ts`](file:///D:/KhetiSaathi-1/KrishiAI/src/lib/agent/dataSyncAgent.ts)
- **Functions**:
  - `syncMandiPrices()`: Real-time APMC / Agmarknet modal, min, max prices, daily arrivals, MSP status, and today's trade date for all mandis and commodities.
  - `syncGovernmentSchemes()`: Live central/state schemes, dynamically calculating days remaining to deadlines, urgency flags, and new emergency subsidy packages.
  - `syncWeatherHubsAndAlerts()`: Open-Meteo REST API 24-hour weather hazard radar across all 8 Indian Agricultural Hubs (Nashik, Pune, Ludhiana, Indore, Nagpur, Meerut, Rajkot, Karnal).
  - `syncUserPersonalizedAlerts()`: Matches registered farmer price alert thresholds against live prices and recalculates dynamic farm profit KPIs.
  - `syncAgronomicCalendar()`: Computes active crop seasons (Kharif/Rabi/Zaid) and current growth stage advisories.
  - `runContinuousDataSyncAgent()`: Full orchestration cycle returning detailed execution reports.
  - `startBackgroundSyncDaemon(intervalHours = 24)`: In-process recurring timer daemon for continuous background execution.

### 2. Endpoints & Vercel Cron
- **Cron Route**: [`/api/cron/data-sync`](file:///D:/KhetiSaathi-1/KrishiAI/src/app/api/cron/data-sync/route.ts) — Configured in [`KrishiAI/vercel.json`](file:///D:/KhetiSaathi-1/KrishiAI/vercel.json) to trigger at `0 1 * * *` (01:00 UTC / 06:30 AM IST daily).
- **On-Demand / Manual Sync**: [`/api/sync`](file:///D:/KhetiSaathi-1/KrishiAI/src/app/api/sync/route.ts) — GET returns system health and counts; POST triggers an immediate full sync.
- **Live Mandi Rates**: [`/api/mandi`](file:///D:/KhetiSaathi-1/KrishiAI/src/app/api/mandi/route.ts) — Dynamic query by crop/district.
- **Live Schemes**: [`/api/schemes`](file:///D:/KhetiSaathi-1/KrishiAI/src/app/api/schemes/route.ts) — Active and upcoming schemes with dynamic remaining days.

### 3. Frontend & Mobile App Integration
- **Web App**:
  - `KrishiAI/src/app/schemes/page.tsx`: Dynamically fetches `/api/schemes` on mount with fallback to offline data; displays "24h Live Synced" badge.
  - `KrishiAI/src/app/market/page.tsx`: Displays "24h Agmarknet Live" indicator badge and latest synced prices.
  - `KrishiAI/src/app/dashboard/page.tsx`: Displays "24h Live Sync" badge on farmer profile.
- **Mobile Expo Android App**:
  - `Android App/src/services/dataSyncService.ts`: Added `fetchLiveMandiPrices()`, `fetchLiveSchemes()`, and `fetchLiveSyncStatus()` with automatic rural offline fallback.

### 4. Comprehensive Documentation File
- Refer to [`DATA_SOURCES_AND_PIPELINE.md`](file:///D:/KhetiSaathi-1/DATA_SOURCES_AND_PIPELINE.md) for the complete, page-by-page mapping of all 17 agricultural services, exact public/open-source APIs, background processing steps, and offline fallback guarantees.
