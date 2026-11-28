import { useLocalSearchParams, useRouter } from "expo-router";
import { TaskForm } from "../../src/features/plan/TaskForm";
import { createTask } from "../../src/database/repositories/task-repository";
import { feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { isValidDateKey, relativeDayLabel } from "../../src/lib/dates";

export default function NewTaskScreen() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  return (
    <TaskForm
      initial={date && isValidDateKey(date) ? { scheduledDate: date } : undefined}
      submitLabel="Add task"
      onSubmit={async (values) => {
        await createTask(values);
        haptic.tap();
        feedback.show({ title: "Task added", message: `${relativeDayLabel(values.scheduledDate)} · ${values.title}` });
        router.back();
      }}
    />
  );
}
