import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CalendarNav } from "./CalendarNav";
import { colors, spacing } from "../theme";
import { formatDay, formatMonth, localDateKey, monthGrid, shiftMonth } from "../lib/dates";

export type DayMark = { /** short text under the day, e.g. "₱120" */ note?: string; emphasis?: boolean };

/**
 * Month grid used by the date picker sheet and the spending calendar.
 * Days are round 40pt targets: selected = filled rose, today = rose outline,
 * marked days = a dot (and an optional short note underneath).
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
  const hasNotes = Object.values(marks).some((mark) => mark.note);

  return (
    <View style={{ gap: spacing.xs }}>
      <CalendarNav title={formatMonth(month)} onPrevious={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} nextDisabled={!canGoForward} />
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <View key={day} style={styles.column}><Text style={styles.weekday}>{day}</Text></View>)}
      </View>
      {monthGrid(month).map((week, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {week.map((key, index) => {
            if (!key) return <View key={`pad-${index}`} style={[styles.column, styles.cell, hasNotes && styles.cellTall]} />;
            const mark = marks[key];
            const isSelected = key === selected;
            const isToday = key === today;
            const disabled = Boolean(maxDate && key > maxDate);
            const label = `${formatDay(key)}${isToday ? ", today" : ""}${mark ? `, ${describeMark ? describeMark(key, mark) : mark.note ?? "has entries"}` : ""}`;
            return (
              // A plain 1/7-wide column holds the button, so dates line up under their weekday on every platform.
              <View key={key} style={styles.column}>
              <Pressable disabled={disabled} onPress={() => onSelect(key)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: isSelected, disabled }}
                style={({ pressed }) => [styles.cell, hasNotes && styles.cellTall, pressed && { opacity: 0.6 }]}>
                <View style={[styles.day, isToday && styles.today, isSelected && styles.selected, disabled && { opacity: 0.3 }]}>
                  <Text style={[styles.dayText, isToday && styles.todayText, isSelected && styles.selectedText]} maxFontSizeMultiplier={1.3}>{Number(key.slice(8))}</Text>
                </View>
                {mark?.note ? <Text numberOfLines={1} style={styles.note} maxFontSizeMultiplier={1.2}>{mark.note}</Text> : mark ? <View style={styles.dot} /> : null}
              </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: "100%", flexDirection: "row", alignItems: "stretch" },
  column: { width: `${100 / 7}%` },
  weekday: { textAlign: "center", fontSize: 12, fontWeight: "600", color: colors.muted, paddingVertical: spacing.xs },
  cell: { width: "100%", height: 46, alignItems: "center", justifyContent: "flex-start", paddingTop: 3 },
  cellTall: { height: 60 },
  day: { width: "100%", maxWidth: 40, aspectRatio: 1, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  today: { borderWidth: 1.5, borderColor: colors.rose },
  todayText: { color: colors.roseText, fontWeight: "700" },
  selected: { backgroundColor: colors.blush, borderColor: colors.wine, borderWidth: 2.5 },
  selectedText: { color: colors.wine, fontWeight: "800" },
  dayText: { fontSize: 16, fontWeight: "500", color: colors.ink, fontVariant: ["tabular-nums"] },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.rose, marginTop: 2 },
  note: { fontSize: 11, fontWeight: "600", color: colors.roseText, marginTop: 1 },
});
