import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "../../theme";
import { formatDay, localDateKey, monthGrid } from "../../lib/dates";
import { formatPeso } from "../points/points-engine";

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** Short label for a day's total: ₱85, ₱1.2k, ₱12k. */
export function compactPeso(minor: number) {
  const value = minor / 100;
  if (value >= 10000) return `₱${Math.round(value / 1000)}k`;
  if (value >= 1000) return `₱${(value / 1000).toFixed(1)}k`;
  return `₱${Math.round(value)}`;
}

/**
 * Month grid in the style of the iPhone Calendar app: weekday letters, plain day numbers
 * in an even grid with a thin line above each week, and a dot under days with purchases.
 *   - Tapped day: filled pink circle, dark bold number (no white text).
 *   - Today: a wine ring around the number — kept when today is also the tapped day.
 *   - Future days: dimmed and not tappable.
 * Amounts aren't squeezed into cells; the selected day's details below show them.
 *
 * Columns: every weekday letter and every day sits in a plain View that is exactly 1/7 of the
 * row wide (a percentage, so nothing depends on measuring or on the button's own size).
 * The tap target fills that column, so a date always sits under its weekday letter.
 */
export function SpendingCalendar({ month, selected, onSelect, totals, counts, maxDate }: {
  month: string; selected: string | null; onSelect: (key: string) => void; totals: Record<string, number>; counts: Record<string, number>; maxDate: string;
}) {
  const today = localDateKey();
  return (
    <View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {LETTERS.map((letter, index) => (
          <View key={index} style={styles.column}><Text style={styles.weekday} maxFontSizeMultiplier={1.3}>{letter}</Text></View>
        ))}
      </View>
      {monthGrid(month).map((week, rowIndex) => (
        <View key={rowIndex} style={[styles.row, styles.week]}>
          {week.map((key, index) => {
            if (!key) return <View key={`pad-${index}`} style={styles.column} />;
            const minor = totals[key] ?? 0;
            const isSelected = key === selected;
            const isToday = key === today;
            const future = key > maxDate;
            const count = counts[key] ?? 0;
            const label = `${formatDay(key)}${isToday ? ", today" : ""}, ${minor ? `${count} ${count === 1 ? "purchase" : "purchases"}, total spending ${formatPeso(minor)}` : "no purchases"}`;
            return (
              <View key={key} style={[styles.column, future && styles.future]}>
                <Pressable disabled={future} onPress={() => onSelect(key)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: isSelected, disabled: future }}
                  style={({ pressed }) => [styles.day, pressed && !isSelected && styles.pressed]}>
                  <View style={[styles.circle, isSelected && styles.circleSelected, isToday && styles.circleToday]}>
                    <Text style={[styles.number, isToday && styles.numberToday, isSelected && styles.numberSelected]} maxFontSizeMultiplier={1.3}>{Number(key.slice(8))}</Text>
                  </View>
                  <View style={[styles.dot, minor ? styles.dotOn : null]} />
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
      <Text style={styles.legend}>● a day with purchases · tap any day to see what you bought</Text>
    </View>
  );
}

const CIRCLE = 36;

const styles = StyleSheet.create({
  row: { flexDirection: "row", width: "100%" },
  week: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: colors.line },
  column: { width: `${100 / 7}%`, alignItems: "center" },
  weekday: { fontSize: 12, fontWeight: "700", color: colors.muted, paddingBottom: spacing.sm, textAlign: "center" },
  day: { width: "100%", alignItems: "center", paddingTop: 6, paddingBottom: 4, minHeight: 56 },
  future: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "transparent" },
  circleSelected: { backgroundColor: colors.rose },
  circleToday: { borderColor: colors.wine },
  number: { fontSize: 17, lineHeight: 22, fontWeight: "500", color: colors.ink, textAlign: "center", fontVariant: ["tabular-nums"], includeFontPadding: false },
  numberToday: { color: colors.wine, fontWeight: "700" },
  numberSelected: { color: colors.ink, fontWeight: "800" },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
  dotOn: { backgroundColor: colors.wine },
  legend: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: spacing.sm },
});
