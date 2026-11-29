import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useReducedMotion } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { Card, Columns, Divider, TabScreen, EmptyState, Section } from "../../src/components/layout";
import { Button } from "../../src/components/Button";
import { Icon } from "../../src/components/pixel";
import { SocialTimer } from "../../src/features/timer/SocialTimer";
import { PixelProgress } from "../../src/components/progress";
import { QuickAdd, TaskRow, WeekStrip } from "../../src/features/plan/components";
import { createTask, listTasksForDate, listUpcomingTasks, setTaskCompleted, taskCountsBetween, type TaskRecord } from "../../src/database/repositories/task-repository";
import { getPointBreakdown } from "../../src/database/repositories/goal-repository";
import { addDailyTasksFor, listDailyTasks } from "../../src/database/repositories/daily-task-repository";
import { dailyIdOf, dueOn } from "../../src/features/plan/daily-tasks";
import { getProfile, getSetting, setSetting } from "../../src/database/repositories/settings-repository";
import { daysBetween, planLine, taskCheer } from "../../src/features/companion/lines";
import { formatPts } from "../../src/features/points/points-engine";
import { formatDay, greetingFor, localDateKey, relativeDayLabel, weekOf } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, spacing, type as t } from "../../src/theme";
import { NewTaskSheet } from "../../src/features/plan/NewTaskSheet";

/** UI-only memory for Starty's greeting; not part of any points or money rule. */
const LAST_SEEN_KEY = "companion_last_seen_date";

