# KhetiSaathi Android Transformation — Phase 1 Repository Analysis & Implementation Plan

## 1. Repository Analysis Summary

### 1.1 Existing Next.js Backend & Web Platform (`KrishiAI/`)
- **Framework**: Next.js `16.2.1` (App Router), React `19.2.4`, Tailwind CSS `v4`, Zustand `5.0.12`, TanStack Query `5.95.2`, Firebase `12.11.0`, Firebase Admin `14.5.0`, Recharts `3.8.1`, Lucide React `1.7.0`.
- **Web Pages Audited**:
  - Core: `/`, `/auth`, `/dashboard`, `/crops`, `/crops/predict`, `/market`, `/schemes`, `/weather`, `/scanner`, `/chat`, `/calculator`
  - Extended Agri Services: `/fertilizer-calculator`, `/chc-locator`, `/warehouses`, `/soil-health`, `/loans`, `/knowledge`, `/videos`, `/magazines`, `/experts`, `/expenses`, `/health-score`, `/crisis`, `/notifications`, `/advisory`, `/settings`, `/admin/feedback`
- **API Routes Audited**:
  - **Auth & Profile**: `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET|POST /api/user/profile`, `GET|POST|DELETE /api/user/expenses`, `GET|POST /api/user/predictions`, `GET|POST /api/user/alerts`
  - **Farm & Crops**: `GET|POST /api/crops`, `GET /api/farm-action`, `POST /api/farm-action/feedback`
  - **24-Hour Sync & Markets**: `GET|POST /api/sync`, `GET /api/cron/data-sync` (01:00 UTC), `GET /api/cron/farm-action` (00:00 UTC), `GET /api/mandi`, `GET /api/schemes`, `GET /api/weather`
  - **AI & Services**: `POST /api/ai/chat`, `POST /api/ai/diagnose`, `POST /api/ai/predict`, `POST /api/fertilizer`, `GET /api/chc`, `GET /api/warehouses`, `GET|POST /api/experts`, `GET|POST /api/notifications`
- **Firebase & 24-Hour Synchronization**:
  - Firebase project: `khetisaathi-a7e6c` (`firebase.ts` client SDK + `firebaseAdmin.ts` Admin SDK + RTDB REST paths `/users/{uid}/...` and `/live_sync/...`).
  - `KrishiAI/src/lib/agent/dataSyncAgent.ts` runs authoritatively on Vercel Cron (`/api/cron/data-sync`) and updates `/live_sync/mandis.json`, `/live_sync/schemes.json`, `/live_sync/weather_alerts.json`, `/live_sync/status.json`.

### 1.2 Existing Android App (`Android App/`)
- **Expo Configuration (`app.json` & `package.json`)**:
  - Expo SDK `58.0.17` (`expo@^58.0.0`), React `19.3.0`, React Native `0.88.0`, TypeScript `5.9.3`.
  - Package ID: `com.khetisaathi.app`, native `android/` project already prebuilt with Gradle 9.4.1 (`namespace 'com.khetisaathi.app'`).
  - Permissions declared: `CAMERA`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`.
- **Current Screens**: `AuthScreen`, `HomeScreen`, `MandiScreen`, `ScannerScreen`, `SchemesScreen`, `WeatherScreen`, `CalculatorScreen`, `ChatScreen`, `WarehouseScreen`, `SoilHealthScreen`, `CropSopScreen`, `ShetishalaScreen`, `MagazinesScreen`, `ChcScreen`, `LoansScreen`.

### 1.3 Gaps, Security Risks & Missing Integrations Identified
1. **Security Violation (`Android App/src/services/aiService.ts`)**: Currently reads `EXPO_PUBLIC_GEMINI_API_KEY` on the client and calls `generativelanguage.googleapis.com` directly. Must be routed strictly through the Next.js backend (`POST /api/ai/diagnose` and `POST /api/ai/chat`) so zero AI secrets live inside the APK.
2. **Backend Integration Gaps**:
   - `ChatScreen.tsx` currently uses a `setTimeout` mock instead of calling `POST /api/ai/chat`.
   - `MandiScreen.tsx` reads static `APMC_MANDIS` (missing full 13 commodities) instead of live `/api/mandi` with offline cache persistence.
   - `SchemesScreen.tsx` logs `fetchLiveSchemes()` without merging live synced updates into state/cache.
   - `CalculatorScreen.tsx` does not connect to `POST /api/fertilizer` or compute full NPK/Soil Test/Urea/DAP/MOP/SSP/Zinc/FYM schedules.
   - `WarehouseScreen`, `ChcScreen`, `AuthScreen`, `LoansScreen`, `SoilHealthScreen` use hardcoded local data instead of syncing with `/api/warehouses`, `/api/chc`, `/api/auth/login`, `/api/auth/register`, `/api/crops`, `/api/user/profile`, `/api/user/expenses`, `/api/notifications`, `/api/experts`.
3. **Missing Features from Web App**:
   - Splash & Onboarding flow
   - My Crops & Crop Yield Prediction (`/crops`, `/crops/predict`)
   - Expense Ledger (`/expenses`)
   - Experts Corner Q&A (`/experts`)
   - Notifications & Crisis Alerts (`/notifications`, `/crisis`)
   - Farm Health Score (`/health-score`)
   - Profile & Settings (`/settings` with Light/Dark theme toggle, Language, Notifications, Data Attribution & Asset Credits, Logout)
   - OpenStreetMap (OSM) location & mandi/CHC map view
4. **Architecture & UI/UX Gaps**:
   - No centralized Dribbble-inspired Design System (`#F4F5EF` ivory, `#304C04` olive, `#121A07` dark green, Manrope/Inter/Noto Sans Devanagari fonts, Lucide icons, Gifted Charts, Light/Dark themes).
   - No `Expo Router` file-based navigation, `TanStack Query`, `Zustand`, `AsyncStorage`, `Expo SecureStore`, `Expo Network`, `Expo Notifications`, `Expo Task Manager` / `Background Task`, or Jest unit tests.
   - Asset provenance (`khetisaathi_hero.jpg`, `kisan_mascot.jpg`, `leaf_sample.jpg`, Unsplash URLs) is undocumented in `docs/`.

