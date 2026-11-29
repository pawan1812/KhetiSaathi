# KhetiSaathi — External Asset & Media License Register

Last Updated: 2026-11-29  
Scope: `Android App/assets/` and external media references across `KrishiAI/` & `Android App/`

---

## 1. Asset Governance Policy

- Every image, icon, illustration, and font bundled in the Android APK/AAB or loaded remotely must have a verified permissive license permitting commercial/non-commercial distribution without unauthorized copyright risk.
- Unverified local files whose original creator/source cannot be confirmed are flagged `[AUDIT REQUIRED — REPLACE BEFORE PLAY STORE RELEASE]` and must be replaced or cleared by the repository owner prior to public store publication.
- No copyrighted Dribbble shots, Google Image scrapes, watermarked stock photos, or third-party app icons may be used.

---

## 2. Bundled Mobile Assets (`Android App/assets/`)

| Asset Name | File Path | File Size | Origin / Source URL | Creator | License | Attribution Required | Audit Date | Commercial-Use Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `icon.png` | `Android App/assets/icon.png` | Compliant 512×512 PNG | Original KhetiSaathi geometric leaf emblem (`#304C04` / `#F4F5EF`) | Project-owned original vector/raster generation | **MIT / Project-Owned** | None required | 2026-11-29 | **Cleared — Commercial Use OK** |
| `adaptive-icon.png` | `Android App/assets/adaptive-icon.png` | Compliant 512×512 RGBA PNG | Original KhetiSaathi adaptive foreground | Project-owned | **MIT / Project-Owned** | None required | 2026-11-29 | **Cleared — Commercial Use OK** |
| `splash-icon.png` | `Android App/assets/splash-icon.png` | Compliant 512×512 RGBA PNG | Original KhetiSaathi splash emblem | Project-owned | **MIT / Project-Owned** | None required | 2026-11-29 | **Cleared — Commercial Use OK** |
| `favicon.png` | `Android App/assets/favicon.png` | Compliant 64×64 PNG | Original KhetiSaathi favicon | Project-owned | **MIT / Project-Owned** | None required | 2026-11-29 | **Cleared — Commercial Use OK** |
| `kisan_mascot.jpg` | `Android App/assets/kisan_mascot.jpg` | 648,200 B | Existing repo asset (Mascot thumbnail) | Repository Owner / Unknown | Unverified in VCS | Replace with verified open-license SVG/illustration or confirm custom creation | 2026-11-29 | **Audit Required** |
| `khetisaathi_hero.jpg` | `Android App/assets/khetisaathi_hero.jpg` | 1,013,064 B | Existing repo asset (Agricultural field banner) | Unknown (pre-existing commit) | Unverified in VCS | **Replace before release** with verified Unsplash License / CC0 / USDA ARS public domain image | 2026-11-29 | **Replace / Audit Required** |
| `leaf_sample.jpg` | `Android App/assets/leaf_sample.jpg` | 827,182 B | Existing repo asset (Leaf pathology sample) | Unknown (pre-existing commit) | Unverified in VCS | **Replace before release** with verified USDA ARS Public Domain or self-photographed sample | 2026-11-29 | **Replace / Audit Required** |

---

## 3. Remote Media References in Codebase (`KrishiAI/src/lib/agriServicesData.ts` & UI)

The web application references direct `images.unsplash.com/photo-...` URLs for Digital Shetishala thumbnails and magazine covers:

| Asset Ref | URL | Usage | License | Attribution Requirement | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Unsplash Photo `photo-1592982537447-7440770cbfc9` | `https://images.unsplash.com/photo-1592982537447-7440770cbfc9` | Crop spraying / video thumbnail | Unsplash License | Optional (recommended to log photo page URL & photographer name) | **Verify individual photo page** |
| Unsplash Photo `photo-1605000797499-95a51c5269ae` | `https://images.unsplash.com/photo-1605000797499-95a51c5269ae` | Farmer / field | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1618160702438-9b02ab6515c9` | `https://images.unsplash.com/photo-1618160702438-9b02ab6515c9` | Produce / storage | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1574943320219-553eb213f72d` | `https://images.unsplash.com/photo-1574943320219-553eb213f72d` | Agriculture field | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1563245372-f21724e3856d` | `https://images.unsplash.com/photo-1563245372-f21724e3856d` | Irrigation / agriculture | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1595974482597-4b8da8879bc5` | `https://images.unsplash.com/photo-1595974482597-4b8da8879bc5` | Botanical / farming | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1464226184884-fa280b87c399` | `https://images.unsplash.com/photo-1464226184884-fa280b87c399` | Soil / hands / farm | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1500937386664-56d1dfef3854` | `https://images.unsplash.com/photo-1500937386664-56d1dfef3854` | Golden wheat field | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1570042225831-d98fa7577f1e` | `https://images.unsplash.com/photo-1570042225831-d98fa7577f1e` | Dairy / livestock | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |
| Unsplash Photo `photo-1523741543316-beb7fc7023d8` | `https://images.unsplash.com/photo-1523741543316-beb7fc7023d8` | Green farm rows | Unsplash License | Optional (log exact photographer credit) | **Verify individual photo page** |

> **Note on Android App Imagery Strategy**: To eliminate unverified third-party image risk and minimize APK size for rural low-bandwidth Android users, the mobile redesign uses **pure vector SVG illustrations (custom geometric agricultural SVG components + Open-Source Lucide icons)** for empty states, onboarding, cards, and headers, and only renders verified local camera captures or authenticated backend images.

---

## 4. Open-Source Icons & Fonts Licensing

| Asset / Pack | Source URL | Creator / Maintainer | License | Attribution Requirement | Commercial Use |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Lucide Icons (`lucide-react-native`)** | https://lucide.dev/ | Lucide Contributors | **ISC** (with portions derived from Feather Icons, MIT) | Preserve copyright/permission notice in notice/credits screen | Permitted |
| **React Native SVG (`react-native-svg`)** | https://github.com/software-mansion/react-native-svg | Software Mansion | **MIT** | Preserve MIT copyright notice | Permitted |
| **Expo Vector Icons (`@expo/vector-icons`)** | https://github.com/expo/vector-icons | Expo | **MIT** (bundled font icons carry SIL OFL / MIT / CC-BY depending on set — using Lucide primarily avoids mixed attribution) | Credit included in Credits screen | Permitted |
| **Google Fonts: Manrope** | https://fonts.google.com/specimen/Manrope | Mikhail Sharanda | **SIL Open Font License 1.1** | May bundle freely; do not sell font standalone | Permitted |
| **Google Fonts: Inter** | https://fonts.google.com/specimen/Inter | Rasmus Andersson | **SIL Open Font License 1.1** | May bundle freely; preserve OFL notice | Permitted |
| **Google Fonts: Noto Sans Devanagari** | https://fonts.google.com/noto/specimen/Noto+Sans+Devanagari | Google | **SIL Open Font License 1.1** | May bundle freely; preserve OFL notice | Permitted |
| **OpenStreetMap Map Tiles (Web/Map Attribution)** | https://www.openstreetmap.org/copyright | OpenStreetMap Contributors | **ODbL 1.0** | Mandatory visible attribution: `© OpenStreetMap contributors` | Permitted (with attribution & tile policy compliance) |