export default function PlanScreen() {
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(localDateKey());
  const [showDone, setShowDone] = useState(false);
  const today = localDateKey();
  const isToday = selected === today;

  // Days since START was last opened, read once per visit, only to say "welcome back" kindly.
  const daysAway = useRef<number | null>(null);
  const { data, error, reload } = useFocusData(async () => {
    if (daysAway.current === null) {
      const last = await getSetting(LAST_SEEN_KEY, "").catch(() => "");
      daysAway.current = last ? daysBetween(last, today) : 0;
      if (last !== today) await setSetting(LAST_SEEN_KEY, today).catch(() => undefined);
    }
    // Today's copies of "every day" tasks are added before the list is read.
    await addDailyTasksFor(today).catch(() => undefined);
    const week = weekOf(selected);
    const [tasks, counts, points, profile, upcoming, daily] = await Promise.all([
      listTasksForDate(selected), taskCountsBetween(week[0], week[6]), getPointBreakdown(), getProfile(), isToday ? listUpcomingTasks(today, 3) : Promise.resolve([]), listDailyTasks(),
    ]);
    return { tasks, counts, points, profile, upcoming, daily };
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

  // Ignores repeat taps on a task while its first change is still being saved,
  // so a double tap can't show a second "+pts" toast for a reward that was only given once.
  const pending = useRef(new Set<string>());

  async function toggle(task: TaskRecord) {
    if (pending.current.has(task.id)) return;
    pending.current.add(task.id);
    const completing = !task.completed_at;
    try {
      const unlocked = await setTaskCompleted(task.id, completing);
      if (completing) {
        haptic.success();
        // A new trophy has its own celebration with Starty; otherwise Starty congratulates the task.
        if (unlocked.length) feedback.celebrate(unlocked);
        else feedback.cheer(taskCheer(task.title, task.reward_minor, open.length === 1));
      } else {
        haptic.tap();
        feedback.show({ title: "Moved back to your list", message: `${formatPts(task.reward_minor)} returned from your balance.` });
      }
      await reload();
    } catch (e) {
      haptic.warning();
      feedback.show({ title: "Couldn't update that task", message: errorMessage(e), tone: "warning" });
    } finally {
      pending.current.delete(task.id);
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
  const dailyIds = new Set((data?.daily ?? []).map((daily) => daily.id));
  const repeats = (task: TaskRecord) => dailyIds.has(dailyIdOf(task.id) ?? "");
  // Future days don't have their daily copies yet; say how many will be added.
  const dailyLater = selected > today ? dueOn(data?.daily ?? [], selected).length : 0;
  const layout = reduce ? undefined : LinearTransition.duration(220);
  const entering = reduce ? undefined : FadeIn.duration(180);

  const progressLine = !tasks.length ? "Nothing planned yet." : open.length ? `${done.length} of ${tasks.length} tasks done · ${pct}%` : `All ${tasks.length} tasks done.`;
  const companion = data ? planLine({ total: tasks.length, done: done.length, isToday, daysAway: daysAway.current ?? 0 }) : null;

  const group = (label: string, list: TaskRecord[]) => (
    <View>
      <Text style={styles.groupLabel}>{label}</Text>
      {list.map((task, index) => (
        <Animated.View key={task.id} layout={layout} entering={entering}>
          {index ? <Divider inset={48} /> : null}
          <TaskRow task={task} onToggle={toggle} onOpen={openTask} repeats={repeats(task)} />
        </Animated.View>
      ))}
    </View>
  );

  return (
    <TabScreen
      scene="plan"
      pose={companion?.pose}
      kicker={formatDay(today, { weekday: "long", month: "long", day: "numeric" })}
      title="PLAN"
      subtitle={`${greetingFor()}${name ? `, ${name}` : ""}.${companion ? ` ${companion.text}` : ""}`}
    >
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}

      <Columns main={<>
      <Card>
        <WeekStrip selected={selected} onSelect={(key) => { setSelected(key); setShowDone(false); haptic.tap(); }} counts={data?.counts ?? {}} />
        <Divider />
        <View style={styles.progress}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={t.subheading}>{progressLine}</Text>
            {tasks.length ? <PixelProgress done={done.length} total={tasks.length} accessibilityLabel={`${dayWord}: ${done.length} of ${tasks.length} tasks done, ${pct} percent`} /> : null}
            {earned ? <Text style={styles.earned}>+{formatPts(earned)} earned {isToday ? "today" : "this day"}</Text> : <Text style={t.caption}>{isToday ? "Finish a task to earn points." : dayWord}</Text>}
            <Button title={`${formatPts(data?.points.availableMinor ?? 0)} available`} icon="star" variant="quiet" compact onPress={() => router.push("/points")} accessibilityHint="Opens your points history" style={{ alignSelf: "flex-start", marginTop: 2 }} />
          </View>
        </View>
      </Card>

      {next ? (
        <Section title="Your next move" bare>
          <Card tint>
            <Text style={styles.nextTitle}>{next.title}</Text>
            <Text style={t.caption}>{[next.priority ? "Priority" : null, next.scheduled_time ? `at ${next.scheduled_time}` : null, `+${formatPts(next.reward_minor)}`].filter(Boolean).join(" · ")}</Text>
            {next.description ? <Text style={[t.body, { marginTop: spacing.xs }]} numberOfLines={2}>{next.description}</Text> : null}
            <View style={styles.nextActions}>
              <Button title="Mark done" icon="check" compact onPress={() => toggle(next)} />
              <Button title="Details" variant="quiet" compact onPress={() => openTask(next)} />
            </View>
          </Card>
        </Section>
      ) : null}

      <Section title={isToday ? "Today's tasks" : `Tasks · ${dayWord}`}>
        <QuickAdd dayLabel={dayWord} onAdd={quickAdd} onMore={() => setMoreOpen(true)} />
        {dailyLater ? <Text style={[t.caption, { marginTop: spacing.sm }]}>+ {dailyLater} every-day {dailyLater === 1 ? "task is" : "tasks are"} added on this day.</Text> : null}
        {!data ? null : tasks.length === 0 ? (
          <EmptyState compact starty="writing" title={isToday ? "Every journey begins somewhere." : `Nothing planned for ${dayWord.toLowerCase()}.`} body="Add one small task above. Finishing it earns points you can put toward goals." />
        ) : (
          <View style={{ gap: spacing.md, marginTop: spacing.md }}>
            {priority.length ? group("Priority", priority) : null}
            {priority.length && regular.length ? <Divider /> : null}
            {regular.length ? group("To do", regular) : null}
            {done.length ? (
              <>
                <Divider />
                <Pressable onPress={() => setShowDone((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: showDone }} accessibilityLabel={`Done, ${done.length}`} style={styles.doneToggle}>
                  <Text style={[styles.groupLabel, { marginBottom: 0, flex: 1 }]}>Done · {done.length}</Text>
                  <Text style={styles.doneHint}>{showDone ? "Hide" : "Show"}</Text>
                  <Icon name={showDone ? "chevronUp" : "chevronDown"} size={11} color={colors.roseText} />
                </Pressable>
                {showDone ? done.map((task, index) => (
                  <Animated.View key={task.id} layout={layout} entering={entering}>
                    {index ? <Divider inset={48} /> : null}
                    <TaskRow task={task} onToggle={toggle} onOpen={openTask} repeats={repeats(task)} />
                  </Animated.View>
                )) : null}
              </>
            ) : null}
          </View>
        )}
      </Section>

      {isToday ? (
        <Section title="Social media time" bare>
          <SocialTimer onChange={reload} />
        </Section>
      ) : null}
      </>} side={<>

      {isToday && data?.upcoming.length ? (
        <Section title="Coming up">
          {data.upcoming.map((task, index) => (
            <View key={task.id}>
              {index ? <Divider inset={48} /> : null}
              <TaskRow task={task} onToggle={toggle} onOpen={openTask} showDate={relativeDayLabel(task.scheduled_date, today)} />
            </View>
          ))}
        </Section>
      ) : null}

      </>} />
      <NewTaskSheet visible={moreOpen} date={selected} onClose={() => setMoreOpen(false)} onAdded={reload} />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  error: { ...t.body, color: colors.wine },
  progress: { flexDirection: "row", alignItems: "center", gap: spacing.lg, marginTop: spacing.md },
  earned: { fontWeight: "600", fontSize: 14, color: colors.roseText },
  nextTitle: { fontWeight: "700", fontSize: 19, lineHeight: 25, color: colors.ink },
  nextActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  groupLabel: { ...t.overline, marginBottom: spacing.xs },
  doneToggle: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: 44 },
  doneHint: { fontSize: 14, fontWeight: "600", color: colors.roseText },
});
