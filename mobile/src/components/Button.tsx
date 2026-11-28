import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./pixel";
import { colors, radii, spacing, touch } from "../theme";

type Variant = "primary" | "secondary" | "quiet" | "danger";

/**
 * Every button reads as a button: a filled or outlined shape with a wine edge, never bare text.
 * Labels stay dark (no white text).
 */
const palette: Record<Variant, { bg: string; border: string; text: string }> = {
  primary: { bg: colors.rose, border: colors.wine, text: colors.ink },
  secondary: { bg: colors.blush, border: colors.wine, text: colors.wine },
  quiet: { bg: colors.blushSoft, border: colors.outline, text: colors.wine },
  danger: { bg: colors.paper, border: colors.wine, text: colors.wine },
};

/**
 * Pixel "key" button: a hard bottom edge that presses down on touch.
 * One primary button per view; secondary for alternatives; quiet for links; danger for destructive actions.
 */
export function Button({ title, onPress, variant = "primary", icon, disabled = false, loading = false, accessibilityHint, style, compact = false }: {
  title: string; onPress: () => void; variant?: Variant; icon?: IconName; disabled?: boolean; loading?: boolean; accessibilityHint?: string; style?: StyleProp<ViewStyle>; compact?: boolean;
}) {
  const tone = palette[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      hitSlop={compact ? 6 : 0}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        { backgroundColor: tone.bg, borderColor: tone.border },
        variant === "quiet" && styles.quiet,
        pressed && styles.pressed,
        inactive && styles.disabled,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={tone.text} /> : icon ? <Icon name={icon} size={compact ? 14 : 16} color={tone.text} /> : null}
        <Text style={[styles.text, compact && styles.compactText, { color: tone.text }]} maxFontSizeMultiplier={1.6}>{title}</Text>
      </View>
    </Pressable>
  );
}

/** Square icon-only button with a required accessible label. */
export function IconButton({ icon, label, onPress, tone = "plain", size = 44, disabled = false }: { icon: IconName; label: string; onPress: () => void; tone?: "plain" | "filled" | "soft"; size?: number; disabled?: boolean }) {
  const bg = tone === "filled" ? colors.rose : tone === "soft" ? colors.blush : colors.blushSoft;
  const fg = tone === "filled" ? colors.ink : colors.wine;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} hitSlop={size < touch.min ? (touch.min - size) / 2 : 0}
      style={({ pressed }) => [styles.iconButton, { width: size, height: size, backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.65 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
      <Icon name={icon} size={Math.round(size * 0.42)} color={fg} />
    </Pressable>
  );
}

/** The exit button every pop-up shares: an ✕ with the word "Close", top-right. */
export function CloseButton({ onPress, label = "Close" }: { onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [styles.close, pressed && { opacity: 0.7 }]}>
      <Icon name="close" size={12} color={colors.wine} />
      <Text style={styles.closeText} maxFontSizeMultiplier={1.4}>Close</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 50, borderRadius: radii.md, borderWidth: 2, borderBottomWidth: 4, paddingHorizontal: spacing.lg, justifyContent: "center" },
  compact: { minHeight: 44, paddingHorizontal: spacing.md, borderBottomWidth: 3 },
  quiet: { borderWidth: 1.5, borderBottomWidth: 3, minHeight: touch.min },
  pressed: { borderBottomWidth: 1, transform: [{ translateY: 3 }] },
  disabled: { opacity: 0.45 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  text: { fontSize: 17, lineHeight: 22, fontWeight: "700" },
  compactText: { fontSize: 15, lineHeight: 20, fontWeight: "700" },
  iconButton: { borderRadius: radii.md, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderBottomWidth: 3, borderColor: colors.wine },
  close: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: radii.pill, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine },
  closeText: { fontSize: 14, fontWeight: "800", color: colors.wine },
});
