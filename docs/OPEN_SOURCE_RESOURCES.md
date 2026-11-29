# KhetiSaathi Android — Free & Open-Source Resources Inventory

Last Updated: 2026-11-29

This document catalogs all zero-cost, open-source frameworks, libraries, icon sets, fonts, charts, maps, and public APIs utilized in the KhetiSaathi Android transformation.

## 1. Frameworks & Navigation
- **React Native (`0.88.0`, MIT)** & **Expo SDK (`58.0.17`, MIT)**: Cross-platform native runtime with zero licensing fees.
- **Expo Router (MIT)** or typed screen stack: File-based/stack routing for Android with deep linking and hardware back-button support.
- **TypeScript (`5.9.3`, Apache-2.0)**: Strict static typing across UI, state, and API contracts.

## 2. State, Caching & Native Storage
- **Zustand (MIT)**: Minimalist global store for auth session, active language (`mr`, `hi`, `en`), and Light/Dark theme.
- **TanStack Query (MIT)**: Request deduplication, stale-while-revalidate caching, retry logic, and offline hydration.
- **AsyncStorage (MIT)**: Persistent local JSON cache for mandi rates, schemes, weather, soil card, warehouses, and farmer crops.
- **Expo SecureStore (MIT)**: Hardware-backed Android Keystore persistence for session tokens and farmer UID.
- **Expo Network (MIT)**: Instant network status detection (`isConnected`, `isInternetReachable`).

## 3. Typography (SIL Open Font License 1.1)
- **Manrope** (`@expo-google-fonts/manrope`): Clean modern geometric sans-serif for editorial headings and metric KPIs.
- **Inter** (`@expo-google-fonts/inter`) / System fallback: Crisp UI body text and tabular numeric alignment for mandi prices and rupee values.
- **Noto Sans Devanagari** (`@expo-google-fonts/noto-sans-devanagari`): Complete Marathi (`मराठी`) and Hindi (`हिंदी`) ligature and matra rendering on Android devices.

## 4. Icons, Illustrations & Charts
- **Lucide Icons (`lucide-react-native`, ISC)** + `react-native-svg` (MIT): Consistent 1.75px stroke outline icons across every screen and floating tab bar.
- **Custom Geometric Agricultural SVGs (`src/components/illustrations/`)**: Zero-copyright custom vector illustrations built in-house for Onboarding, Empty States, Offline States, Soil/Plant Diagnostics, and Farmer Education.
- **React Native Gifted Charts (`react-native-gifted-charts`, MIT)**: Smooth line charts, bar charts, and donut utilization charts for Mandi Price Trends, Profit Projections, Soil NPK bars, and Land Utilization.

## 5. Maps & Geolocation
- **Expo Location (MIT)**: Device GPS coordinates for nearest APMC mandi and hyper-local weather.
- **OpenStreetMap + Leaflet (ODbL 1.0 / BSD-2-Clause)** inside `react-native-webview` (MIT): Zero-API-key interactive maps for APMC Mandis and CHC Centers with clear `© OpenStreetMap contributors` attribution and fallback distance list when offline.

## 6. Testing & Verification
- **Jest (MIT)** & **`@testing-library/react-native` (MIT)**: Automated unit and component tests for offline fallbacks, fertilizer math, auth validation, and UI components.
- **TypeScript Compiler (`tsc --noEmit`)**: Zero-error type safety gate.
- **Expo Doctor (`npx expo-doctor`)**: Dependency & native config health verification.
