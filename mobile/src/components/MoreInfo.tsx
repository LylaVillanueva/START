import { useState, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./pixel";
import { colors, radii, spacing } from "../theme";

/**
 * Explanations stay one tap away instead of making every card tall: a small "How it works"
 * button that opens the text in place. Screen readers hear whether it's expanded.
 */
export function MoreInfo({ label = "How it works", children }: PropsWithChildren<{ label?: string }>) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => setOpen((value) => !value)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} hitSlop={6}
        style={({ pressed }) => [styles.toggle, pressed && { opacity: 0.7 }]}>
        <View style={styles.mark}><Text style={styles.markText}>i</Text></View>
        <Text style={styles.label} maxFontSizeMultiplier={1.4}>{open ? "Hide" : label}</Text>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={10} color={colors.wine} />
      </Pressable>
      {open ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  toggle: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 36, paddingHorizontal: 12, borderRadius: radii.pill, backgroundColor: colors.blushSoft, borderWidth: 1.5, borderColor: colors.wine },
  mark: { width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: colors.blush, borderWidth: 1, borderColor: colors.wine },
  markText: { fontSize: 12, lineHeight: 14, fontWeight: "800", color: colors.wine },
  label: { fontSize: 14, fontWeight: "800", color: colors.wine },
  body: { gap: spacing.xs, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.field },
});
