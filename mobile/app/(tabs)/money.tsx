import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen, Section, EmptyState, FigureGroup, Divider, Columns } from "../../src/components/layout";
import { Segmented } from "../../src/components/fields";
import { Button } from "../../src/components/Button";
import { ProgressBar } from "../../src/components/progress";
import { BudgetMeter, ExpenseRow, statusLabel } from "../../src/features/money/components";
import { getBudgetOverview, hasPreviousMonthBudget } from "../../src/database/repositories/budget-repository";
import { getFeaturedGoal, getPointBreakdown } from "../../src/database/repositories/goal-repository";
import { listRecentExpenses } from "../../src/database/repositories/expense-repository";
import { getPointSummary } from "../../src/database/repositories/points-repository";
import { goalProgress } from "../../src/features/goals/goal-engine";
import { formatPeso, formatPts } from "../../src/features/points/points-engine";
import { formatMonth, localDateKey, monthOf } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { colors, spacing, type as t } from "../../src/theme";
import { useResponsiveLayout } from "../../src/lib/useResponsiveLayout";
import { moneyLine } from "../../src/features/companion/lines";
import { MoreInfo } from "../../src/components/MoreInfo";
import { PixelSprite } from "../../src/components/pixel";
import { PIXEL_PALETTE } from "../../src/components/starty/art";

/** Small treasure chest beside the featured goal: a destination, not a bank balance. */
const CHEST = [".ooooooo.", "obbbbbbbo", "ooooyoooo", "obbbybbbo", "oBBBBBBBo", "ooooooooo"];

/** "−1,234.50 pts" → number and unit, so the unit can be styled smaller and wrap on its own. */
function ptsNumber(minor: number) { return formatPts(minor).replace(/ pts?$/, ""); }
function ptsUnit(minor: number) { return formatPts(minor).endsWith(" pt") ? "pt" : "pts"; }

/**
 * Money holds two different things, so it shows them one at a time:
 *  - Spending: real pesos you recorded (budget, categories, purchases).
 *  - Points: rewards earned in START (not money), and the goals you set them aside for.
 * The switch is labelled with the unit, and each view says plainly what its numbers are.
 */
