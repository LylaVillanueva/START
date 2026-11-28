import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useReducedMotion } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { TabScreen, EmptyState, Section } from "../../src/components/layout";
import { Button } from "../../src/components/Button";
import { Icon } from "../../src/components/pixel";
import { ProgressRing } from "../../src/components/progress";
import { ART } from "../../src/components/illustrations";
import { QuickAdd, TaskRow, WeekStrip } from "../../src/features/plan/components";
import { SocialTimer } from "../../src/features/timer/SocialTimer";
import { createTask, listTasksForDate, listUpcomingTasks, setTaskCompleted, taskCountsBetween, type TaskRecord } from "../../src/database/repositories/task-repository";
import { getPointBreakdown } from "../../src/database/repositories/goal-repository";
import { getProfile } from "../../src/database/repositories/settings-repository";
import { formatPts } from "../../src/features/points/points-engine";
import { formatDay, greetingFor, localDateKey, relativeDayLabel, weekOf } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, fonts, radii, spacing, type as t } from "../../src/theme";

const DONE_LINES = ["One more thing done.", "Nice. That counts.", "Checked off.", "Done and done."];

export default function PlanScreen() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(localDateKey());
  const [showDone, setShowDone] = useState(false);
  const today = localDateKey();
  const isToday = selected === today;

  const { data, error, reload } = useFocusData(async () => {
    const week = weekOf(selected);
    const [tasks, counts, points, profile, upcoming] = await Promise.all([
      listTasksForDate(selected), taskCountsBetween(week[0], week[6]), getPointBreakdown(), getProfile(), isToday ? listUpcomingTasks(today, 3) : Promise.resolve([]),
    ]);
    return { tasks, counts, points, profile, upcoming };
  }, [selected]);

  const tasks = data?.tasks ?? [];
  const open = tasks.filter((task) => !task.completed_at);
  const done = tasks.filter((task) => task.completed_at);
  const priority = open.filter((task) => task.priority === 1);
  const regular = open.filter((task) => task.priority !== 1);
  const next = open[0];
  const pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0;
  const earned = done.reduce((sum, task) => sum + task.reward_minor, 0);
  const dayWord = isToday ? "Today" : relativeDayLabel(selected, today);
  const name = data?.profile.displayName;

  async function toggle(task: TaskRecord) {
    const completing = !task.completed_at;
    try {
      const unlocked = await setTaskCompleted(task.id, completing);
      if (completing) {
        haptic.success();
        const allDone = open.length === 1;
        feedback.show({ title: allDone ? "That's everything for today." : DONE_LINES[done.length % DONE_LINES.length], message: `+${formatPts(task.reward_minor)}` });
        feedback.celebrate(unlocked);
      } else {
        haptic.tap();
        feedback.show({ title: "Moved back to your list", message: `${formatPts(task.reward_minor)} returned from your balance.` });
      }
      await reload();
    } catch (e) {
      haptic.warning();
      feedback.show({ title: "Couldn't update that task", message: errorMessage(e), tone: "warning" });
    }
  }

  async function quickAdd(title: string, isPriority: boolean) {
    try {
      await createTask({ title, description: "", scheduledDate: selected, scheduledTime: null, priority: isPriority, reward: 10 });
      haptic.tap();
      await reload();
    } catch (e) {
      feedback.show({ title: "Couldn't add that task", message: errorMessage(e), tone: "warning" });
      throw e;
    }
  }

  const openTask = (task: TaskRecord) => router.push(`/tasks/${task.id}`);
  const layout = reduce ? undefined : LinearTransition.duration(220);
  const entering = reduce ? undefined : FadeIn.duration(180);

  const progressLine = !tasks.length ? "Nothing planned yet." : open.length ? `${done.length} of ${tasks.length} done` : "All done.";

  return (
    <TabScreen
      kicker={formatDay(today, { weekday: "long", month: "short", day: "numeric" }).toUpperCase()}
      trailing={
        <Pressable onPress={() => router.push("/you")} accessibilityRole="button" accessibilityLabel="Open your profile" style={styles.avatar}>
          <Text style={styles.avatarText}>{name ? name[0].toUpperCase() : "★"}</Text>
        </Pressable>
      }
    >
      <Text style={styles.greeting} accessibilityRole="header">{greetingFor()}{name ? `, ${name}` : ""}.</Text>

      <WeekStrip selected={selected} onSelect={(key) => { setSelected(key); setShowDone(false); haptic.tap(); }} counts={data?.counts ?? {}} />

      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}

      <View style={styles.progress}>
        <ProgressRing pct={pct} size={104} label={`${pct}%`} accessibilityLabel={`${dayWord}: ${pct} percent of tasks done`} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={t.heading}>{progressLine}</Text>
          {earned ? <Text style={styles.earned}>+{formatPts(earned)} earned {isToday ? "today" : "this day"}</Text> : null}
          <Pressable onPress={() => router.push("/points")} accessibilityRole="link" accessibilityHint="Opens your points history" hitSlop={6}>
            <Text style={t.caption}><Text style={styles.balance}>{formatPts(data?.points.availableMinor ?? 0)}</Text> available</Text>
          </Pressable>
        </View>
      </View>

      {next ? (
        <View style={styles.next}>
          <Text style={t.overline}>UP NEXT</Text>
          <Text style={styles.nextTitle}>{next.title}</Text>
          <Text style={t.caption}>{[next.priority ? "Priority" : null, next.scheduled_time ? `at ${next.scheduled_time}` : null, `+${formatPts(next.reward_minor)}`].filter(Boolean).join(" · ")}</Text>
          {next.description ? <Text style={t.body} numberOfLines={2}>{next.description}</Text> : null}
          <View style={styles.nextActions}>
            <Button title="Mark done" icon="check" compact onPress={() => toggle(next)} />
            <Button title="Details" variant="quiet" compact onPress={() => openTask(next)} />
          </View>
        </View>
      ) : null}

      <View style={{ gap: spacing.md }}>
        <QuickAdd dayLabel={dayWord} onAdd={quickAdd} onMore={() => router.push({ pathname: "/tasks/new", params: { date: selected } })} />

        {!data ? null : tasks.length === 0 ? (
          <EmptyState sprite={ART.tasks} title={isToday ? "A fresh start." : `Nothing planned for ${dayWord.toLowerCase()}.`} body="Add one small task above. Finishing it earns points you can put toward goals." />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {priority.length ? (
              <View>
                <Text style={styles.groupLabel}>PRIORITY</Text>
                {priority.map((task) => <Animated.View key={task.id} layout={layout} entering={entering}><TaskRow task={task} onToggle={toggle} onOpen={openTask} /></Animated.View>)}
              </View>
            ) : null}
            {regular.length ? (
              <View>
                <Text style={styles.groupLabel}>TO DO</Text>
                {regular.map((task) => <Animated.View key={task.id} layout={layout} entering={entering}><TaskRow task={task} onToggle={toggle} onOpen={openTask} /></Animated.View>)}
              </View>
            ) : null}
            {done.length ? (
              <View>
                <Pressable onPress={() => setShowDone((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: showDone }} accessibilityLabel={`Done, ${done.length}`} style={styles.doneToggle}>
                  <Text style={styles.groupLabel}>DONE · {done.length}</Text>
                  <Icon name={showDone ? "chevronUp" : "chevronDown"} size={12} color={colors.muted} />
                </Pressable>
                {showDone ? done.map((task) => <Animated.View key={task.id} layout={layout} entering={entering}><TaskRow task={task} onToggle={toggle} onOpen={openTask} /></Animated.View>) : null}
              </View>
            ) : null}
          </View>
        )}
      </View>

      {isToday && data?.upcoming.length ? (
        <Section title="Coming up">
          <View>
            {data.upcoming.map((task) => <TaskRow key={task.id} task={task} onToggle={toggle} onOpen={openTask} showDate={relativeDayLabel(task.scheduled_date, today)} />)}
          </View>
        </Section>
      ) : null}

      {isToday ? <SocialTimer onChange={reload} /> : null}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 44, height: 44, borderRadius: 8, backgroundColor: colors.blushSoft, borderWidth: 1.5, borderColor: colors.blush, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.display, fontSize: 18, color: colors.roseText },
  greeting: { fontFamily: fonts.pixelBold, fontSize: 24, lineHeight: 30, color: colors.ink, marginTop: -spacing.md },
  error: { ...t.body, color: colors.wine },
  progress: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  earned: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.roseText },
  balance: { fontFamily: fonts.pixelBold, color: colors.ink },
  next: { backgroundColor: colors.blushSoft, borderRadius: radii.md, padding: spacing.lg, gap: spacing.xs, borderLeftWidth: 4, borderLeftColor: colors.rose },
  nextTitle: { fontFamily: fonts.pixelBold, fontSize: 20, lineHeight: 26, color: colors.ink },
  nextActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  groupLabel: { ...t.overline, marginBottom: spacing.xs },
  doneToggle: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 36 },
});
