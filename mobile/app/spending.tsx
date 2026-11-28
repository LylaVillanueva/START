import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { MonthCalendar, type DayMark } from "../src/components/MonthCalendar";
import { EmptyState } from "../src/components/layout";
import { Button } from "../src/components/Button";
import { ART } from "../src/components/illustrations";
import { ExpenseRow } from "../src/features/money/components";
import { listExpensesForMonth } from "../src/database/repositories/expense-repository";
import { totalsByDate } from "../src/features/money/budget-engine";
import { formatPeso } from "../src/features/points/points-engine";
import { formatDay, formatMonth, localDateKey, monthOf } from "../src/lib/dates";
import { useFocusData } from "../src/lib/hooks";
import { colors, fonts, spacing, type as t } from "../src/theme";

/** Short label that fits a calendar cell: ₱85, ₱1.2k, ₱12k. */
function compactPeso(minor: number) {
  const value = minor / 100;
  if (value >= 10000) return `₱${Math.round(value / 1000)}k`;
  if (value >= 1000) return `₱${(value / 1000).toFixed(1)}k`;
  return `₱${Math.round(value)}`;
}

export default function SpendingScreen() {
  const router = useRouter();
  const today = localDateKey();
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState<string | null>(today);
  const { data } = useFocusData(() => listExpensesForMonth(month), [month]);

  const totals = totalsByDate(data ?? []);
  const marks: Record<string, DayMark> = Object.fromEntries(Object.entries(totals).map(([key, minor]) => [key, { note: compactPeso(minor) }]));
  const monthTotal = Object.values(totals).reduce((sum, value) => sum + value, 0);
  const busiest = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  const dayItems = (data ?? []).filter((item) => item.purchase_date === selected);
  const daysWithSpending = Object.keys(totals).length;

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={styles.content}>
      <MonthCalendar month={month} onMonthChange={(next) => { setMonth(next); setSelected(next === monthOf(today) ? today : null); }} selected={selected} onSelect={setSelected} marks={marks} maxDate={today}
        describeMark={(key) => `${formatPeso(totals[key])} spent`} />

      <View style={styles.summary} accessible accessibilityLabel={`${formatMonth(month)}: ${formatPeso(monthTotal)} across ${daysWithSpending} days.`}>
        <View style={{ flex: 1 }}>
          <Text style={t.overline}>{formatMonth(month).toUpperCase()}</Text>
          <Text style={styles.total}>{formatPeso(monthTotal)}</Text>
        </View>
        <Text style={[t.caption, { flex: 1, textAlign: "right" }]}>{daysWithSpending ? `${daysWithSpending} ${daysWithSpending === 1 ? "day" : "days"} with purchases${busiest ? `\nMost on ${formatDay(busiest[0], { month: "short", day: "numeric" })}` : ""}` : "No purchases this month"}</Text>
      </View>

      {selected ? (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.dayHead}>
            <Text style={t.heading}>{formatDay(selected)}</Text>
            {totals[selected] ? <Text style={styles.dayTotal}>{formatPeso(totals[selected])}</Text> : null}
          </View>
          {dayItems.length ? dayItems.map((expense) => <ExpenseRow key={expense.id} expense={expense} showDate={false} onPress={() => router.push(`/expenses/${expense.id}`)} />) : (
            <EmptyState compact sprite={ART.receipt} title="Nothing recorded this day" body="If you bought something, add it so your budget stays accurate." />
          )}
          <Button title="Log a purchase for this day" variant="secondary" icon="plus" compact onPress={() => router.push({ pathname: "/expenses/new", params: { date: selected } })} />
        </View>
      ) : <Text style={[t.caption, { textAlign: "center" }]}>Pick a day to see what you bought.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  total: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  dayHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  dayTotal: { fontFamily: fonts.pixelBold, fontSize: 16, color: colors.roseText },
});
