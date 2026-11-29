import { useCallback, useRef, useState } from "react";
import { AccessibilityInfo, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import Animated, { FadeInUp, useReducedMotion } from "react-native-reanimated";
import { useFocusEffect, useRouter } from "expo-router";
import { IconButton } from "../../src/components/Button";
import { PocketHero } from "../../src/components/PocketHero";
import { AppHeader } from "../../src/components/AppHeader";
import { StartyAvatar } from "../../src/components/starty/Starty";
import { assistantReply, suggestedQuestions, welcomeMessage, type AssistantReply, type AssistantSnapshot } from "../../src/features/assistant/assistant";
import { buildAssistantSnapshot } from "../../src/features/assistant/snapshot";
import { createTask } from "../../src/database/repositories/task-repository";
import { greetingFor, localDateKey } from "../../src/lib/dates";
import { errorMessage } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, radii, spacing, type as t, inputReset } from "../../src/theme";
import { useResponsiveLayout } from "../../src/lib/useResponsiveLayout";

type Message = { id: number; role: "you" | "start"; text: string; reply?: AssistantReply };

/**
 * A guide, not a chatbot: answers come from rules over the person's own saved data,
 * replies carry links to the screen that can act on them, and nothing leaves the phone.
 */
export default function AskScreen() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const layout = useResponsiveLayout();
  // The conversation keeps a readable width on tablets; header, thread and input share one column edge.
  // A conversation reads best in one narrow column even on a tablet, so Ask keeps 680 pt instead of the two-column width.
  const readingWidth = 680;
  const column = { width: "100%" as const, maxWidth: readingWidth, alignSelf: "center" as const };
  const threadPadding = Math.max(layout.gutter, (layout.width - readingWidth) / 2);
  const scroll = useRef<ScrollViewInstance>(null);
  const [snapshot, setSnapshot] = useState<AssistantSnapshot | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const nextId = useRef(1);
  const asking = useRef(false);

  useFocusEffect(useCallback(() => { buildAssistantSnapshot().then(setSnapshot).catch(() => setSnapshot(null)); }, []));

  async function ask(question: string) {
    const text = question.trim();
    // One question at a time: a repeated tap on Send or a suggestion must not add the same task twice.
    if (!text || asking.current) return;
    asking.current = true;
    setInput("");
    try {
    haptic.tap();
    let current = snapshot ?? (await buildAssistantSnapshot().catch(() => null));
    const userMessage: Message = { id: nextId.current++, role: "you", text };
    let reply: AssistantReply;
    if (!current) reply = { text: "I couldn't read your saved data just now. Try again in a moment.", actions: [] };
    else {
      reply = assistantReply(text, current);
      if (reply.addTaskTitle) {
        try {
          await createTask({ title: reply.addTaskTitle, description: "", scheduledDate: localDateKey(), scheduledTime: null, priority: false, reward: 10 });
          current = await buildAssistantSnapshot();
          setSnapshot(current);
        } catch (e) { reply = { text: `I couldn't add that task: ${errorMessage(e)}`, actions: [] }; }
      }
    }
    setMessages((list) => [...list, userMessage, { id: nextId.current++, role: "start", text: reply.text, reply }]);
    AccessibilityInfo.announceForAccessibility(`START: ${reply.text}`);
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: !reduce }));
    } finally { asking.current = false; }
  }

  const suggestions = snapshot ? suggestedQuestions(snapshot) : [];
  const lastReply = messages[messages.length - 1]?.reply;
  const showFallbackSuggestions = lastReply && !lastReply.actions.length;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppHeader />
      <View style={[styles.header, { paddingTop: spacing.md, paddingHorizontal: layout.gutter }]}>
        <View style={[styles.headerInner, column]}>
          {messages.length ? (
            // Once a conversation starts, the big scene gives way to a small portrait so replies get the room.
            <View style={styles.compactHead}>
              <StartyAvatar pose="thinking" size={40} />
              <View style={{ flex: 1 }}>
                <Text style={t.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>ASK START</Text>
                <Text style={t.caption}>From what's saved in START only. Suggestions, not financial advice.</Text>
              </View>
            </View>
          ) : (
            <PocketHero scene="ask" pose="welcome" compact title="ASK START" subtitle={layout.category === "compact" ? "From what's saved in START only. Suggestions, not financial advice." : "I answer from what's saved in START, not your bank or the internet. Suggestions, not financial advice."} />
          )}
        </View>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={[styles.thread, { paddingHorizontal: threadPadding }]} keyboardShouldPersistTaps="handled" accessibilityLabel="Conversation">
        <View style={styles.startRow}>
          <StartyAvatar pose="welcome" size={32} />
          <View style={[styles.startBubble, styles.bubbleInRow]}>
            <Text style={t.body}>{snapshot ? welcomeMessage(snapshot, greetingFor()) : "Getting your day ready…"}</Text>
          </View>
        </View>
        {messages.map((message) => (
          <Animated.View key={message.id} entering={reduce ? undefined : FadeInUp.duration(180)} style={message.role === "you" ? undefined : styles.startRow}>
          {message.role === "start" ? <StartyAvatar pose={message.reply?.addTaskTitle ? "happy" : "thinking"} size={32} /> : null}
          <View style={message.role === "you" ? styles.youBubble : [styles.startBubble, styles.bubbleInRow]} accessible accessibilityLabel={`${message.role === "you" ? "You" : "START"}: ${message.text}`}>
            <Text style={message.role === "you" ? styles.youText : t.body}>{message.text}</Text>
            {message.reply?.facts?.length ? (
              <View style={styles.facts}>
                {message.reply.facts.map((fact) => (
                  <View key={fact.label} style={styles.fact}><Text style={t.caption}>{fact.label}</Text><Text style={styles.factValue}>{fact.value}</Text></View>
                ))}
              </View>
            ) : null}
            {message.reply?.actions.length ? (
              <View style={styles.actions}>
                {message.reply.actions.map((action) => (
                  <Pressable key={action.href + action.label} onPress={() => router.push(action.href as never)} accessibilityRole="button" style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
                    <Text style={styles.actionText}>{action.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
          </Animated.View>
        ))}
        {(!messages.length || showFallbackSuggestions) && suggestions.length ? (
          <View style={[styles.suggestions, layout.category !== "compact" && layout.fontScale < 1.3 && styles.suggestionsWrap]} accessibilityLabel="Suggested questions">
            {suggestions.map((question) => (
              <Pressable key={question} onPress={() => ask(question)} accessibilityRole="button" style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.6 }]}>
                <Text style={styles.suggestionText}>{question}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.inputBar, { paddingHorizontal: layout.gutter }]}>
        <View style={[styles.inputInner, column]}>
        <TextInput value={input} onChangeText={setInput} placeholder='Ask, or say "add task: …"' placeholderTextColor={colors.muted} returnKeyType="send" onSubmitEditing={() => ask(input)} accessibilityLabel="Ask START a question" style={styles.input} maxLength={200} />
        <IconButton icon="arrowRight" label="Send" tone={input.trim() ? "filled" : "soft"} disabled={!input.trim()} onPress={() => ask(input)} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: { paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.cream },
  headerInner: { flexDirection: "column", alignItems: "stretch", gap: spacing.md },
  thread: { paddingTop: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  compactHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  startRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, maxWidth: "100%" },
  bubbleInRow: { flexShrink: 1, maxWidth: "88%" },
  startBubble: { alignSelf: "flex-start", maxWidth: "90%", backgroundColor: colors.paper, borderRadius: radii.lg, borderTopLeftRadius: radii.xs, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.line },
  youBubble: { alignSelf: "flex-end", maxWidth: "85%", backgroundColor: colors.blush, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radii.lg, borderTopRightRadius: radii.xs, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  youText: { ...t.body, color: colors.ink },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.line },
  fact: { gap: 2 },
  factValue: { fontWeight: "700", fontSize: 15, lineHeight: 20, color: colors.ink, fontVariant: ["tabular-nums"] },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  action: { paddingHorizontal: spacing.md, minHeight: 44, justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine, borderBottomWidth: 3 },
  actionText: { fontWeight: "800", fontSize: 14, color: colors.wine },
  suggestions: { gap: spacing.sm, alignItems: "flex-start", marginTop: spacing.sm },
  suggestionsWrap: { flexDirection: "row", flexWrap: "wrap" },
  suggestion: { paddingHorizontal: spacing.lg, minHeight: 44, justifyContent: "center", borderRadius: radii.pill, borderWidth: 1, borderColor: colors.blush, backgroundColor: colors.blushSoft },
  suggestionText: { fontWeight: "600", fontSize: 15, color: colors.wine },
  inputBar: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paper },
  inputInner: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  input: { ...inputReset, flex: 1, minWidth: 0, minHeight: 44, fontSize: 16, color: colors.ink },
});
