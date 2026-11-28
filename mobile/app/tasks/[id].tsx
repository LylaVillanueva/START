import { useCallback, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { TaskForm } from "../../src/features/plan/TaskForm";
import { Button } from "../../src/components/Button";
import { EmptyState } from "../../src/components/layout";
import { ART } from "../../src/components/illustrations";
import { deleteTask, getTask, setTaskCompleted, updateTask, type TaskRecord } from "../../src/database/repositories/task-repository";
import { formatPts } from "../../src/features/points/points-engine";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, spacing, type as t } from "../../src/theme";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [task, setTask] = useState<TaskRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  useFocusEffect(useCallback(() => { if (id) getTask(id).then((row) => { setTask(row); setLoaded(true); }).catch(() => setLoaded(true)); }, [id]));

  if (!loaded) return <View style={styles.center}><Text style={t.caption}>Opening task…</Text></View>;
  if (!task) return <View style={[styles.center, { padding: spacing.xl }]}><EmptyState sprite={ART.tasks} title="This task isn't here anymore" body="It may have been deleted. Your points history still has a record of anything it earned." action={{ label: "Back to Plan", onPress: () => router.back() }} /></View>;

  const done = Boolean(task.completed_at);
  const initial = { title: task.title, description: task.description, scheduledDate: task.scheduled_date, scheduledTime: task.scheduled_time || "", priority: task.priority === 1, reward: task.reward_minor / 100 };

  async function toggle() {
    try {
      const unlocked = await setTaskCompleted(task!.id, !done);
      if (!done) { haptic.success(); feedback.show({ title: "One more thing done.", message: `+${formatPts(task!.reward_minor)}` }); feedback.celebrate(unlocked); }
      else feedback.show({ title: "Moved back to your list", message: `${formatPts(task!.reward_minor)} returned from your balance.` });
      router.back();
    } catch (e) { feedback.show({ title: "Couldn't update the task", message: errorMessage(e), tone: "warning" }); }
  }

  function confirmDelete() {
    Alert.alert("Delete this task?", done ? `It's marked done, so the ${formatPts(task!.reward_minor)} it earned will be taken back. This can't be undone.` : "This can't be undone.", [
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
      submitLabel="Save changes"
      onSubmit={async (values) => { await updateTask(task.id, values); feedback.show({ title: "Saved" }); router.back(); }}
      extraActions={
        <View style={styles.row}>
          <Button title={done ? "Mark not done" : "Mark done"} icon={done ? undefined : "check"} variant="secondary" compact onPress={toggle} style={{ flex: 1 }} />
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
