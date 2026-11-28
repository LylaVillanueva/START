import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen, Section, EmptyState, Figure, LinkButton, Divider } from "../../src/components/layout";
import { Button } from "../../src/components/Button";
import { ProgressBar } from "../../src/components/progress";
import { ART } from "../../src/components/illustrations";
import { BudgetMeter, ExpenseRow, statusLabel } from "../../src/features/money/components";
import { getBudgetOverview, hasPreviousMonthBudget } from "../../src/database/repositories/budget-repository";
import { getFeaturedGoal, getPointBreakdown } from "../../src/database/repositories/goal-repository";
import { listRecentExpenses } from "../../src/database/repositories/expense-repository";
import { getPointSummary } from "../../src/database/repositories/points-repository";
import { goalProgress } from "../../src/features/goals/goal-engine";
import { formatPeso, formatPts } from "../../src/features/points/points-engine";
import { formatMonth, localDateKey, monthOf } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { colors, fonts, radii, spacing, type as t } from "../../src/theme";

/**
 * Money separates two kinds of numbers:
 * points (earned in START, virtual) and pesos (real purchases and budgets).
 */
export default function MoneyScreen() {
  const router = useRouter();
  const month = monthOf(localDateKey());
  const { data, error } = useFocusData(async () => {
    const [budget, breakdown, summary, goal, recent, canCopy] = await Promise.all([getBudgetOverview(month), getPointBreakdown(), getPointSummary(), getFeaturedGoal(), listRecentExpenses(4), hasPreviousMonthBudget(month)]);
    return { budget, breakdown, summary, goal, recent, canCopy };
  }, [month]);

  const attention = data?.budget.categories.filter((c) => c.status.state === "over" || c.status.state === "near").sort((a, b) => (a.status.state === "over" ? -1 : 1) - (b.status.state === "over" ? -1 : 1)) ?? [];
  const total = data?.budget.total;
  const totalLabel = total ? statusLabel(total) : null;
  const goal = data?.goal;
  const progress = goal ? goalProgress(goal.allocated_minor, goal.target_minor) : null;

  return (
    <TabScreen title="MONEY" kicker="POINTS & SPENDING">
      <Button title="Log a purchase" icon="plus" onPress={() => router.push("/expenses/new")} accessibilityHint="Record something you bought" />
      {error ? <Text style={[t.body, { color: colors.wine }]} accessibilityRole="alert">{error}</Text> : null}

      <Section title="Your points" action={{ label: "History", onPress: () => router.push("/points") }}>
        <View accessible accessibilityLabel={`Available points: ${formatPts(data?.breakdown.availableMinor ?? 0)}`}>
          <Text style={t.overline}>AVAILABLE</Text>
          <Text style={styles.points} maxFontSizeMultiplier={1.3}>{formatPts(data?.breakdown.availableMinor ?? 0)}</Text>
        </View>
        <View style={styles.figures}>
          <Figure label="FREE TO USE" value={formatPts(Math.max(0, data?.breakdown.freeMinor ?? 0))} caption="not set aside" tone="ink" />
          <Figure label="FOR GOALS" value={formatPts(data?.breakdown.reservedMinor ?? 0)} caption="set aside" tone="rose" />
          <Figure label="ALL-TIME" value={formatPts(data?.summary.lifetimeMinor ?? 0)} caption="ever earned" tone="ink" />
        </View>
        <Text style={t.caption}>Points come from tasks and ideas. They're a way to plan and reward yourself in START — not real money.</Text>
      </Section>

      <Divider />

      <Section title={`${formatMonth(month)} budget`} action={{ label: total?.state === "unset" ? "Set up" : "Edit", onPress: () => router.push("/budget") }}>
        {!data ? null : total && total.state !== "unset" && totalLabel ? (
          <View style={{ gap: spacing.sm }}>
            <View accessible accessibilityLabel={`Monthly budget: ${totalLabel.text}. ${formatPeso(total.spentMinor)} of ${formatPeso(total.limitMinor ?? 0)} spent.`}>
              <Text style={styles.remaining}>{formatPeso(Math.abs(total.remainingMinor ?? 0))}</Text>
              <Text style={t.caption}>{(total.remainingMinor ?? 0) >= 0 ? "left to spend this month" : "over this month's plan"} · {formatPeso(total.spentMinor)} of {formatPeso(total.limitMinor ?? 0)} spent</Text>
            </View>
            <ProgressBar ratio={total.usedRatio} tone={total.state === "over" ? "wine" : total.state === "near" ? "amber" : "sage"} height={12} />
          </View>
        ) : (
          <EmptyState compact sprite={ART.jar} title="No budget for this month yet" body={`You've spent ${formatPeso(total?.spentMinor ?? 0)} so far. A monthly plan shows what's left and warns you before a category runs over.`} action={{ label: data.canCopy ? "Use last month's plan" : "Plan this month", onPress: () => router.push("/budget") }} />
        )}
        {attention.length ? (
          <View style={styles.attention}>
            <Text style={t.overline}>NEEDS A LOOK</Text>
            {attention.slice(0, 3).map((category) => <BudgetMeter key={category.id} name={category.name} status={category.status} onPress={() => router.push("/budget")} />)}
          </View>
        ) : null}
      </Section>

      <Divider />

      <Section title="Saving for" action={goal ? { label: "All goals", onPress: () => router.push("/goals") } : undefined}>
        {goal && progress ? (
          <View style={styles.goal}>
            <Text style={styles.goalTitle} numberOfLines={2}>{goal.title}</Text>
            <ProgressBar ratio={progress.pct / 100} tone="rose" height={12} accessibilityLabel={`${goal.title}: ${progress.pct} percent set aside`} />
            <Text style={t.caption}>{formatPts(goal.allocated_minor)} of {formatPts(goal.target_minor)} set aside · {progress.reached ? "ready when you are" : `${formatPts(progress.remainingMinor)} to go`}</Text>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Button title={progress.reached ? "Open goal" : "Add points"} compact variant="secondary" onPress={() => router.push(`/goals/${goal.id}`)} />
            </View>
          </View>
        ) : data ? (
          <EmptyState compact sprite={ART.flag} title="Give your points a purpose" body="Pick something you'd like and set points aside for it, bit by bit." action={{ label: "Create a goal", onPress: () => router.push("/goals/new") }} />
        ) : null}
      </Section>

      <Divider />

      <Section title="Recent purchases" action={{ label: "Calendar", onPress: () => router.push("/spending") }}>
        {data?.recent.length ? (
          <View>{data.recent.map((expense) => <ExpenseRow key={expense.id} expense={expense} onPress={() => router.push(`/expenses/${expense.id}`)} />)}</View>
        ) : data ? (
          <EmptyState compact sprite={ART.receipt} title="No purchases recorded" body="Log what you buy and START keeps your budget and calendar up to date." />
        ) : null}
        <LinkButton label="Budget & point rules" onPress={() => router.push("/budget")} />
      </Section>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  points: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: colors.wine, textShadowColor: colors.blush, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
  figures: { flexDirection: "row", gap: spacing.md },
  remaining: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, color: colors.ink },
  attention: { gap: spacing.xs, marginTop: spacing.sm },
  goal: { gap: spacing.sm, backgroundColor: colors.paper, borderRadius: radii.md, padding: spacing.lg, borderWidth: 1.5, borderColor: colors.line },
  goalTitle: { fontFamily: fonts.pixelBold, fontSize: 19, color: colors.ink },
});
