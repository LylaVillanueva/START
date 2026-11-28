import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button } from "../src/components/Button";
import { Card } from "../src/components/layout";
import { TextField } from "../src/components/fields";
import { Icon, type IconName } from "../src/components/pixel";
import { BrandStar } from "../src/components/progress";
import { PocketBand } from "../src/components/PocketHero";
import { Starty } from "../src/components/starty/Starty";
import { setBooleanSetting, setDisplayName, SETTINGS } from "../src/database/repositories/settings-repository";
import { useAppState } from "../src/lib/app-state";
import { errorMessage, feedback } from "../src/lib/feedback";
import { colors, fonts, spacing, type as t } from "../src/theme";

const promises: { icon: IconName; title: string; body: string }[] = [
  { icon: "plan", title: "Plan the day", body: "Pick what matters, check it off, earn points." },
  { icon: "money", title: "Spend on purpose", body: "Log purchases and keep an eye on your budget." },
  { icon: "ideas", title: "Keep your ideas", body: "Write them down before they slip away." },
];

/** First launch: the START title screen from the original design, then one optional question. */
export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const { width } = useWindowDimensions();
  const [step, setStep] = useState<"title" | "name">("title");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function finish() {
    setSaving(true);
    try {
      if (name.trim()) await setDisplayName(name);
      await setBooleanSetting(SETTINGS.onboardingCompleted, true);
      useAppState.getState().setOnboarded(true);
      router.replace("/plan");
    } catch (e) {
      feedback.show({ title: "Couldn't save that", message: errorMessage(e), tone: "warning" });
      setSaving(false);
    }
  }

  if (step === "title") {
    return (
      <Pressable style={styles.screen} onPress={() => setStep("name")} accessibilityRole="button" accessibilityLabel="START. Tap to begin.">
        <View pointerEvents="none" style={[styles.world, { paddingTop: insets.top }]}><PocketBand scene="plan" pose="waving" artWidth={Math.min(width, 420)} greet interactive={false} /></View>
        <Animated.View entering={reduce ? undefined : FadeIn.duration(500)} style={styles.welcomeBrand}>
          <View style={styles.brandLine}><BrandStar size={48} /><Text style={styles.startWord} maxFontSizeMultiplier={1}>START</Text></View>
          <Text style={styles.brandTagline}>Your Pocket Companion</Text>
          <Text style={styles.brandCopy}>for plans, money, ideas, and progress</Text>
          <Text style={[t.caption, { marginTop: spacing.xl }]}>tap anywhere to begin</Text>
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.body, { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.lg }]}>
        <Animated.View entering={reduce ? undefined : FadeInDown.duration(300)} style={{ gap: spacing.xl }}>
          <Starty pose="welcome" size={96} />
          <View style={{ gap: spacing.sm }}>
            <Text style={t.title} accessibilityRole="header">HELLO!</Text>
            <Text style={t.body}>I'm Starty. START keeps your plan, your spending and your ideas together on this phone. Small steps count here.</Text>
          </View>
          <View style={{ gap: spacing.md }}>
            {promises.map((item) => (
              <View key={item.title} style={styles.promise}>
                <View style={styles.promiseIcon}><Icon name={item.icon} size={18} color={colors.wine} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={t.subheading}>{item.title}</Text>
                  <Text style={t.caption}>{item.body}</Text>
                </View>
              </View>
            ))}
          </View>
          <Card>
          <TextField label="What should START call you?" optional value={name} onChangeText={setName} placeholder="Your first name" autoCapitalize="words" returnKeyType="done" onSubmitEditing={finish} maxLength={40} hint="You can change this later in You." />
          </Card>
        </Animated.View>
        <View style={{ flex: 1 }} />
        <Button title={name.trim() ? `Let's go, ${name.trim()}` : "Let's go"} onPress={finish} loading={saving} />
        <Text style={[t.caption, { textAlign: "center", marginTop: spacing.sm }]}>No account needed. Nothing leaves your phone.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  world: { width: "100%", backgroundColor: colors.blushSoft },
  welcomeBrand: { flex: 1, alignItems: "center", justifyContent: "flex-start", paddingHorizontal: spacing.xl, paddingTop: spacing.xxxl * 2 },
  brandLine: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  startWord: { fontFamily: fonts.display, fontSize: 45, color: colors.rose, letterSpacing: 1, textShadowColor: colors.wine, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 },
  brandTagline: { color: colors.wine, fontWeight: "800", fontSize: 23, marginTop: spacing.lg, textAlign: "center" },
  brandCopy: { color: colors.ink, fontSize: 17, lineHeight: 24, maxWidth: 300, textAlign: "center", marginTop: spacing.xs },
  body: { flex: 1, paddingHorizontal: spacing.xl },
  promise: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  promiseIcon: { width: 40, height: 40, borderRadius: 8, backgroundColor: colors.blushSoft, alignItems: "center", justifyContent: "center" },
});
