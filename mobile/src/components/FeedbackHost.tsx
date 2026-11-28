import { useEffect, useState } from "react";
import { AccessibilityInfo, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { useFeedback } from "../lib/feedback";
import { Icon } from "./pixel";
import { Button, CloseButton } from "./Button";
import { TrophyArt } from "./TrophyArt";
import { Starty } from "./starty/Starty";
import { colors, radii, spacing, type as t } from "../theme";
import { trophyBlurb } from "../features/trophies/trophy-engine";
import { formatPts } from "../features/points/points-engine";
import { haptic } from "../lib/haptics";

const TOAST_MS = 3200;
const CHEER_MS = 2400;

/** Global toast, Starty's task "Congratulations!" pop, and the (rare) trophy celebration. Mounted once at the root. */
export function FeedbackHost() {
  const { toast, dismiss, trophy, closeCelebration } = useFeedback();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduce = useReducedMotion();
  // Ask START has a message bar above the tabs; lift the toast clear of it so typing is never blocked (UX-21).
  const pathname = usePathname();
  const lift = pathname === "/ask" ? 64 : 0;

  // Screen reader users need more time to reach a toast (WCAG 2.2.1): with VoiceOver/TalkBack on,
  // plain toasts stay 10 s and toasts with an action stay until dismissed.
  const [screenReader, setScreenReader] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!toast) return;
    if (screenReader && toast.action) return;
    const timer = setTimeout(dismiss, screenReader ? 10_000 : toast.action ? TOAST_MS + 2000 : TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, dismiss, screenReader]);

  useEffect(() => { if (trophy) haptic.success(); }, [trophy]);

  return (
    <>
      {toast ? (
        <Animated.View key={toast.id} entering={reduce ? undefined : FadeInDown.duration(200)} exiting={reduce ? undefined : FadeOutDown.duration(160)} pointerEvents="box-none" style={[styles.toastWrap, { bottom: insets.bottom + 84 + lift }]}>
          <View style={styles.toast} accessibilityLiveRegion="polite">
            <View style={[styles.toastMark, toast.tone === "warning" && { backgroundColor: colors.amberSoft, borderColor: colors.amber }]}><Icon name={toast.tone === "warning" ? "alert" : "check"} size={12} color={toast.tone === "warning" ? colors.amber : colors.wine} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toastTitle}>{toast.title}</Text>
              {toast.message ? <Text style={styles.toastMessage}>{toast.message}</Text> : null}
            </View>
            {toast.action ? <Pressable onPress={() => { const href = toast.action!.href; dismiss(); router.push(href as never); }} accessibilityRole="button" hitSlop={10} style={styles.toastAction}><Text style={styles.toastActionText}>{toast.action.label}</Text></Pressable> : null}
            <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Dismiss message" hitSlop={12} style={{ padding: 6 }}><Icon name="close" size={14} color={colors.wine} /></Pressable>
          </View>
        </Animated.View>
      ) : null}
      <CheerPop screenReader={screenReader} />
      <Modal visible={Boolean(trophy)} transparent animationType={reduce ? "none" : "fade"} onRequestClose={closeCelebration} statusBarTranslucent>
        <View style={styles.scrim}>
          {trophy ? (
            <Animated.View entering={reduce ? undefined : ZoomIn.duration(260)} style={styles.celebration} accessibilityViewIsModal>
              <View style={styles.closeCorner}><CloseButton onPress={closeCelebration} /></View>
              <Text style={t.overline}>NEW TROPHY</Text>
              <View style={styles.celebrationArt}>
                <Starty pose="celebrating" size={72} />
                <TrophyArt id={trophy.id} size={84} />
              </View>
              <Text style={styles.trophyName} accessibilityRole="header">{trophy.name}</Text>
              <Text style={[t.body, { textAlign: "center" }]}>{trophyBlurb(trophy.id)}</Text>
              <Text style={[t.caption, { textAlign: "center" }]}>Unlocked at {formatPts(trophy.threshold_minor)} earned. It stays yours, even after spending.</Text>
              <View style={styles.actions}>
                <Button title="See collection" variant="secondary" onPress={() => { closeCelebration(); router.push("/trophies"); }} style={{ flex: 1 }} />
                <Button title="Nice" onPress={closeCelebration} style={{ flex: 1 }} />
              </View>
            </Animated.View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

/**
 * Starty pops up, hops and says congratulations after a task is checked off. It closes by itself
 * (later with a screen reader on) or on any tap, and never blocks for long. Reduce Motion: no hop or zoom.
 */
function CheerPop({ screenReader }: { screenReader: boolean }) {
  const { cheer, closeCheer } = useFeedback();
  const reduce = useReducedMotion();
  const hop = useSharedValue(0);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));

  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(closeCheer, screenReader ? 6000 : CHEER_MS);
    if (!reduce) hop.value = withDelay(150, withRepeat(withSequence(withTiming(-14, { duration: 180 }), withTiming(0, { duration: 180 })), 3));
    return () => clearTimeout(timer);
  }, [cheer, closeCheer, screenReader, reduce, hop]);

  if (!cheer) return null;
  return (
    <Animated.View key={cheer.id} entering={reduce ? undefined : FadeIn.duration(140)} exiting={reduce ? undefined : FadeOut.duration(180)} style={styles.cheerLayer}>
      <Pressable onPress={closeCheer} style={styles.cheerScrim} accessibilityRole="button" accessibilityLabel={[cheer.title, cheer.message, cheer.reward, "Close"].filter(Boolean).join(". ")}>
        <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(11)} style={styles.cheerCard}>
          <View style={styles.closeCorner}><CloseButton onPress={closeCheer} /></View>
          <Animated.View style={hopStyle}><Starty pose="celebrating" size={96} /></Animated.View>
          <Text style={styles.cheerTitle}>{cheer.title}</Text>
          <Text style={[t.body, styles.center]}>{cheer.message}</Text>
          {cheer.reward ? <Text style={styles.cheerReward}>{cheer.reward}</Text> : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  closeCorner: { alignSelf: "flex-end", marginTop: -spacing.sm, marginRight: -spacing.sm },
  cheerLayer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  cheerScrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  cheerCard: { width: "100%", maxWidth: 320, alignItems: "center", gap: spacing.sm, backgroundColor: colors.cream, borderRadius: radii.lg, padding: spacing.xl, borderWidth: 2, borderColor: colors.wine, borderBottomWidth: 5 },
  cheerTitle: { fontWeight: "800", fontSize: 24, color: colors.wine, textAlign: "center" },
  cheerReward: { fontWeight: "800", fontSize: 22, fontVariant: ["tabular-nums"], color: colors.ink, backgroundColor: colors.blush, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: 2, overflow: "hidden" },
  celebrationArt: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md },
  toastWrap: { position: "absolute", left: spacing.lg, right: spacing.lg, alignItems: "center" },
  toast: { width: "100%", maxWidth: 520, flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.paper, borderRadius: radii.md, paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderWidth: 2, borderColor: colors.wine, borderBottomWidth: 4 },
  toastMark: { width: 24, height: 24, borderRadius: 4, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine, alignItems: "center", justifyContent: "center" },
  toastTitle: { fontWeight: "700", fontSize: 15, color: colors.ink },
  toastMessage: { fontSize: 14, lineHeight: 19, color: colors.ink, marginTop: 1 },
  toastAction: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 4, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine },
  toastActionText: { fontWeight: "800", fontSize: 14, color: colors.wine },
  scrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  celebration: { width: "100%", maxWidth: 360, alignItems: "center", gap: spacing.md, backgroundColor: colors.cream, borderRadius: radii.lg, padding: spacing.xl, borderBottomWidth: 4, borderBottomColor: colors.blush },
  trophyName: { fontWeight: "800", fontVariant: ["tabular-nums"], fontSize: 22, color: colors.roseText, textAlign: "center" },
  actions: { flexDirection: "row", gap: spacing.sm, alignSelf: "stretch", marginTop: spacing.sm },
});
