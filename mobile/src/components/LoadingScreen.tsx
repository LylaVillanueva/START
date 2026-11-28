import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { PocketBand } from "./PocketHero";
import { BrandStar } from "./progress";
import { colors, fonts, radii, spacing, type as t } from "../theme";

/** How long the loading screen stays up at least, so Starty's hello is seen rather than flashed. */
export const LOADING_MIN_MS = 1800;

const STEPS = ["Waking up Starty…", "Opening your plan…", "Getting your day ready…"];

/**
 * The first screen while START opens its data: Starty waves and says "Hi!" in the Plan scene,
 * a pixel bar fills, and one line says what's happening. Under Reduce Motion the bar and text
 * still update, without movement.
 */
export function LoadingScreen() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const fill = useSharedValue(0.08);

  useEffect(() => {
    fill.value = withTiming(1, { duration: reduce ? 0 : LOADING_MIN_MS, easing: Easing.out(Easing.cubic) });
    const timer = setInterval(() => setStep((value) => Math.min(value + 1, STEPS.length - 1)), LOADING_MIN_MS / STEPS.length);
    return () => clearInterval(timer);
  }, [fill, reduce]);

  const barStyle = useAnimatedStyle(() => ({ width: `${Math.round(fill.value * 100)}%` }));

  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(240)} style={styles.content} accessible accessibilityRole="progressbar" accessibilityLabel={`Opening START. ${STEPS[step]}`}>
      <View style={styles.scene}><PocketBand scene="plan" pose="welcome" artWidth={340} greet interactive={false} /></View>
      <Animated.View entering={reduce ? undefined : FadeInDown.delay(150).duration(320)} style={styles.brand}>
        <BrandStar size={40} />
        <Text style={styles.word}>START</Text>
      </Animated.View>
      <Text style={styles.tagline}>small steps, meaningful progress</Text>
      <View style={styles.track}><Animated.View style={[styles.bar, barStyle]} /></View>
      <Text style={styles.step}>{STEPS[step]}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 380, alignItems: "center", gap: spacing.lg },
  scene: { width: "100%", borderRadius: radii.lg, overflow: "hidden", borderWidth: 2, borderColor: colors.wine, borderBottomWidth: 5, backgroundColor: colors.blushSoft },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  word: { fontFamily: fonts.display, fontSize: 36, color: colors.wine, letterSpacing: 1 },
  tagline: { ...t.body, color: colors.muted, textAlign: "center", marginTop: -spacing.sm },
  track: { width: "80%", height: 16, borderRadius: 4, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.wine, overflow: "hidden" },
  bar: { height: "100%", backgroundColor: colors.rose },
  step: { ...t.bodyStrong, color: colors.wine, textAlign: "center" },
});
