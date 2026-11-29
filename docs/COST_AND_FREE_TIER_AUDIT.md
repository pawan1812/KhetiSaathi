# KhetiSaathi — Cost, Quotas & Free-Tier Audit

Last Updated: 2026-11-29

This audit provides realistic operational limits for every external API, cloud backend, and build tool used by KhetiSaathi so there are no surprise billing spikes during pilot rollout or production scaling.

---

## 1. API & Cloud Service Free-Tier Audit

| Service | Free Tier / Current Status | Rate Limits & Quotas | Potential Production Charge Triggers | Mitigation & Scaling Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Open-Meteo Weather API** | Free for non-commercial use | Non-commercial fair-use (~10,000 requests/day typical guideline; subject to provider fair-use policy) | Commercial / high-volume agricultural platform deployment requires an Open-Meteo Commercial API license or self-hosted NOAA/GFS feed | Cache weather responses in backend & AsyncStorage (1–3h TTL); switch to commercial tier or IMD open data upon commercial launch |
| **Google Gemini API (Server-side)** | Free tier on Google AI Studio (rate-limited RPM/TPM/RPD) | Model-dependent RPM/RPD caps (varies by `gemini-2.0-flash` / `1.5-flash` free quota) | Exceeding free RPD/TPM requires pay-as-you-go Vertex AI / Gemini billing; prompts in free tier may have Google data-usage terms vs paid tier | Keep keys strictly on Next.js backend; use prompt caching, response caching, deterministic fertilizer/knowledge fallbacks, and rate limiting (`/api/farm-action`) |
| **Firebase (Spark / Blaze)** | Spark Plan (Free) or Blaze (Pay-as-you-go with free tier) | Spark: Firestore 50K reads/20K writes/day; RTDB 1 GB stored & 10 GB/mo downloaded; Auth free (Phone SMS OTP limited to 10/day free on Spark, paid beyond on Blaze) | High RTDB bandwidth if clients poll `/live_sync/` frequently; SMS OTP beyond 10/day on Firebase Phone Auth incurs per-SMS charges | Serve `/live_sync/` through Vercel/Next.js HTTP endpoints with cache headers + local `AsyncStorage`; use username/phone+password auth (`/api/auth/login`) to avoid per-SMS charges |
| **Vercel Hosting & Crons** | Hobby Plan (Free) / Pro Plan | Hobby: 100 GB bandwidth, 10s serverless timeout (configurable up to 60s on Fluid Compute), **only daily crons allowed** (per-minute/hourly cron intervals require Pro); non-commercial restriction on Hobby | Commercial apps or multi-cron/high-traffic usage require Vercel Pro ($20/user/mo + usage) | Existing two crons (`0 0 * * *` and `0 1 * * *`) run once daily; compact API responses and aggressive client caching minimize bandwidth |
| **OpenStreetMap Public Tiles** | Free public tiles (`tile.openstreetmap.org`) | Strict Tile Usage Policy: light/moderate app use only; bulk tile scraping prohibited; requires `User-Agent`/Referer & attribution | High-volume mobile user bases are blocked by OSM tile servers unless using a dedicated tile CDN (e.g., Protomaps / MapTiler / Stadia / self-hosted) | Load OSM map only on-demand in CHC/Mandi detail views, never pre-fetch tiles, keep provider URL configurable via `EXPO_PUBLIC_OSM_TILE_URL` |
| **data.gov.in / Agmarknet** | Free Open Government Data API key | Standard portal rate limits per API key | Availability outages or intermittent government server latency | 24-hour background sync agent caches last verified rates in Firebase `/live_sync/` and serves fallback reference rates with clear timestamp |

---

## 2. Build & Distribution Service Limits

| Tool / Service | Free Limit | Paid Trigger | Zero-Cost Local Alternative |
| :--- | :--- | :--- | :--- |
| **EAS Build (Expo Cloud)** | Limited free monthly Android builds (typically 30/month on Expo Free plan, shared queue wait times) | Higher build concurrency or exceeding monthly free build quota | **Local Android Gradle Build**: Use `android/gradlew.bat assembleRelease` and `android/gradlew.bat bundleRelease` on Windows/Linux with Android SDK + JDK 17 at **$0 cost and unlimited builds** |
| **Google Play Console** | Not free ($25 one-time registration fee) | Mandatory $25 one-time developer fee to publish on Google Play Store | Distribute signed production `.apk` directly from project landing page / GitHub Releases for zero-fee farmer pilot testing |
| **Expo Push Notifications** | Free push relay service | Fair-use rate limits apply (600 notifications/sec per project) | Also supplement with local scheduled notifications (`expo-notifications`) for daily weather/farm reminders |

---

## 3. Cost Optimization Rules Enforced in Code

1. Zero client-side paid map SDKs (Google Maps SDK billing avoided via OSM + Leaflet).
2. Zero client-side AI tokens (no keys in APK; backend mediates all LLM calls with deterministic fallback).
3. Offline-first `AsyncStorage` caching prevents redundant API calls on flaky rural 3G/4G connections.
4. No continuous Android foreground/background polling services that drain battery and API quotas.
