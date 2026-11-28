import "../global.css";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Silkscreen_400Regular, Silkscreen_700Bold } from "@expo-google-fonts/silkscreen";
import { PixelifySans_400Regular, PixelifySans_500Medium, PixelifySans_600SemiBold, PixelifySans_700Bold } from "@expo-google-fonts/pixelify-sans";
import { initializeDatabase } from "../src/database/client";
import { ensureTrophiesSynced } from "../src/database/repositories/trophy-repository";
import { getBooleanSetting, SETTINGS } from "../src/database/repositories/settings-repository";
import { FeedbackHost } from "../src/components/FeedbackHost";
import { useHapticsPreference } from "../src/lib/haptics";
import { useAppState } from "../src/lib/app-state";
import { colors, fonts } from "../src/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Silkscreen_400Regular, Silkscreen_700Bold, PixelifySans_400Regular, PixelifySans_500Medium, PixelifySans_600SemiBold, PixelifySans_700Bold });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      await initializeDatabase();
      await ensureTrophiesSynced();
      useHapticsPreference.getState().setEnabled(await getBooleanSetting(SETTINGS.hapticsEnabled, true));
      useAppState.getState().setOnboarded(await getBooleanSetting(SETTINGS.onboardingCompleted, false));
      setReady(true);
    })().catch((e: unknown) => setError(e instanceof Error ? e.message : "START couldn't open its storage on this phone."));
  }, []);

  // Fonts failing to load is not fatal: START falls back to system fonts.
  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.boot}>
        <StatusBar style="dark" />
        {error ? (
          <View accessibilityRole="alert" style={{ gap: 12 }}>
            <Text style={styles.errorTitle}>START couldn't open your data</Text>
            <Text style={styles.errorBody}>{error}</Text>
            <Text style={styles.errorBody}>Nothing has been deleted. Close START and open it again. If this keeps happening, check that your phone has free storage.</Text>
          </View>
        ) : <ActivityIndicator color={colors.rose} size="large" accessibilityLabel="Opening START" />}
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.cream },
          headerShadowVisible: false,
          headerTintColor: colors.wine,
          headerTitleStyle: { fontFamily: fontsLoaded ? fonts.pixelBold : undefined, color: colors.ink },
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
        <Stack.Screen name="ideas/new" options={{ title: "", presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="ideas/[id]" options={{ title: "" }} />
        <Stack.Screen name="trophies" options={{ title: "Trophies" }} />
        <Stack.Screen name="points" options={{ title: "Points history" }} />
        <Stack.Screen name="backup" options={{ title: "Backup & restore" }} />
      </Stack>
      <FeedbackHost />
    </>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", padding: 28 },
  errorTitle: { fontSize: 18, fontWeight: "700", color: colors.wine, textAlign: "center" },
  errorBody: { fontSize: 15, lineHeight: 22, color: colors.ink, textAlign: "center" },
});
