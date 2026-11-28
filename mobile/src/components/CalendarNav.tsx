import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./pixel";
import { colors, fonts, radii, spacing } from "../theme";

/**
 * The header every calendar shares: a ← button on the left, the month (or week) in the pixel
 * font in the middle, a → button on the right. Arrows are rose on soft rounded squares.
 */
export function CalendarNav({ title, subtitle, onPrevious, onNext, nextDisabled = false, unit = "month", accessibilityLabel }: {
  title: string; subtitle?: string; onPrevious: () => void; onNext: () => void; nextDisabled?: boolean; unit?: "month" | "week"; accessibilityLabel?: string;
}) {
  return (
    <View style={styles.nav}>
      <ArrowButton icon="arrowLeft" label={`Previous ${unit}`} onPress={onPrevious} />
      <View style={styles.middle} accessible accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={accessibilityLabel ?? title}>
        <Text style={styles.title} maxFontSizeMultiplier={1.3}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle} maxFontSizeMultiplier={1.4}>{subtitle}</Text> : null}
      </View>
      <ArrowButton icon="arrowRight" label={`Next ${unit}`} onPress={onNext} disabled={nextDisabled} />
    </View>
  );
}

function ArrowButton({ icon, label, onPress, disabled = false }: { icon: "arrowLeft" | "arrowRight"; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} hitSlop={4}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed, disabled && styles.disabled]}>
      <Icon name={icon} size={22} color={colors.roseStrong} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  middle: { flex: 1, alignItems: "center", gap: 2 },
  title: { fontFamily: fonts.display, fontSize: 15, color: colors.wine, textAlign: "center" },
  subtitle: { fontSize: 13, color: colors.muted, textAlign: "center" },
  arrow: { width: 44, height: 44, borderRadius: radii.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.blush },
  pressed: { backgroundColor: colors.blushSoft, transform: [{ scale: 0.95 }] },
  disabled: { opacity: 0.35 },
});
