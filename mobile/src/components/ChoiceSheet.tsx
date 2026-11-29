import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChoice, type ChoiceButton } from "../lib/choice";
import { Button, CloseButton } from "./Button";
import { colors, spacing, type as t } from "../theme";

/**
 * The pop-up behind `ask()`: a bottom sheet with the question and one real button per answer.
 * The "cancel" answer is the last, softer button; the ✕ Close button and tapping outside do the same.
 */
export function ChoiceSheet() {
  const { choice, close } = useChoice();
  const insets = useSafeAreaInsets();
  const cancel = choice?.buttons.find((button) => button.style === "cancel");
  const actions = choice?.buttons.filter((button) => button.style !== "cancel") ?? [];

  function pick(button: ChoiceButton) {
    close();
    void button.onPress?.();
  }

  return (
    <Modal visible={!!choice} transparent animationType="fade" onRequestClose={() => (cancel ? pick(cancel) : close())} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={() => (cancel ? pick(cancel) : close())} accessibilityRole="button" accessibilityLabel={cancel?.text ?? "Close"} />
      {choice ? (
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]} accessibilityViewIsModal>
          <View style={styles.head}>
            <Text style={[t.heading, { flex: 1 }]} accessibilityRole="header">{choice.title}</Text>
            <CloseButton onPress={() => (cancel ? pick(cancel) : close())} />
          </View>
          {choice.message ? <Text style={t.body}>{choice.message}</Text> : null}
          {actions.map((button) => (
            <Button key={button.text} title={button.text} variant={button.style === "destructive" ? "danger" : "primary"} onPress={() => pick(button)} />
          ))}
          <Button title={cancel?.text ?? (actions.length ? "Cancel" : "OK")} variant="secondary" onPress={() => (cancel ? pick(cancel) : close())} />
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: { width: "100%", maxWidth: 560, alignSelf: "center", backgroundColor: colors.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 2, borderBottomWidth: 0, borderColor: colors.wine, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.md },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
