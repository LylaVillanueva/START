import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInUp, useReducedMotion } from "react-native-reanimated";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "../../src/components/Button";
import { BrandStar } from "../../src/components/progress";
import { assistantReply, suggestedQuestions, welcomeMessage, type AssistantReply, type AssistantSnapshot } from "../../src/features/assistant/assistant";
import { buildAssistantSnapshot } from "../../src/features/assistant/snapshot";
import { createTask } from "../../src/database/repositories/task-repository";
import { greetingFor, localDateKey } from "../../src/lib/dates";
import { errorMessage } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, fonts, radii, spacing, type as t } from "../../src/theme";

type Message = { id: number; role: "you" | "start"; text: string; reply?: AssistantReply };

/**
 * A guide, not a chatbot: answers come from rules over the person's own saved data,
 * replies carry links to the screen that can act on them, and nothing leaves the phone.
 */
export default function AskScreen() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const [snapshot, setSnapshot] = useState<AssistantSnapshot | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const nextId = useRef(1);

  useFocusEffect(useCallback(() => { buildAssistantSnapshot().then(setSnapshot).catch(() => setSnapshot(null)); }, []));

  async function ask(question: string) {
    const text = question.trim();
    if (!text) return;
    setInput("");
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
    requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: !reduce }));
  }

  const suggestions = snapshot ? suggestedQuestions(snapshot) : [];
  const lastReply = messages[messages.length - 1]?.reply;
  const showFallbackSuggestions = lastReply && !lastReply.actions.length;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <BrandStar size={36} />
        <View style={{ flex: 1 }}>
          <Text style={t.title} accessibilityRole="header">ASK START</Text>
          <Text style={t.caption}>Answers come from what's saved in START. Works offline.</Text>
        </View>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled" accessibilityLabel="Conversation">
        <View style={styles.startBubble}>
          <Text style={t.body}>{snapshot ? welcomeMessage(snapshot, greetingFor()) : "Getting your day ready…"}</Text>
        </View>
        {messages.map((message) => (
          <Animated.View key={message.id} entering={reduce ? undefined : FadeInUp.duration(180)} style={message.role === "you" ? styles.youBubble : styles.startBubble} accessible accessibilityLabel={`${message.role === "you" ? "You" : "START"}: ${message.text}`}>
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
                  <Pressable key={action.href + action.label} onPress={() => router.push(action.href as never)} accessibilityRole="link" style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}>
                    <Text style={styles.actionText}>{action.label} →</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </Animated.View>
        ))}
        {(!messages.length || showFallbackSuggestions) && suggestions.length ? (
          <View style={styles.suggestions} accessibilityLabel="Suggested questions">
            {suggestions.map((question) => (
              <Pressable key={question} onPress={() => ask(question)} accessibilityRole="button" style={({ pressed }) => [styles.suggestion, pressed && { backgroundColor: colors.blush }]}>
                <Text style={styles.suggestionText}>{question}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput value={input} onChangeText={setInput} placeholder='Ask, or say "add task: …"' placeholderTextColor={colors.muted} returnKeyType="send" onSubmitEditing={() => ask(input)} accessibilityLabel="Ask START a question" style={styles.input} maxLength={200} />
        <IconButton icon="arrowRight" label="Send" tone={input.trim() ? "filled" : "soft"} disabled={!input.trim()} onPress={() => ask(input)} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl - 4, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.line },
  thread: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  startBubble: { alignSelf: "flex-start", maxWidth: "92%", backgroundColor: colors.paper, borderRadius: radii.md, borderTopLeftRadius: 2, padding: spacing.md, gap: spacing.sm, borderLeftWidth: 3, borderLeftColor: colors.rose },
  youBubble: { alignSelf: "flex-end", maxWidth: "85%", backgroundColor: colors.wine, borderRadius: radii.md, borderTopRightRadius: 2, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  youText: { ...t.body, color: colors.white },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.line },
  fact: { gap: 2 },
  factValue: { fontFamily: fonts.pixelBold, fontSize: 15, color: colors.ink },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  action: { paddingHorizontal: spacing.md, minHeight: 36, justifyContent: "center", borderRadius: radii.sm, backgroundColor: colors.blushSoft },
  actionText: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.wine },
  suggestions: { gap: spacing.sm, alignItems: "flex-start", marginTop: spacing.sm },
  suggestion: { paddingHorizontal: spacing.md, minHeight: 40, justifyContent: "center", borderRadius: radii.sm, borderWidth: 1.5, borderColor: colors.blush, backgroundColor: colors.cream },
  suggestionText: { fontFamily: fonts.pixel, fontSize: 15, color: colors.roseText },
  inputBar: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paper },
  input: { flex: 1, minWidth: 0, minHeight: 44, fontSize: 16, color: colors.ink },
});
