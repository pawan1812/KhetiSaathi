import React, { useEffect, useRef } from "react";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_600SemiBold,
  NotoSansDevanagari_700Bold,
} from "@expo-google-fonts/noto-sans-devanagari";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAppStore, loadSecureSession } from "../src/store/useAppStore";
import { useTheme } from "../src/theme";
import {
  checkNetworkConnectivity,
  registerForLocalNotifications,
  registerOpportunisticBackgroundSync,
  subscribeForegroundNotifications,
  subscribeNotificationTap,
  subscribePushTokenRefresh,
} from "../src/services/nativeService";
import { refreshFarmerProfile } from "../src/services/authService";

export const appQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 3,
      gcTime: 1000 * 60 * 60 * 24,
    },
  },
});

function AppShellLayout() {
  const router = useRouter();
  const { palette, isDark } = useTheme();
  const setFontsLoaded = useAppStore((s) => s.setFontsLoaded);
  const wasOnlineRef = useRef<boolean>(useAppStore.getState().isOnline);

  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_600SemiBold,
    NotoSansDevanagari_700Bold,
  });

  useEffect(() => {
    setFontsLoaded(fontsLoaded);
  }, [fontsLoaded, setFontsLoaded]);

  useEffect(() => {
    let mounted = true;
    let activeUid: string | undefined;
    async function bootstrapNativeServices() {
      const online = await checkNetworkConnectivity();
      wasOnlineRef.current = online;
      const session = await loadSecureSession();
      activeUid = session.uid || useAppStore.getState().user?.uid;
      if (mounted && online && session.uid && useAppStore.getState().user) {
        refreshFarmerProfile(session.uid).catch(() => {});
      }
      await registerForLocalNotifications(false);
      await registerOpportunisticBackgroundSync();
    }
    bootstrapNativeServices();

    const interval = setInterval(async () => {
      const online = await checkNetworkConnectivity().catch(() => true);
      if (online && !wasOnlineRef.current) {
        // Automatic refresh after reconnection
        appQueryClient.invalidateQueries().catch(() => {});
      }
      wasOnlineRef.current = online;
    }, 15000);

    const unsubscribeNotifs = subscribeNotificationTap((route) => {
      router.push(route as any);
    });
    const unsubscribeForeground = subscribeForegroundNotifications(() => {
      appQueryClient.invalidateQueries({ queryKey: ["notifications"] }).catch(() => {});
    });
    const unsubscribeTokenRefresh = subscribePushTokenRefresh(activeUid);

    return () => {
      mounted = false;
      clearInterval(interval);
      unsubscribeNotifs();
      unsubscribeForeground();
      unsubscribeTokenRefresh();
    };
  }, [router]);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
          animation: "slide_from_right",
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={appQueryClient}>
        <AppShellLayout />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
