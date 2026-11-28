import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../../src/components/Button";
import { Card, EmptyState, FigureGroup, StackScreen } from "../../src/components/layout";
import { ProgressBar } from "../../src/components/progress";
import { Icon } from "../../src/components/pixel";
import { getPointBreakdown, listGoals, setFeaturedGoal, type GoalRecord } from "../../src/database/repositories/goal-repository";
import { goalProgress } from "../../src/features/goals/goal-engine";
import { formatPts } from "../../src/features/points/points-engine";
import { useFocusData } from "../../src/lib/hooks";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { colors, radii, spacing, type as t } from "../../src/theme";

function GoalCard({ goal, featured, onOpen, onFeature }: { goal: GoalRecord; featured: boolean; onOpen: () => void; onFeature: () => void }) {
  const progress = goalProgress(goal.allocated_minor, goal.target_minor);
  const done = goal.status === "completed";
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${goal.title}. ${done ? "Reached" : `${progress.pct} percent set aside, ${formatPts(progress.remainingMinor)} to go`}${featured ? ". Featured goal" : ""}`}
      style={({ pressed }) => [featured ? styles.featured : styles.goal, done && styles.done, pressed && { opacity: 0.7 }]}>
      <View style={styles.goalHead}>
        <Text style={[featured ? styles.featuredTitle : t.subheading, { flex: 1 }]} numberOfLines={3}>{goal.title}</Text>
        {done ? <Text style={styles.badge}>✓ GOT IT</Text> : featured ? <Text style={styles.badge}>★ FEATURED</Text> : (
          <Pressable onPress={onFeature} accessibilityRole="button" accessibilityLabel={`Feature ${goal.title}`} hitSlop={8} style={styles.featureBtn}><Icon name="star" size={16} color={colors.muted} /></Pressable>
        )}
      </View>
      {!done ? <ProgressBar ratio={progress.pct / 100} height={featured ? 12 : 8} /> : null}
      <Text style={t.caption}>{done ? `Reached · ${formatPts(goal.target_minor)}` : `${formatPts(goal.allocated_minor)} of ${formatPts(goal.target_minor)} · ${progress.reached ? "fully funded" : `${formatPts(progress.remainingMinor)} to go`}`}</Text>
    </Pressable>
  );
}

export default function GoalsScreen() {
  const router = useRouter();
  const { data, reload } = useFocusData(async () => ({ goals: await listGoals(), points: await getPointBreakdown() }));
  const active = data?.goals.filter((goal) => goal.status === "active") ?? [];
  const completed = data?.goals.filter((goal) => goal.status === "completed") ?? [];

  return (
    <StackScreen gap={spacing.lg}>
      <Card flush>
        <FigureGroup style={{ backgroundColor: "transparent", paddingHorizontal: 0 }} figures={[
          { label: "Free to set aside", value: formatPts(Math.max(0, data?.points.freeMinor ?? 0)) },
          { label: "Already set aside", value: formatPts(data?.points.reservedMinor ?? 0), tone: "rose" },
        ]} />
      </Card>
      {data?.goals.length ? <Button title="New goal" icon="plus" variant="secondary" onPress={() => router.push("/goals/new")} /> : null}
      {data && !data.goals.length ? <EmptyState starty="map" title="What are you working toward?" body="A goal turns points into something you're looking forward to: a treat, a gadget, a day out." action={{ label: "Create your first goal", onPress: () => router.push("/goals/new") }} /> : null}
      <View style={{ gap: spacing.md }}>
        {active.map((goal) => <GoalCard key={goal.id} goal={goal} featured={goal.featured === 1} onOpen={() => router.push(`/goals/${goal.id}`)} onFeature={async () => { try { await setFeaturedGoal(goal.id); feedback.show({ title: `${goal.title} is now featured`, message: "It shows on Money." }); reload(); } catch (e) { feedback.show({ title: "Couldn't feature this goal", message: errorMessage(e), tone: "warning" }); } }} />)}
      </View>
      {completed.length ? (
        <View style={{ gap: spacing.md }}>
          <Text style={[t.section, { paddingHorizontal: spacing.xs }]}>Reached</Text>
          {completed.map((goal) => <GoalCard key={goal.id} goal={goal} featured={false} onOpen={() => router.push(`/goals/${goal.id}`)} onFeature={() => undefined} />)}
        </View>
      ) : null}
      <Text style={t.caption}>Goals are for planning. Points set aside stay in your balance until you mark a goal as reached.</Text>
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  goal: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  featured: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.blushSoft, borderWidth: 1, borderColor: colors.blush },
  done: { opacity: 0.75 },
  goalHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, justifyContent: "space-between" },
  featuredTitle: { fontWeight: "700", fontSize: 21, lineHeight: 27, color: colors.ink, flex: 1 },
  badge: { fontWeight: "800", fontSize: 12, color: colors.roseText, marginTop: 4 },
  featureBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