export default function MoneyScreen() {
  const router = useRouter();
  // On tablets the main action keeps a comfortable size instead of stretching across the window.
  const { category } = useResponsiveLayout();
  const wide = category === "medium" || category === "expanded";
  const month = monthOf(localDateKey());
  const [view, setView] = useState<"spending" | "points">("spending");
  const { data, error } = useFocusData(async () => {
    const [budget, breakdown, summary, goal, recent, canCopy] = await Promise.all([getBudgetOverview(month), getPointBreakdown(), getPointSummary(), getFeaturedGoal(), listRecentExpenses(4), hasPreviousMonthBudget(month)]);
    return { budget, breakdown, summary, goal, recent, canCopy };
  }, [month]);

  const attention = data?.budget.categories.filter((c) => c.status.state === "over" || c.status.state === "near").sort((a, b) => (a.status.state === "over" ? -1 : 1) - (b.status.state === "over" ? -1 : 1)) ?? [];
  const total = data?.budget.total;
  const goal = data?.goal;
  const progress = goal ? goalProgress(goal.allocated_minor, goal.target_minor) : null;
  const rank = { over: 0, near: 1, on_track: 2, unset: 3 } as const;
  const shownCategories = (data?.budget.categories ?? []).filter((c) => c.status.limitMinor || c.status.spentMinor > 0).sort((a, b) => rank[a.status.state] - rank[b.status.state]);
  const companion = data && total ? moneyLine({ state: total.state, remainingMinor: total.remainingMinor ?? null, closest: attention[0] ? { name: attention[0].name, state: attention[0].status.state, remainingMinor: attention[0].status.remainingMinor ?? null } : undefined }) : null;
  const remaining = total?.remainingMinor ?? 0;
  const status = total ? statusLabel(total) : null;

  return (
    <TabScreen scene="money" pose={view === "points" ? "map" : companion?.pose} kicker={formatMonth(month)} title="MONEY"
      subtitle={view === "points" ? "Points are rewards you earn in START. They aren't money." : companion?.text}>
      <Segmented accessibilityLabel="Show" value={view} onChange={setView} options={[{ value: "spending", label: "₱ Spending" }, { value: "points", label: "★ Points" }]} />
      {error ? <Text style={[t.body, { color: colors.wine }]} accessibilityRole="alert">{error}</Text> : null}

      {view === "spending" ? (
        <>
          <Button title="Log a purchase" icon="plus" onPress={() => router.push("/expenses/new")} accessibilityHint="Record something you bought" style={wide ? styles.primaryWide : undefined} />
          <Columns main={<>
          <Section title={`${formatMonth(month)} budget`} action={total && total.state !== "unset" ? { label: "Edit", onPress: () => router.push("/budget") } : undefined}>
            {!data ? null : total && total.state !== "unset" && status ? (
              <View style={{ gap: spacing.md }}>
                {/* Three plain numbers instead of one big figure that needs a caption to make sense. */}
                <FigureGroup figures={[
                  { label: "Spent", value: formatPeso(total.spentMinor), tone: "ink" },
                  { label: "Budget", value: formatPeso(total.limitMinor ?? 0), tone: "ink" },
                  remaining >= 0 ? { label: "Left", value: formatPeso(remaining), tone: total.state === "near" ? "amber" : "sage" } : { label: "Over by", value: formatPeso(-remaining), tone: "wine" },
                ]} />
                <ProgressBar ratio={total.usedRatio} tone={total.state === "over" ? "wine" : total.state === "near" ? "amber" : "sage"} height={12} accessibilityLabel={`${Math.round(total.usedRatio * 100)} percent of this month's budget used`} />
                <Text style={[styles.status, { color: total.state === "over" ? colors.wine : total.state === "near" ? colors.amber : colors.sage }]}>{status.symbol} {total.state === "over" ? "Over this month's budget" : total.state === "near" ? "Close to this month's budget" : "On track this month"}</Text>
              </View>
            ) : (
              <View style={{ gap: spacing.md }}>
                <FigureGroup figures={[{ label: "Spent so far", value: formatPeso(total?.spentMinor ?? 0), caption: "no budget set", tone: "ink" }]} />
                <EmptyState compact title="No budget for this month yet" body="Set how much you plan to spend, and START shows what's left and warns you before a category runs over." action={{ label: data.canCopy ? "Use last month's plan" : "Plan this month", onPress: () => router.push("/budget") }} />
              </View>
            )}
            {shownCategories.length ? (
              <View style={styles.attention}>
                <Divider />
                <Text style={[t.overline, { marginTop: spacing.sm }]}>By category</Text>
                {shownCategories.slice(0, 5).map((item, index) => <View key={item.id}>{index ? <Divider /> : null}<BudgetMeter name={item.name} status={item.status} onPress={() => router.push("/budget")} /></View>)}
                {shownCategories.length > 5 ? <Text style={t.caption}>+{shownCategories.length - 5} more in Budget & point rules</Text> : null}
              </View>
            ) : null}
          </Section>
          </>} side={<>
          <Section title="Recent purchases" action={{ label: "Calendar", onPress: () => router.push("/spending") }}>
            {data?.recent.length ? (
              <View>{data.recent.map((expense, index) => <View key={expense.id}>{index ? <Divider inset={48} /> : null}<ExpenseRow expense={expense} onPress={() => router.push(`/expenses/${expense.id}`)} /></View>)}</View>
            ) : data ? (
              <EmptyState compact starty="wallet" title="Your spending journal is ready." body="Log what you buy and START keeps your budget and calendar up to date." />
            ) : null}
          </Section>
          <Text style={[t.caption, styles.note]}>Amounts in ₱ are real money you recorded yourself. START doesn't connect to your bank.</Text>
          </>} />
        </>
      ) : (
        <Columns main={<>
          <Section title="Your points" action={{ label: "History", onPress: () => router.push("/points") }}>
            <View accessible accessibilityLabel={`Available points: ${formatPts(data?.breakdown.availableMinor ?? 0)}`}>
              <Text style={t.overline}>Available now</Text>
              {/* The number never shrinks or truncates: the smaller "pts" unit wraps under it if the width runs out. */}
              <Text style={styles.points} maxFontSizeMultiplier={1.3}>{ptsNumber(data?.breakdown.availableMinor ?? 0)}<Text style={styles.pointsUnit}> {ptsUnit(data?.breakdown.availableMinor ?? 0)}</Text></Text>
            </View>
            <FigureGroup style={{ marginTop: spacing.md }} figures={[
              { label: "Free to use", value: formatPts(Math.max(0, data?.breakdown.freeMinor ?? 0)), caption: "not set aside", tone: "ink" },
              { label: "Set aside", value: formatPts(data?.breakdown.reservedMinor ?? 0), caption: "for goals", tone: "rose" },
              { label: "All-time", value: formatPts(data?.summary.lifetimeMinor ?? 0), caption: "ever earned", tone: "ink" },
            ]} />
          </Section>
          <MoreInfo label="How points work">
            <Text style={t.caption}>+ You earn points by finishing tasks and saving ideas.</Text>
            <Text style={t.caption}>− Purchases in categories you choose, and social media time, take points off. Your ₱ money and budget never change because of points.</Text>
            <Text style={t.caption}>Available = free to use + set aside for goals. Points are a reward in START, not real money.</Text>
          </MoreInfo>
        </>} side={<>
          <Section title="Saving for" action={{ label: "All goals", onPress: () => router.push("/goals") }}>
            {goal && progress ? (
              <View style={styles.goal}>
                <View style={styles.goalHead}>
                  <PixelSprite sprite={CHEST} size={36} palette={PIXEL_PALETTE} />
                  <Text style={[styles.goalTitle, { flex: 1 }]} numberOfLines={2}>{goal.title}</Text>
                </View>
                <ProgressBar ratio={progress.pct / 100} tone="rose" height={12} accessibilityLabel={`${goal.title}: ${progress.pct} percent set aside`} />
                <Text style={t.caption}>{formatPts(goal.allocated_minor)} of {formatPts(goal.target_minor)} set aside · {progress.reached ? "ready when you are" : `${formatPts(progress.remainingMinor)} to go`}</Text>
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <Button title={progress.reached ? "Open goal" : "Add points"} compact variant="secondary" onPress={() => router.push(`/goals/${goal.id}`)} />
                </View>
              </View>
            ) : data ? (
              <EmptyState compact starty="map" title="What are you working toward?" body="Pick something you'd like and set points aside for it, bit by bit." action={{ label: "Create a goal", onPress: () => router.push("/goals/new") }} />
            ) : null}
          </Section>
        </>} />
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  points: { fontWeight: "800", fontVariant: ["tabular-nums"], fontSize: 34, lineHeight: 42, color: colors.wine, letterSpacing: -0.5 },
  pointsUnit: { fontSize: 20, fontWeight: "700", letterSpacing: 0 },
  primaryWide: { alignSelf: "flex-start", minWidth: 320 },
  attention: { gap: spacing.xs, marginTop: spacing.sm },
  goal: { gap: spacing.sm },
  goalHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  goalTitle: { fontWeight: "700", fontSize: 19, lineHeight: 25, color: colors.ink },
  status: { fontWeight: "700", fontSize: 15 },
  note: { paddingHorizontal: spacing.xs },
});
