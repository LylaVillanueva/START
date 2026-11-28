import { useEffect, useState } from "react";
import { AccessibilityInfo, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Starty } from "./Starty";
import type { PocketScene } from "./world";
import { Button, CloseButton } from "../Button";
import { assistantReply, type AssistantReply } from "../../features/assistant/assistant";
import { buildAssistantSnapshot } from "../../features/assistant/snapshot";
import { HELPER_INTRO, HELPER_QUESTIONS } from "../../features/companion/helper-questions";
import { colors, radii, spacing, type as t } from "../../theme";

/**
 * Tap Starty → a small sheet where Starty answers questions about the current screen,
 * using the same offline rules as Ask START (nothing leaves the phone, nothing is changed).
 * Each answer can link to the screen where the person can act on it.
 */
export function StartyHelper({ scene, visible, onClose }: { scene: PocketScene; visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [asked, setAsked] = useState<string | null>(null);
  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!visible) { setAsked(null); setReply(null); } }, [visible]);

  async function ask(question: string) {
    if (busy) return;
    setBusy(true);
    setAsked(question);
    try {
      const snapshot = await buildAssistantSnapshot();
      const answer = assistantReply(question, snapshot);
      setReply(answer);
      AccessibilityInfo.announceForAccessibility(`Starty: ${answer.text}`);
    } catch {
      setReply({ text: "I couldn't read your saved data just now. Nothing was changed. Try again in a moment.", actions: [] });
    } finally { setBusy(false); }
  }

  const go = (href: string) => { onClose(); router.push(href as never); };

  return (
    <Modal visible={visible} transparent animationType={reduce ? "none" : "fade"} onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close Starty" />
      <Animated.View entering={reduce ? undefined : FadeInDown.duration(200)} style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]} accessibilityViewIsModal>
        <View style={styles.head}>
          <Starty pose={busy ? "thinking" : reply ? "happy" : "welcome"} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={t.subheading} accessibilityRole="header">Starty</Text>
            <Text style={t.caption}>Answers from what's saved in START only.</Text>
          </View>
          <CloseButton onPress={onClose} />
        </View>
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: spacing.md }} keyboardShouldPersistTaps="handled">
          <View style={styles.bubble}>
            {asked ? <Text style={styles.asked}>{asked}</Text> : null}
            <Text style={t.body} accessibilityLiveRegion="polite">{reply ? reply.text : busy ? "Let me check…" : HELPER_INTRO[scene]}</Text>
            {reply?.facts?.length ? (
              <View style={styles.facts}>
                {reply.facts.map((fact) => <View key={fact.label} style={{ gap: 2 }}><Text style={t.caption}>{fact.label}</Text><Text style={styles.factValue}>{fact.value}</Text></View>)}
              </View>
            ) : null}
            {reply?.actions.length ? (
              <View style={styles.actions}>
                {reply.actions.map((action) => (
                  <Pressable key={action.href + action.label} onPress={() => go(action.href)} accessibilityRole="button" style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
                    <Text style={styles.actionText}>{action.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
          <View style={styles.questions} accessibilityLabel="Questions Starty can answer">
            {HELPER_QUESTIONS[scene].filter((question) => question !== asked).map((question) => (
              <Pressable key={question} onPress={() => ask(question)} disabled={busy} accessibilityRole="button" style={({ pressed }) => [styles.question, pressed && { opacity: 0.6 }]}>
                <Text style={styles.questionText}>{question}</Text>
              </Pressable>
            ))}
            <Button title="Ask something else in Ask START" variant="quiet" compact onPress={() => go("/ask")} />
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.scrim },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.paper, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg, padding: spacing.lg, gap: spacing.md, maxWidth: 640, alignSelf: "center", width: "100%" },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  bubble: { gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg, borderTopLeftRadius: radii.xs, backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line },
  asked: { fontWeight: "700", fontSize: 14, color: colors.roseText },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.line },
  factValue: { fontWeight: "700", fontSize: 15, color: colors.ink, fontVariant: ["tabular-nums"] },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  action: { paddingHorizontal: spacing.md, minHeight: 44, justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine, borderBottomWidth: 3 },
  actionText: { fontWeight: "800", fontSize: 14, color: colors.wine },
  questions: { gap: spacing.sm, alignItems: "flex-start" },
  question: { paddingHorizontal: spacing.lg, minHeight: 44, justifyContent: "center", borderRadius: radii.pill, borderWidth: 1.5, borderBottomWidth: 3, borderColor: colors.wine, backgroundColor: colors.paper },
  questionText: { fontWeight: "600", fontSize: 15, color: colors.wine },
});
