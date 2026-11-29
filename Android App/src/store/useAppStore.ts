import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Language } from "../constants/translations";

export type ThemePreference = "light" | "dark" | "system";

export interface AuthenticatedFarmer {
  uid: string;
  username?: string;
  name: string;
  phone: string;
  district: string;
  state: string;
  village?: string;
  acres: number;
  crops: string[];
  avatar?: string;
  kpi?: {
    netProfitForecast?: number;
    netProfitChange?: number;
    landCoverage?: number;
    landUtilization?: number;
    activeLoans?: number;
    totalLoanAmount?: number;
    schemeBenefits?: number;
    schemesApplied?: number;
  };
}

const SESSION_TOKEN_KEY = "khetisaathi_secure_session_token";
const SESSION_UID_KEY = "khetisaathi_secure_uid";

export async function saveSecureSession(uid: string, token: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      await AsyncStorage.setItem(SESSION_UID_KEY, uid);
      await AsyncStorage.setItem(SESSION_TOKEN_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(SESSION_UID_KEY, uid);
    await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token);
  } catch (err) {
    console.warn("[SecureSession] Failed saving session:", err);
  }
}

export async function loadSecureSession(): Promise<{ uid: string | null; token: string | null }> {
  try {
    if (Platform.OS === "web") {
      const uid = await AsyncStorage.getItem(SESSION_UID_KEY);
      const token = await AsyncStorage.getItem(SESSION_TOKEN_KEY);
      return { uid, token };
    }
    const uid = await SecureStore.getItemAsync(SESSION_UID_KEY);
    const token = await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
    return { uid, token };
  } catch (err) {
    console.warn("[SecureSession] Failed loading session:", err);
    return { uid: null, token: null };
  }
}

export async function clearSecureSession(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      await AsyncStorage.removeItem(SESSION_UID_KEY);
      await AsyncStorage.removeItem(SESSION_TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(SESSION_UID_KEY);
    await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
  } catch (err) {
    console.warn("[SecureSession] Failed clearing session:", err);
  }
}

interface AppState {
  language: Language;
  themePreference: ThemePreference;
  onboardingCompleted: boolean;
  notificationsEnabled: boolean;
  isOnline: boolean;
  user: AuthenticatedFarmer | null;
  sessionToken: string | null;
  lastGlobalSyncAt: string | null;
  fontsLoaded: boolean;

  setLanguage: (lang: Language) => void;
  setThemePreference: (theme: ThemePreference) => void;
  setOnboardingCompleted: (done: boolean) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setIsOnline: (online: boolean) => void;
  setUserSession: (user: AuthenticatedFarmer, token: string) => Promise<void>;
  updateUserProfile: (partial: Partial<AuthenticatedFarmer>) => void;
  setLastGlobalSyncAt: (iso: string) => void;
  setFontsLoaded: (loaded: boolean) => void;
  logout: () => Promise<void>;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: "mr",
      themePreference: "light",
      onboardingCompleted: false,
      notificationsEnabled: true,
      isOnline: true,
      user: null,
      sessionToken: null,
      lastGlobalSyncAt: null,
      fontsLoaded: false,

      setLanguage: (language) => set({ language }),
      setThemePreference: (themePreference) => set({ themePreference }),
      setOnboardingCompleted: (onboardingCompleted) => set({ onboardingCompleted }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setIsOnline: (isOnline) => set({ isOnline }),
      setLastGlobalSyncAt: (lastGlobalSyncAt) => set({ lastGlobalSyncAt }),
      setFontsLoaded: (fontsLoaded) => set({ fontsLoaded }),

      setUserSession: async (user, token) => {
        await saveSecureSession(user.uid, token);
        set({ user, sessionToken: token });
      },

      updateUserProfile: (partial) => {
        const current = get().user;
        if (!current) return;
        set({ user: { ...current, ...partial } });
      },

      logout: async () => {
        await clearSecureSession();
        set({ user: null, sessionToken: null });
      },
    }),
    {
      name: "khetisaathi-app-store-v2",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        language: state.language,
        themePreference: state.themePreference,
        onboardingCompleted: state.onboardingCompleted,
        notificationsEnabled: state.notificationsEnabled,
        user: state.user,
        lastGlobalSyncAt: state.lastGlobalSyncAt,
      }),
    }
  )
);
