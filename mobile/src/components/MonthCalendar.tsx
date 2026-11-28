import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { IconButton } from "./Button";
import { colors, fonts, radii, spacing } from "../theme";
import { formatDay, formatMonth, localDateKey, monthGrid, shiftMonth } from "../lib/dates";

export type DayMark = { /** short text under the number, e.g. "₱120" */ note?: string; /** stronger marker */ emphasis?: boolean };

/**
 * Month grid used by the date field and the spending calendar.
 * Selected = filled rose square; today = wine outline; marked days = dot + note.
 */
export function MonthCalendar({ initialMonth, month: controlledMonth, onMonthChange, selected, onSelect, marks = {}, maxDate, describeMark }: {
  initialMonth?: string; month?: string; onMonthChange?: (month: string) => void; selected: string | null; onSelect: (key: string) => void;
  marks?: Record<string, DayMark>; maxDate?: string; describeMark?: (key: string, mark: DayMark) => string;
}) {
  const [ownMonth, setOwnMonth] = useState(initialMonth ?? localDateKey().slice(0, 7));
  const month = controlledMonth ?? ownMonth;
  const setMonth = (next: string) => { if (onMonthChange) onMonthChange(next); else setOwnMonth(next); };
  const today = localDateKey();
  const canGoForward = !maxDate || shiftMonth(month, 1) <= maxDate.slice(0, 7);
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" label="Previous month" size={40} onPress={() => setMonth(shiftMonth(month, -1))} />
        <Text style={styles.month} accessibilityRole="header" accessibilityLiveRegion="polite">{formatMonth(month)}</Text>
        <IconButton icon="chevronRight" label="Next month" size={40} disabled={!canGoForward} onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {["S", "M", "T", "W", "T", "F", "S"].map((letter, index) => <Text key={index} style={styles.weekday}>{letter}</Text>)}
      </View>
      {monthGrid(month).map((week, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {week.map((key, index) => {
            if (!key) return <View key={`pad-${index}`} style={styles.cell} />;
            const mark = marks[key];
            const isSelected = key === selected;
            const isToday = key === today;
            const disabled = Boolean(maxDate && key > maxDate);
            const label = `${formatDay(key)}${isToday ? ", today" : ""}${mark ? `, ${describeMark ? describeMark(key, mark) : mark.note ?? "has entries"}` : ""}`;
            return (
              <Pressable key={key} disabled={disabled} onPress={() => onSelect(key)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: isSelected, disabled }}
                style={({ pressed }) => [styles.cell, styles.day, isToday && styles.today, isSelected && styles.selected, pressed && { opacity: 0.6 }, disabled && { opacity: 0.3 }]}>
                <Text style={[styles.dayText, isSelected && styles.selectedText]} maxFontSizeMultiplier={1.3}>{Number(key.slice(8))}</Text>
                {mark ? <View style={[styles.dot, isSelected && { backgroundColor: colors.white }, mark.emphasis && !isSelected && { backgroundColor: colors.wine }]} /> : <View style={styles.dotSpace} />}
                {mark?.note ? <Text numberOfLines={1} style={[styles.note, isSelected && styles.selectedText]} maxFontSizeMultiplier={1.1}>{mark.note}</Text> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  month: { fontFamily: fonts.pixelBold, fontSize: 16, color: colors.ink },
  row: { flexDirection: "row", gap: 4 },
  weekday: { flex: 1, textAlign: "center", fontFamily: fonts.display, fontSize: 12, color: colors.muted },
  cell: { flex: 1, minHeight: 50 },
  day: { alignItems: "center", justifyContent: "flex-start", paddingTop: 6, borderRadius: radii.sm, borderWidth: 1.5, borderColor: "transparent" },
  today: { borderColor: colors.wine },
  selected: { backgroundColor: colors.roseStrong, borderColor: colors.roseStrong },
  dayText: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.ink },
  selectedText: { color: colors.white },
  dot: { width: 5, height: 5, backgroundColor: colors.rose, marginTop: 3 },
  dotSpace: { height: 8 },
  note: { fontSize: 9, color: colors.muted, marginTop: 1, paddingHorizontal: 1 },
});
