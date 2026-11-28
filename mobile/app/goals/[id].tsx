import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button } from "../../src/components/Button";
import { AmountField } from "../../src/components/fields";
import { Divider, EmptyState, Figure, LinkButton } from "../../src/components/layout";
import { ProgressRing } from "../../src/components/progress";
import { ART } from "../../src/components/illustrations";
import { GoalForm } from "../../src/features/goals/GoalForm";
import { allocateToGoal, completeGoal, deleteGoal, getGoal, getPointBreakdown, setFeaturedGoal, updateGoal, withdrawFromGoal } from "../../src/database/repositories/goal-repository";
import { goalProgress, maxAllocatableMinor } from "../../src/features/goals/goal-engine";
import { parseAmountText } from "../../src/features/money/validation";
import { formatPts } from "../../src/features/points/points-engine";
import { formatDay, localDateKey } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, fonts, radii, spacing, type as t } from "../../src/theme";

const MILESTONE_LINES: Record<number, string> = { 25: "A quarter of the way there.", 50: "Halfway there.", 75: "Three quarters done.", 100: "Fully funded!" };

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"add" | "take">("add");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { data, reload, loading } = useFocusData(async () => ({ detail: id ? await getGoal(id) : null, points: await getPointBreakdown() }), [id]);

  if (loading && !data) return <View style={styles.center}><Text style={t.caption}>Opening goal…</Text></View>;
  if (!data?.detail) return <View style={[styles.center, { padding: spacing.xl }]}><EmptyState sprite={ART.flag} title="This goal isn't here anymore" body="It may have been deleted." action={{ label: "All goals", onPress: () => router.replace("/goals") }} /></View>;

  const { goal, history } = data.detail;
  const progress = goalProgress(goal.allocated_minor, goal.target_minor);
  const free = data.points.freeMinor;
  const canAdd = maxAllocatableMinor(free, goal.allocated_minor, goal.target_minor);
  const active = goal.status === "active";

  if (editing) {
    return <GoalForm initial={{ title: goal.title, description: goal.description, targetMinor: goal.target_minor, targetDate: goal.target_date }} submitLabel="Save changes"
      onSubmit={async (input) => { await updateGoal(goal.id, input); setEditing(false); feedback.show({ title: "Goal updated" }); reload(); }}
      extraActions={<Button title="Cancel" variant="quiet" compact onPress={() => setEditing(false)} />} />;
  }

  async function move() {
    const value = parseAmountText(amount);
    if (!Number.isFinite(value) || value <= 0) { setError("Enter how many points."); return; }
    const minor = Math.round(value * 100);
    setBusy(true);
    try {
      if (mode === "add") {
        const milestone = await allocateToGoal(goal.id, minor);
        haptic.success();
        feedback.show({ title: milestone ? MILESTONE_LINES[milestone] : `${formatPts(minor)} set aside`, message: milestone === 100 ? "Mark it as reached when you get it." : `For ${goal.title}.` });
      } else {
        await withdrawFromGoal(goal.id, minor);
        haptic.tap();
        feedback.show({ title: `${formatPts(minor)} back to free points` });
      }
      setAmount(""); setError(undefined);
      await reload();
    } catch (e) { setError(errorMessage(e)); haptic.warning(); }
    finally { setBusy(false); }
  }

  function confirmComplete() {
    Alert.alert(`Got ${goal.title}?`, `This spends ${formatPts(goal.target_minor)} from your points and moves the goal to Reached.`, [
      { text: "Not yet", style: "cancel" },
      { text: "Yes, I got it", onPress: async () => {
        try {
          await completeGoal(goal.id);
          haptic.success();
          feedback.show({ title: `You got ${goal.title}!`, message: "Paid real money for it? Log it so your budget knows.", action: { label: "Log it", href: `/expenses/new?amount=${goal.target_minor / 100}&note=${encodeURIComponent(goal.title)}&deduct=0` } });
          await reload();
        } catch (e) { feedback.show({ title: "Couldn't complete the goal", message: errorMessage(e), tone: "warning" }); }
      } },
    ]);
  }

  function confirmDelete() {
    Alert.alert("Delete this goal?", active && goal.allocated_minor ? `The ${formatPts(goal.allocated_minor)} set aside goes back to your free points.` : "This can't be undone.", [
      { text: "Keep it", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => { await deleteGoal(goal.id); feedback.show({ title: "Goal deleted" }); router.back(); } },
    ]);
  }

  const quick = mode === "add" ? [5000, 10000, canAdd].filter((v, i, list) => v > 0 && v <= canAdd && list.indexOf(v) === i) : [goal.allocated_minor].filter((v) => v > 0);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <ProgressRing pct={progress.pct} size={128} label={`${progress.pct}%`} accessibilityLabel={`${goal.title}: ${progress.pct} percent set aside`} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            {goal.featured ? <Text style={t.overline}>★ FEATURED</Text> : null}
            <Text style={styles.title} accessibilityRole="header">{goal.title}</Text>
            {goal.target_date && active ? <Text style={t.caption}>Aiming for {formatDay(goal.target_date, { month: "short", day: "numeric", year: "numeric" })}{goal.target_date < localDateKey() ? " · no rush" : ""}</Text> : null}
          </View>
        </View>
        {goal.description ? <Text style={t.body}>{goal.description}</Text> : null}

        <View style={styles.figures}>
          <Figure label="SET ASIDE" value={formatPts(goal.allocated_minor)} tone="rose" />
          <Figure label="TARGET" value={formatPts(goal.target_minor)} />
          <Figure label={active ? "TO GO" : "STATUS"} value={active ? formatPts(progress.remainingMinor) : "Reached"} />
        </View>

        {active ? (
          progress.reached ? (
            <View style={styles.ready}>
              <Text style={t.subheading}>Fully funded.</Text>
              <Text style={t.body}>When you actually get it, mark it here. Until then, the points stay set aside.</Text>
              <Button title="I got it" icon="star" onPress={confirmComplete} />
              <Button title="Take some points back" variant="quiet" compact onPress={() => setMode("take")} />
            </View>
          ) : null
        ) : null}

        {active && (!progress.reached || mode === "take") ? (
          <View style={styles.move}>
            <View style={styles.tabs} accessibilityRole="tablist">
              {(["add", "take"] as const).map((value) => (
                <Pressable key={value} onPress={() => { setMode(value); setError(undefined); }} accessibilityRole="tab" accessibilityState={{ selected: mode === value }} style={[styles.tab, mode === value && styles.tabOn]}>
                  <Text style={[styles.tabText, mode === value && { color: colors.white }]}>{value === "add" ? "Set aside" : "Take back"}</Text>
                </Pressable>
              ))}
            </View>
            <AmountField label={mode === "add" ? "Points to set aside" : "Points to take back"} unit="pts" value={amount} onChangeText={(text) => { setAmount(text); setError(undefined); }} error={error}
              hint={mode === "add" ? (canAdd ? `You can set aside up to ${formatPts(canAdd)} right now.` : free <= 0 ? "No free points right now. Finish a task to earn more." : "") : `${formatPts(goal.allocated_minor)} is set aside for this goal.`} />
            {quick.length ? (
              <View style={styles.quick}>
                {quick.map((value) => <Button key={value} title={value === canAdd && mode === "add" ? `All ${formatPts(value)}` : value === goal.allocated_minor && mode === "take" ? `All ${formatPts(value)}` : formatPts(value)} compact variant="secondary" onPress={() => setAmount(String(value / 100))} />)}
              </View>
            ) : null}
            <Button title={mode === "add" ? "Set aside" : "Take back"} onPress={move} loading={busy} disabled={mode === "add" && canAdd <= 0} />
          </View>
        ) : null}

        <Divider />
        <View style={{ gap: spacing.sm }}>
          <Text style={t.heading} accessibilityRole="header">History</Text>
          {history.length ? history.map((item) => (
            <View key={item.id} style={styles.historyRow} accessible accessibilityLabel={`${item.allocation_type === "allocate" ? "Set aside" : "Took back"} ${formatPts(item.amount_minor)} on ${new Date(item.created_at).toLocaleDateString("en-PH")}`}>
              <Text style={[t.body, { flex: 1 }]}>{item.allocation_type === "allocate" ? "Set aside" : "Took back"}</Text>
              <Text style={t.caption}>{new Date(item.created_at).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</Text>
              <Text style={[styles.historyAmount, item.allocation_type === "withdraw" && { color: colors.muted }]}>{item.allocation_type === "allocate" ? "+" : "−"}{formatPts(item.amount_minor)}</Text>
            </View>
          )) : <Text style={t.caption}>Nothing set aside yet. Every little bit counts.</Text>}
        </View>

        <View style={styles.footerActions}>
          {active && !goal.featured ? <LinkButton label="Feature on Money" onPress={async () => { await setFeaturedGoal(goal.id); feedback.show({ title: "Featured" }); reload(); }} /> : null}
          {active ? <LinkButton label="Edit goal" onPress={() => setEditing(true)} /> : null}
          <Button title="Delete goal" icon="trash" variant="danger" compact onPress={confirmDelete} />
        </View>
        <Text style={t.caption}>Points are planning values in START, not real savings in a bank.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  hero: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  title: { fontFamily: fonts.pixelBold, fontSize: 24, lineHeight: 30, color: colors.ink },
  figures: { flexDirection: "row", gap: spacing.md },
  ready: { gap: spacing.sm, padding: spacing.lg, backgroundColor: colors.blushSoft, borderRadius: radii.md },
  move: { gap: spacing.md },
  tabs: { flexDirection: "row", borderRadius: radii.sm, borderWidth: 1.5, borderColor: colors.line, overflow: "hidden", alignSelf: "flex-start" },
  tab: { paddingHorizontal: spacing.lg, minHeight: 40, justifyContent: "center" },
  tabOn: { backgroundColor: colors.roseStrong },
  tabText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.wine },
  quick: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  historyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 40 },
  historyAmount: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.roseText, minWidth: 70, textAlign: "right" },
  footerActions: { gap: spacing.sm, alignItems: "flex-start" },
});
