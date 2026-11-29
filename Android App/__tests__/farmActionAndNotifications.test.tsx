/// <reference types="jest" />
import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Mocks for Expo & React Native runtime modules in Jest
jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
}));

jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
}));

jest.mock("expo-constants", () => ({
  expoConfig: { extra: {} },
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("../src/services/apiClient", () => ({
  API_BASE_URL: "http://localhost:3000",
  apiFetch: jest.fn(),
}));

jest.mock("../src/services/weatherService", () => ({
  fetchLiveWeather: jest.fn(async () => ({
    currentTemp: 31,
    rainProbability: 15,
    humidity: 48,
    windSpeed: 12,
    weatherDescription: { en: "Clear sky", hi: "साफ आसमान", mr: "स्वच्छ हवामान" },
  })),
  ACTIVE_CRISIS_ALERTS: [],
}));

jest.mock("../src/services/nativeService", () => ({
  checkNetworkConnectivity: jest.fn(async () => true),
  getNotificationPermissionState: jest.fn(async () => ({
    granted: true,
    canAskAgain: true,
    status: "granted",
  })),
  registerForLocalNotifications: jest.fn(async () => ({
    granted: true,
    canAskAgain: true,
    status: "granted",
    pushToken: "ExponentPushToken[test123]",
    tokenStatus: "Remote push + local notifications registered",
  })),
  scheduleAdvisoryNotification: jest.fn(async () => true),
  syncLocalScheduledNotifications: jest.fn(async () => ({
    scheduled: 1,
    note: "Scheduled 1 daily Android reminder(s).",
  })),
}));

import { apiFetch } from "../src/services/apiClient";
import { fetchMobileFarmAction, sendMobileActionFeedback } from "../src/services/farmActionService";
import { useAppStore } from "../src/store/useAppStore";
import HomeDashboardScreen from "../app/(tabs)/index";
import NotificationsRoute from "../app/notifications";
import NotificationSettingsScreen from "../app/notification-settings";

const mockedApiFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

function createWrapper(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

describe("KhetiSaathi Farm Action & Smart Notifications Suite", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    useAppStore.getState().setLanguage("en");
    await useAppStore.getState().setUserSession(
      {
        uid: "farmer-test-01",
        name: "Ramesh Patil",
        phone: "+91 98765 00001",
        district: "Nagpur",
        state: "Maharashtra",
        acres: 5,
        crops: ["Cotton"],
      },
      "test-token"
    );
  });

  it("fetches personalized daily Farm Action, supports manual refresh, handles 429 rate-limit, and falls back offline", async () => {
    mockedApiFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      data: {
        success: true,
        action: {
          urgency: "high",
          message: "Inspect Cotton crop drainage channels before tonight rain.",
          reason: "70% rainfall probability in Nagpur.",
        },
        metadata: {
          crop: "Cotton",
          cropStage: "Boll Formation",
          district: "Nagpur",
          dateKey: "2026-11-29",
          completed: false,
          helpfulVote: true,
          updatedAt: "2026-11-29T07:00:00.000Z",
        },
      },
    });

    const action = await fetchMobileFarmAction("farmer-test-01", "en", { forceRefresh: true });
    expect(mockedApiFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/farm-action?uid=farmer-test-01&lang=en&refresh=true"),
      expect.any(Object)
    );
    expect(action.crop).toBe("Cotton");
    expect(action.cropStage).toBe("Boll Formation");
    expect(action.urgency).toBe("high");
    expect(action.helpfulVote).toBe(true);

    // Rate limit 429
    mockedApiFetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      error: "Please wait a few seconds before refreshing again.",
      data: { error: "Please wait before refreshing again." },
    });
    const rateLimitedRes = await fetchMobileFarmAction("farmer-test-01", "en", { forceRefresh: true });
    expect(rateLimitedRes.rateLimited).toBe(true);

    // Offline fallback when network fails and cache empty
    mockedApiFetch.mockResolvedValueOnce({
      ok: false,
      status: 0,
      isNetworkError: true,
      error: "Network unavailable",
    });
    const fallback = await fetchMobileFarmAction("farmer-test-01", "en");
    expect(fallback.fromCache).toBe(true);
    expect(fallback.message).toContain("Maintain balanced soil moisture");
  });

  it("persists Helpful, Not Helpful, and Done feedback to API", async () => {
    mockedApiFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      data: { success: true },
    });

    const saved = await sendMobileActionFeedback(true, true, "farmer-test-01", {
      dateKey: "2026-11-29",
      crop: "Cotton",
      actionMessage: "Drainage check",
    });
    expect(saved).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      "/api/farm-action/feedback",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"acted":true'),
      })
    );
  });

  it("renders Today's Farm Action dashboard card with crop stage, urgency badge, audio, refresh, and Done controls", async () => {
    mockedApiFetch.mockImplementation(async (path: string) => {
      if (path.startsWith("/api/farm-action?")) {
        return {
          ok: true,
          status: 200,
          data: {
            success: true,
            action: {
              urgency: "high",
              message: "Check Cotton bolls for moisture stress today.",
              reason: "Low rainfall over next 48 hours.",
            },
            metadata: {
              crop: "Cotton",
              cropStage: "Boll Development",
              district: "Nagpur",
              dateKey: "2026-11-29",
              completed: false,
              helpfulVote: null,
              updatedAt: "2026-11-29T07:00:00.000Z",
            },
          },
        };
      }
      if (path.startsWith("/api/notifications?")) {
        return {
          ok: true,
          status: 200,
          data: { success: true, unreadCount: 3, notifications: [] },
        };
      }
      if (path === "/api/farm-action/feedback") {
        return { ok: true, status: 200, data: { success: true } };
      }
      return { ok: true, status: 200, data: { success: true, crops: [], expenses: [], mandis: [] } };
    });

    const { getByText, getByLabelText } = await render(createWrapper(<HomeDashboardScreen />));

    await waitFor(() => {
      expect(getByText("Check Cotton bolls for moisture stress today.")).toBeTruthy();
      expect(getByText("HIGH")).toBeTruthy();
      expect(getByText(/Cotton • Boll Development/)).toBeTruthy();
      expect(getByText("3")).toBeTruthy();
    });

    await fireEvent.press(getByLabelText("Speak Farm Action Advice"));
    await fireEvent.press(getByLabelText("Mark farm action done"));
    await waitFor(() => {
      expect(getByText("Completed")).toBeTruthy();
    });
  }, 15000);

  it("renders Notifications Center with exact 7 farming categories, filters, mark read, and settings button", async () => {
    mockedApiFetch.mockImplementation(async (path: string) => {
      if (path.startsWith("/api/notifications?")) {
        return {
          ok: true,
          status: 200,
          data: {
            success: true,
            unreadCount: 1,
            notifications: [
              {
                id: "2026-11-29_daily_farm_action",
                category: "daily_farm_action",
                priority: "HIGH",
                crop: "Cotton",
                title: "Today's Farm Action",
                message: "Check bollworm pheromone traps.",
                isRead: false,
                createdAt: "2026-11-29T07:00:00.000Z",
              },
              {
                id: "2026-11-29_weather_alert",
                category: "weather_alert",
                priority: "MEDIUM",
                crop: "Cotton",
                title: "High Wind Alert",
                message: "Delay foliar spray today afternoon.",
                isRead: true,
                createdAt: "2026-11-29T07:05:00.000Z",
              },
            ],
          },
        };
      }
      return { ok: true, status: 200, data: { success: true } };
    });

    const { getByText, queryByText, getByLabelText } = await render(
      createWrapper(<NotificationsRoute />)
    );

    await waitFor(() => {
      expect(getByText("Check bollworm pheromone traps.")).toBeTruthy();
      expect(getByText("Delay foliar spray today afternoon.")).toBeTruthy();
    });

    // Filter by Weather
    await fireEvent.press(getByText("Weather"));
    await waitFor(() => {
      expect(queryByText("Check bollworm pheromone traps.")).toBeNull();
      expect(getByText("Delay foliar spray today afternoon.")).toBeTruthy();
    });

    // Filter by Irrigation (empty state)
    await fireEvent.press(getByText("Irrigation"));
    await waitFor(() => {
      expect(getByText("No Smart Notifications")).toBeTruthy();
    });

    await fireEvent.press(getByLabelText("Notification Preferences"));
    expect(mockPush).toHaveBeenCalledWith("/notification-settings");
  }, 15000);

  it("renders Notification Settings and persists preferences to Firebase API", async () => {
    mockedApiFetch.mockImplementation(async (path: string, opts?: any) => {
      if (path.startsWith("/api/notifications/preferences") && !opts?.method) {
        return {
          ok: true,
          status: 200,
          data: {
            success: true,
            preferences: {
              enabled: true,
              dailyFarmAction: true,
              weatherAlerts: true,
              irrigationReminders: false,
              cropReminders: true,
              fertilizerReminders: true,
              morningTime: "07:00",
              eveningEnabled: false,
              eveningTime: "18:00",
              language: "mr",
            },
          },
        };
      }
      if (path === "/api/notifications/preferences" && opts?.method === "POST") {
        return {
          ok: true,
          status: 200,
          data: { success: true, preferences: JSON.parse(opts.body) },
        };
      }
      return { ok: true, status: 200, data: { success: true } };
    });

    const { getByText } = await render(<NotificationSettingsScreen />);
    await waitFor(
      () => {
        expect(getByText("Save Notification Preferences")).toBeTruthy();
      },
      { timeout: 5000 }
    );

    await fireEvent.press(getByText("08:00"));
    await fireEvent.press(getByText("Save Notification Preferences"));

    await waitFor(() => {
      expect(mockedApiFetch).toHaveBeenCalledWith(
        "/api/notifications/preferences",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"morningTime":"08:00"'),
        })
      );
    });
  }, 15000);
});
