import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CalendarNav } from "../src/components/CalendarNav";
import { useRouter } from "expo-router";
import { SpendingCalendar } from "../src/features/money/SpendingCalendar";
import { Card, Columns, Divider, EmptyState, Row, Section, StackScreen } from "../src/components/layout";
import { useResponsiveLayout } from "../src/lib/useResponsiveLayout";
import { Segmented } from "../src/components/fields";
import { Button } from "../src/components/Button";
import { ExpenseRow } from "../src/features/money/components";
import { listExpensesForMonth } from "../src/database/repositories/expense-repository";
import { totalsByDate } from "../src/features/money/budget-engine";
import { formatPeso } from "../src/features/points/points-engine";
import { formatDay, formatMonth, localDateKey, monthOf, shiftMonth } from "../src/lib/dates";
import { useFocusData } from "../src/lib/hooks";
import { spacing, type as t } from "../src/theme";

export default function SpendingScreen() {
  const router = useRouter();
  const today = localDateKey();
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState<string | null>(today);
  const { data } = useFocusData(() => listExpensesForMonth(month), [month]);
  // Calendar cells can't grow with very large text, so a readable list is offered (and chosen by default at large text sizes).
  const layout = useResponsiveLayout();
  const [view, setView] = useState<"calendar" | "list">(layout.fontScale >= 1.35 ? "list" : "calendar");

  const totals = totalsByDate(data ?? []);
  const counts: Record<string, number> = {};
  for (const item of data ?? []) counts[item.purchase_date] = (counts[item.purchase_date] ?? 0) + 1;
  const describe = (key: string) => `${counts[key] ?? 0} ${counts[key] === 1 ? "purchase" : "purchases"}, total spending ${formatPeso(totals[key])}`;
  const monthTotal = Object.values(totals).reduce((sum, value) => sum + value, 0);
  const dayItems = (data ?? []).filter((item) => item.purchase_date === selected);
  const daysWithSpending = Object.keys(totals).length;
  const changeMonth = (next: string) => { setMonth(next); setSelected(next === monthOf(today) ? today : null); };

  return (
    <StackScreen gap={spacing.lg}>
      <Columns main={<>
      <Segmented accessibilityLabel="Show spending as" value={view} onChange={setView} options={[{ value: "calendar", label: "Calendar" }, { value: "list", label: "List by day" }]} />

      <Card style={{ gap: spacing.md, paddingHorizontal: layout.category === "compact" ? spacing.sm : spacing.md }}>
        <CalendarNav title={formatMonth(month)} subtitle={daysWithSpending ? `${formatPeso(monthTotal)} spent on ${daysWithSpending} ${daysWithSpending === 1 ? "day" : "days"}` : "No purchases recorded"}
          accessibilityLabel={`${formatMonth(month)}: ${formatPeso(monthTotal)} spent across ${daysWithSpending} days.`}
          onPrevious={() => changeMonth(shiftMonth(month, -1))} onNext={() => changeMonth(shiftMonth(month, 1))} nextDisabled={month >= monthOf(today)} />
        {view === "calendar" ? (
          <SpendingCalendar month={month} selected={selected} onSelect={setSelected} totals={totals} counts={counts} maxDate={today} />
        ) : Object.keys(totals).length ? (
          <View>
            {Object.entries(totals).sort((x, y) => y[0].localeCompare(x[0])).map(([key, minor], index) => {
              const count = counts[key] ?? 0;
              return (
                <View key={key}>
                  {index ? <Divider /> : null}
                  <Row title={formatDay(key, { weekday: "short", month: "short", day: "numeric" })} subtitle={`${count} ${count === 1 ? "purchase" : "purchases"}${key === selected ? " · showing below" : ""}`}
                    trailing={<Text style={styles.listTotal}>{formatPeso(minor)}</Text>} onPress={() => setSelected(key)} accessibilityLabel={`${formatDay(key)}, ${describe(key)}`} accessibilityHint="Shows that day's purchases below" />
                </View>
              );
            })}
          </View>
        ) : <Text style={[t.caption, { paddingVertical: spacing.md, textAlign: "center" }]}>No purchases recorded in {formatMonth(month)}.</Text>}
      </Card>
      </>} side={<>
      {selected ? (
        <Section title={`${formatDay(selected)}${totals[selected] ? ` · ${formatPeso(totals[selected])}` : ""}`}>
          {dayItems.length ? dayItems.map((expense, index) => <View key={expense.id}>{index ? <Divider inset={48} /> : null}<ExpenseRow expense={expense} showDate={false} onPress={() => router.push(`/expenses/${expense.id}`)} /></View>) : (
            <EmptyState compact starty="wallet" title="Nothing recorded this day" body="Log a purchase if you bought something." />
          )}
          <Button title="Log a purchase for this day" variant="secondary" icon="plus" compact style={{ marginTop: spacing.md }} onPress={() => router.push({ pathname: "/expenses/new", params: { date: selected } })} />
        </Section>
      ) : <Text style={[t.caption, { textAlign: "center" }]}>Pick a day to see what you bought.</Text>}
      </>} />
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  listTotal: { ...t.amount, fontSize: 16 },
});
