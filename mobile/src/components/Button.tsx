import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./pixel";
import { colors, fonts, radii, spacing, touch } from "../theme";

type Variant = "primary" | "secondary" | "quiet" | "danger";

const palette: Record<Variant, { bg: string; edge: string; text: string }> = {
  primary: { bg: colors.roseStrong, edge: colors.wine, text: colors.white },
  secondary: { bg: colors.blushSoft, edge: colors.blush, text: colors.wine },
  quiet: { bg: "transparent", edge: "transparent", text: colors.roseText },
  danger: { bg: colors.paper, edge: colors.line, text: colors.wine },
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
        { backgroundColor: tone.bg, borderBottomColor: tone.edge, borderColor: variant === "danger" ? colors.line : tone.bg },
        variant === "quiet" && styles.quiet,
        pressed && variant !== "quiet" && styles.pressed,
        pressed && variant === "quiet" && { opacity: 0.6 },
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
  const bg = tone === "filled" ? colors.roseStrong : tone === "soft" ? colors.blushSoft : "transparent";
  const fg = tone === "filled" ? colors.white : colors.wine;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} hitSlop={size < touch.min ? (touch.min - size) / 2 : 0}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: radii.md, backgroundColor: bg, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.4 : pressed ? 0.65 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
      <Icon name={icon} size={Math.round(size * 0.42)} color={fg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 50, borderRadius: radii.md, borderWidth: 1, borderBottomWidth: 4, paddingHorizontal: spacing.lg, justifyContent: "center" },
  compact: { minHeight: 38, paddingHorizontal: spacing.md, borderBottomWidth: 3 },
  quiet: { borderBottomWidth: 0, borderWidth: 0, minHeight: touch.min, paddingHorizontal: spacing.sm },
  pressed: { borderBottomWidth: 1, transform: [{ translateY: 3 }] },
  disabled: { opacity: 0.45 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  text: { fontFamily: fonts.pixelBold, fontSize: 16, lineHeight: 20 },
  compactText: { fontSize: 14 },
});
