import "../global.css";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Silkscreen_400Regular, Silkscreen_700Bold } from "@expo-google-fonts/silkscreen";
import { initializeDatabase } from "../src/database/client";
import { ensureTrophiesSynced } from "../src/database/repositories/trophy-repository";
import { getBooleanSetting, SETTINGS } from "../src/database/repositories/settings-repository";
import { FeedbackHost } from "../src/components/FeedbackHost";
import { ChoiceSheet } from "../src/components/ChoiceSheet";
import { LOADING_MIN_MS, LoadingScreen } from "../src/components/LoadingScreen";
import { useHapticsPreference } from "../src/lib/haptics";
import { useAppState } from "../src/lib/app-state";
import { AppLockGate } from "../src/features/app-lock/AppLockGate";
import { colors, spacing } from "../src/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Silkscreen_400Regular, Silkscreen_700Bold });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The loading screen stays up briefly even when data opens instantly, so Starty's hello isn't a flash.
  const [shownLongEnough, setShownLongEnough] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setShownLongEnough(true), LOADING_MIN_MS); return () => clearTimeout(timer); }, []);

  useEffect(() => {
    (async () => {
      if (process.env.EXPO_OS === "web" && (!globalThis.isSecureContext || typeof SharedArrayBuffer === "undefined" || !globalThis.crossOriginIsolated)) {
        throw new Error("START's local database needs a secure, cross-origin isolated connection. Open the HTTPS START address and make sure its COOP and COEP response headers are enabled. Your saved records have not been deleted.");
      }
      await initializeDatabase();
      await ensureTrophiesSynced();
      useHapticsPreference.getState().setEnabled(await getBooleanSetting(SETTINGS.hapticsEnabled, true));
      useAppState.getState().setOnboarded(await getBooleanSetting(SETTINGS.onboardingCompleted, false));
      setReady(true);
    })().catch((e: unknown) => setError(e instanceof Error ? e.message : "START couldn't open its storage on this phone."));
  }, []);

  // Fonts failing to load is not fatal: START falls back to system fonts.
  if (error || !ready || !shownLongEnough || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.boot}>
        <StatusBar style="dark" />
        {error ? (
          <View accessibilityRole="alert" style={{ gap: 12 }}>
            <Text style={styles.errorTitle}>START couldn't open your data</Text>
            <Text style={styles.errorBody}>{error}</Text>
            <Text style={styles.errorBody}>Nothing has been deleted. Close START and open it again. If this keeps happening, check that your phone has free storage.</Text>
          </View>
        ) : (
          <LoadingScreen />
        )}
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <AppLockGate>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.cream },
          headerShadowVisible: false,
          headerTintColor: colors.wine,
          headerTitleStyle: { fontWeight: "700", color: colors.ink },
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.cream },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, animation: "fade" }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: "fade" }} />
        <Stack.Screen name="tasks/new" options={{ title: "New task", presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="tasks/[id]" options={{ title: "Task" }} />
        <Stack.Screen name="expenses/new" options={{ title: "Log a purchase", presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="expenses/[id]" options={{ title: "Purchase" }} />
        <Stack.Screen name="spending" options={{ title: "Spending calendar" }} />
        <Stack.Screen name="budget" options={{ title: "Budget & point rules" }} />
        <Stack.Screen name="goals/index" options={{ title: "Savings goals" }} />
        <Stack.Screen name="goals/new" options={{ title: "New goal", presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="goals/[id]" options={{ title: "Goal" }} />
        <Stack.Screen name="ideas/new" options={{ title: "New idea", presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="ideas/[id]" options={{ title: "Idea" }} />
        <Stack.Screen name="trophies" options={{ title: "Trophies" }} />
        <Stack.Screen name="points" options={{ title: "Points history" }} />
        <Stack.Screen name="backup" options={{ title: "Backup & restore" }} />
        <Stack.Screen name="app-lock" options={{ title: "App access lock" }} />
      </Stack>
      <FeedbackHost />
      <ChoiceSheet />
      </AppLockGate>
    </>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  errorTitle: { fontSize: 18, fontWeight: "700", color: colors.wine, textAlign: "center" },
  errorBody: { fontSize: 15, lineHeight: 22, color: colors.ink, textAlign: "center" },
});
