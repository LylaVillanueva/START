import { useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown, ZoomIn, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFeedback } from "../lib/feedback";
import { Icon } from "./pixel";
import { Button } from "./Button";
import { TrophyArt } from "./TrophyArt";
import { colors, fonts, radii, spacing, type as t } from "../theme";
import { trophyBlurb } from "../features/trophies/trophy-engine";
import { formatPts } from "../features/points/points-engine";
import { haptic } from "../lib/haptics";

const TOAST_MS = 3200;

/** Global, non-blocking toast plus the (rare) trophy celebration. Mounted once at the root. */
export function FeedbackHost() {
  const { toast, dismiss, trophy, closeCelebration } = useFeedback();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismiss, toast.action ? TOAST_MS + 2000 : TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  useEffect(() => { if (trophy) haptic.success(); }, [trophy]);

  return (
    <>
      {toast ? (
        <Animated.View key={toast.id} entering={reduce ? undefined : FadeInDown.duration(200)} exiting={reduce ? undefined : FadeOutDown.duration(160)} pointerEvents="box-none" style={[styles.toastWrap, { bottom: insets.bottom + 84 }]}>
          <View style={styles.toast} accessibilityLiveRegion="polite">
            <View style={[styles.toastMark, toast.tone === "warning" && { backgroundColor: colors.amber }]}><Icon name={toast.tone === "warning" ? "clock" : "check"} size={12} color={colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toastTitle}>{toast.title}</Text>
              {toast.message ? <Text style={styles.toastMessage}>{toast.message}</Text> : null}
            </View>
            {toast.action ? <Pressable onPress={() => { const href = toast.action!.href; dismiss(); router.push(href as never); }} accessibilityRole="button" hitSlop={8} style={styles.toastAction}><Text style={styles.toastActionText}>{toast.action.label}</Text></Pressable> : null}
            <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={10} style={{ padding: 4 }}><Icon name="close" size={12} color={colors.blush} /></Pressable>
          </View>
        </Animated.View>
      ) : null}
      <Modal visible={Boolean(trophy)} transparent animationType={reduce ? "none" : "fade"} onRequestClose={closeCelebration} statusBarTranslucent>
        <View style={styles.scrim}>
          {trophy ? (
            <Animated.View entering={reduce ? undefined : ZoomIn.duration(260)} style={styles.celebration} accessibilityViewIsModal>
              <Text style={t.overline}>NEW TROPHY</Text>
              <TrophyArt id={trophy.id} size={84} />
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

const styles = StyleSheet.create({
  toastWrap: { position: "absolute", left: spacing.lg, right: spacing.lg },
  toast: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.ink, borderRadius: radii.md, paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderBottomWidth: 3, borderBottomColor: "#2C0A16" },
  toastMark: { width: 22, height: 22, borderRadius: 4, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center" },
  toastTitle: { fontFamily: fonts.pixelBold, fontSize: 15, color: colors.white },
  toastMessage: { fontSize: 13, lineHeight: 18, color: "#F6DCE0", marginTop: 1 },
  toastAction: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 4, backgroundColor: "#6A1E36" },
  toastActionText: { fontFamily: fonts.pixelBold, fontSize: 13, color: colors.white },
  scrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  celebration: { width: "100%", maxWidth: 360, alignItems: "center", gap: spacing.md, backgroundColor: colors.cream, borderRadius: radii.lg, padding: spacing.xl, borderBottomWidth: 4, borderBottomColor: colors.blush },
  trophyName: { fontFamily: fonts.display, fontSize: 22, color: colors.roseText, textAlign: "center" },
  actions: { flexDirection: "row", gap: spacing.sm, alignSelf: "stretch", marginTop: spacing.sm },
});
