import { Pressable, StyleSheet, Text, View } from "react-native";
import { ProgressBar } from "../../components/progress";
import { colors, spacing, type as t } from "../../theme";
import type { ExpenseRecord } from "../../database/repositories/expense-repository";
import type { BudgetStatus } from "./budget-engine";
import { formatPeso, formatPts } from "../points/points-engine";
import { relativeDayLabel } from "../../lib/dates";
import { useResponsiveLayout } from "../../lib/useResponsiveLayout";

/** Status shown with text + symbol + colour, never colour alone. */
export function statusLabel(status: BudgetStatus): { text: string; symbol: string; tone: "sage" | "amber" | "wine" | "rose" } {
  switch (status.state) {
    case "over": return { text: `${formatPeso(-(status.remainingMinor ?? 0))} over plan`, symbol: "!", tone: "wine" };
    case "near": return { text: `${formatPeso(status.remainingMinor ?? 0)} left · close to limit`, symbol: "▲", tone: "amber" };
    case "on_track": return { text: `${formatPeso(status.remainingMinor ?? 0)} left`, symbol: "●", tone: "sage" };
    default: return { text: `${formatPeso(status.spentMinor)} spent · no limit`, symbol: "○", tone: "rose" };
  }
}

const toneColor = { sage: colors.sage, amber: colors.amber, wine: colors.wine, rose: colors.muted };

export function BudgetMeter({ name, status, onPress }: { name: string; status: BudgetStatus; onPress?: () => void }) {
  const label = statusLabel(status);
  // The category name and its status share a line only when both fit; otherwise the status goes underneath.
  const { stackRowDetails } = useResponsiveLayout();
  const statusText = <Text style={[styles.status, { color: toneColor[label.tone] }, !stackRowDetails && { textAlign: "right", flexShrink: 1 }]}>{label.symbol} {label.text}</Text>;
  const body = (
    <View style={{ gap: 6 }}>
      <View style={[styles.meterHead, stackRowDetails && { flexDirection: "column", alignItems: "flex-start", gap: 2 }]}>
        <Text style={[t.bodyStrong, !stackRowDetails && { flex: 1 }]} numberOfLines={2}>{name}</Text>
        {statusText}
      </View>
      {status.limitMinor ? <ProgressBar ratio={status.usedRatio} tone={label.tone === "rose" ? "rose" : label.tone} height={8} /> : null}
      {status.limitMinor ? <Text style={t.caption}>{formatPeso(status.spentMinor)} of {formatPeso(status.limitMinor)}</Text> : null}
    </View>
  );
  const a11y = `${name}: ${label.text}${status.limitMinor ? `. ${formatPeso(status.spentMinor)} of ${formatPeso(status.limitMinor)} spent` : ""}`;
  if (!onPress) return <View accessible accessibilityLabel={a11y} style={styles.meter}>{body}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} style={({ pressed }) => [styles.meter, pressed && { opacity: 0.6 }]}>{body}</Pressable>;
}

export function ExpenseRow({ expense, onPress, showDate = true }: { expense: ExpenseRecord; onPress: () => void; showDate?: boolean }) {
  const meta = [showDate ? relativeDayLabel(expense.purchase_date) : null, expense.purchase_time, expense.payment_method_name].filter(Boolean).join(" · ");
  const deducted = Boolean(expense.point_transaction_id);
  const { stackRowDetails } = useResponsiveLayout();
  const figures = (
    <View style={[styles.figures, stackRowDetails && styles.figuresStacked]}>
      <Text style={t.amount}>{formatPeso(expense.amount_minor)}</Text>
      <Text style={[styles.ptsTag, !stackRowDetails && { textAlign: "right" }]}>{deducted ? `−${formatPts(expense.amount_minor)}` : "budget only"}</Text>
    </View>
  );
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${expense.description || expense.category_name}, ${formatPeso(expense.amount_minor)}, ${meta}${deducted ? `, took ${formatPts(expense.amount_minor)}` : ", budget only"}`} accessibilityHint="Opens the purchase to edit or remove it"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.blushSoft }]}>
      <View style={styles.catMark}><Text style={styles.catLetter}>{expense.category_name[0]}</Text></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={t.bodyStrong} numberOfLines={2}>{expense.description || expense.category_name}</Text>
        <Text style={t.caption} numberOfLines={2}>{expense.description ? `${expense.category_name} · ` : ""}{meta}</Text>
        {stackRowDetails ? figures : null}
      </View>
      {stackRowDetails ? null : figures}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  meter: { paddingVertical: spacing.sm },
  meterHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  status: { fontWeight: "600", fontSize: 13, lineHeight: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 60, paddingVertical: spacing.sm },
  figures: { alignItems: "flex-end", gap: 2, flexShrink: 0, maxWidth: "48%" },
  figuresStacked: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: spacing.sm, maxWidth: "100%", marginTop: 2 },
  catMark: { width: 36, height: 36, borderRadius: 6, backgroundColor: colors.blushSoft, alignItems: "center", justifyContent: "center" },
  catLetter: { fontWeight: "800", fontVariant: ["tabular-nums"], fontSize: 15, color: colors.roseText },
  ptsTag: { fontSize: 12, color: colors.muted },
});
