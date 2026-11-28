import { SectionList, StyleSheet, Text, View } from "react-native";
import { EmptyState, Figure } from "../src/components/layout";
import { ART } from "../src/components/illustrations";
import { listPointTransactions, getPointSummary, type PointTransaction } from "../src/database/repositories/points-repository";
import { getPointBreakdown } from "../src/database/repositories/goal-repository";
import { describeTransactionType, formatPts } from "../src/features/points/points-engine";
import { localDateKey, relativeDayLabel } from "../src/lib/dates";
import { useFocusData } from "../src/lib/hooks";
import { colors, fonts, spacing, type as t } from "../src/theme";

export default function PointsHistoryScreen() {
  const { data } = useFocusData(async () => ({ items: await listPointTransactions(), summary: await getPointSummary(), breakdown: await getPointBreakdown() }));
  const sections = groupByDay(data?.items ?? []);

  return (
    <SectionList
      style={{ backgroundColor: colors.cream }}
      contentContainerStyle={styles.content}
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
          <View style={styles.figures}>
            <Figure label="AVAILABLE" value={formatPts(data?.summary.availableMinor ?? 0)} tone="wine" />
            <Figure label="FREE TO USE" value={formatPts(Math.max(0, data?.breakdown.freeMinor ?? 0))} />
            <Figure label="ALL-TIME" value={formatPts(data?.summary.lifetimeMinor ?? 0)} tone="rose" />
          </View>
          <Text style={t.caption}>Available = everything earned minus everything spent. All-time counts only what you earned, so spending never lowers it.</Text>
        </View>
      }
      ListEmptyComponent={data ? <EmptyState sprite={ART.scroll} title="No points yet" body="Finish a task or save an idea, and your first points show up here." /> : null}
      renderSectionHeader={({ section }) => <Text style={styles.day} accessibilityRole="header">{section.title.toUpperCase()}</Text>}
      renderItem={({ item }) => {
        const positive = item.signed_amount_minor > 0;
        return (
          <View style={styles.row} accessible accessibilityLabel={`${describeTransactionType(item.transaction_type)}: ${item.description}. ${positive ? "Plus" : "Minus"} ${formatPts(Math.abs(item.signed_amount_minor))}`}>
            <View style={[styles.sign, positive ? styles.signPlus : styles.signMinus]}><Text style={[styles.signText, positive && { color: colors.white }]}>{positive ? "+" : "−"}</Text></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={t.bodyStrong} numberOfLines={2}>{item.description}</Text>
              <Text style={t.caption}>{describeTransactionType(item.transaction_type)} · {new Date(item.created_at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}</Text>
            </View>
            <Text style={[styles.amount, !positive && { color: colors.ink }]}>{positive ? "+" : "−"}{formatPts(Math.abs(item.signed_amount_minor))}</Text>
          </View>
        );
      }}
    />
  );
}

function groupByDay(items: PointTransaction[]) {
  const today = localDateKey();
  const map = new Map<string, PointTransaction[]>();
  for (const item of items) {
    const key = localDateKey(new Date(item.created_at));
    map.set(key, [...(map.get(key) ?? []), item]);
  }
  return [...map.entries()].map(([key, data]) => ({ title: relativeDayLabel(key, today), data }));
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  figures: { flexDirection: "row", gap: spacing.md },
  day: { ...t.overline, marginTop: spacing.lg, marginBottom: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line },
  sign: { width: 26, height: 26, borderRadius: 5, alignItems: "center", justifyContent: "center" },
  signPlus: { backgroundColor: colors.rose },
  signMinus: { backgroundColor: colors.blushSoft },
  signText: { fontFamily: fonts.display, fontSize: 14, color: colors.wine },
  amount: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.roseText },
});