---

## 2. Reusable Logic & Architecture Plan

```text
Android App (Expo SDK 58 + Expo Router + React Native + TypeScript)
 ├── Presentation & Design System (Theme: Olive #304C04 & Ivory #F4F5EF, Light/Dark)
 │    ├── Reusable UI Kit (Card, FloatingNavBar, MetricCard, Chart, Skeleton, EmptyState, OfflineBanner)
 │    └── Lucide Icons + Manrope/Noto Sans Devanagari + Gifted Charts + OSM WebView/Leaflet Map
 ├── State & Offline Persistence
 │    ├── Zustand (auth, theme, language, active user) + Expo SecureStore (session token)
 │    ├── TanStack Query + AsyncStorage (offline cache for mandis, schemes, weather, crops, profile)
 │    └── Expo Network (connectivity monitor) + Background opportunistic sync
 ├── Backend & Firebase Integration (No API Secrets in APK)
 │    ├── Next.js REST Client (configurable EXPO_PUBLIC_API_URL)
 │    └── Firebase Client Auth/RTDB compatibility (/users/{uid}, /live_sync/)
 └── Native Android Capabilities
      ├── Camera & Image Picker (Leaf Disease Scanner -> /api/ai/diagnose)
      ├── Speech (expo-speech TTS + voice prompt shortcuts)
      ├── Location (GPS Mandi/Weather/CHC distance sorting)
      ├── Notifications (Local & push advisory alerts)
      └── Android BackHandler + Safe Area + Gradle Release Build (APK / AAB)
```

---

## 3. Phase-by-Phase Execution Roadmap

1. **Phase 1 — Repository Analysis & Plan** (`docs/IMPLEMENTATION_PLAN.md`) — *Completed*
2. **Phase 2 — Resource, License & Cost Audit** (`docs/ASSET_LICENSES.md`, `docs/DEPENDENCY_LICENSES.md`, `docs/DATA_SOURCES.md`, `docs/OPEN_SOURCE_RESOURCES.md`, `docs/COST_AND_FREE_TIER_AUDIT.md`)
3. **Phase 3 — Design System & Theme Architecture** (Palette `#F4F5EF`/`#304C04`/`#121A07`, Light & Dark themes, Typography with Devanagari support, Reusable UI components, Lucide icons)
4. **Phase 4 — Mobile Architecture, Expo Router, Store, Offline Sync & Secure API Client** (Expo Router routes, Zustand + SecureStore, TanStack Query + AsyncStorage offline cache, Firebase client config, Backend REST client removing client-side Gemini keys)
5. **Phase 5 & 6 — Complete Screen Suite & Backend Integration** (Splash/Onboarding, Auth, Home Dashboard, Farm Action, Mandi Market 13 crops + charts, Schemes, Weather 7-day, AI Scanner, AI Crop Doctor, Precision Fertilizer Calculator, My Crops & Yield Prediction, CHC + OSM Map, Warehouses + e-NWR, Soil Health, Kisan Loans, Expenses Ledger, Experts Q&A, Health Score, Notifications/Crisis, Profile/Settings/Credits)
6. **Phase 7 — Native Features & Offline Resilience** (Camera compression, Location, Notifications, Speech, Network banner, Background opportunistic fetch, Android BackHandler)
7. **Phase 8 — Quality Assurance & Automated Tests** (TypeScript strict check, Jest + React Native Testing Library tests, ESLint/Expo Doctor checks, `docs/TESTING_AND_BUILD.md`)
8. **Phase 9 — Android Build & Deployment** (`app.json`, `eas.json`, Gradle APK/AAB configuration, Play Store publishing guide)
