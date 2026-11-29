import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { TaskForm } from "../../src/features/plan/TaskForm";
import { Button } from "../../src/components/Button";
import { EmptyState } from "../../src/components/layout";
import { ART } from "../../src/components/illustrations";
import { deleteTask, getTask, setTaskCompleted, updateTask, type TaskRecord } from "../../src/database/repositories/task-repository";
import { createDailyTask, listDailyTasks, stopDailyTask, updateDailyTask } from "../../src/database/repositories/daily-task-repository";
import { dailyIdOf } from "../../src/features/plan/daily-tasks";
import { formatPts } from "../../src/features/points/points-engine";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { ask } from "../../src/lib/choice";
import { taskCheer } from "../../src/features/companion/lines";
import { haptic } from "../../src/lib/haptics";
import { colors, spacing, type as t } from "../../src/theme";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [task, setTask] = useState<TaskRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  // The repeating task this day's copy came from, if it still repeats.
  const [dailyId, setDailyId] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    Promise.all([getTask(id), listDailyTasks()])
      .then(([row, daily]) => { setTask(row); const from = dailyIdOf(id); setDailyId(from && daily.some((d) => d.id === from) ? from : null); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, [id]));

  if (!loaded) return <View style={styles.center}><Text style={t.caption}>Opening task…</Text></View>;
  if (!task) return <View style={[styles.center, { padding: spacing.xl }]}><EmptyState sprite={ART.tasks} title="This task isn't here anymore" body="It may have been deleted. Your points history still has a record of anything it earned." action={{ label: "Back to Plan", onPress: () => router.back() }} /></View>;

  const done = Boolean(task.completed_at);
  const initial = { title: task.title, description: task.description, scheduledDate: task.scheduled_date, scheduledTime: task.scheduled_time || "", priority: task.priority === 1, reward: task.reward_minor / 100 };

  async function toggle() {
    if (busy) return; // a second tap would also navigate back a second time
    setBusy(true);
    try {
      const unlocked = await setTaskCompleted(task!.id, !done);
      if (!done) { haptic.success(); if (unlocked.length) feedback.celebrate(unlocked); else feedback.cheer(taskCheer(task!.title, task!.reward_minor)); }
      else feedback.show({ title: "Moved back to your list", message: `${formatPts(task!.reward_minor)} returned from your balance.` });
      router.back();
    } catch (e) { feedback.show({ title: "Couldn't update the task", message: errorMessage(e), tone: "warning" }); setBusy(false); }
  }

  function confirmDelete() {
    ask("Delete this task?", done ? `It's marked done, so the ${formatPts(task!.reward_minor)} it earned will be taken back. This can't be undone.` : "This can't be undone.", [
      { text: "Keep it", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try { await deleteTask(task!.id); feedback.show({ title: "Task deleted" }); router.back(); }
        catch (e) { feedback.show({ title: "Couldn't delete the task", message: errorMessage(e), tone: "warning" }); }
      } },
    ]);
  }

  return (
    <TaskForm
      key={task.id}
      initial={initial}
      initialRepeat={dailyId ? "daily" : "once"}
      submitLabel="Save changes"
      onSubmit={async (values, repeat) => {
        await updateTask(task.id, values);
        if (dailyId && repeat === "daily") await updateDailyTask(dailyId, values);
        else if (dailyId) await stopDailyTask(dailyId);
        else if (repeat === "daily") await createDailyTask(values, task.scheduled_date);
        feedback.show({ title: "Saved", message: dailyId && repeat === "once" ? "It won't be added on new days anymore." : repeat === "daily" ? "It repeats every day." : undefined });
        router.back();
      }}
      extraActions={
        <View style={styles.row}>
          <Button title={done ? "Mark not done" : "Mark done"} icon={done ? undefined : "check"} variant="secondary" compact onPress={toggle} loading={busy} style={{ flex: 1 }} />
          <Button title="Delete" icon="trash" variant="danger" compact onPress={confirmDelete} style={{ flex: 1 }} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  row: { flexDirection: "row", gap: spacing.sm },
});
