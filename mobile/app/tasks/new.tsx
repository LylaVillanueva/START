import { useLocalSearchParams, useRouter } from "expo-router";
import { TaskForm } from "../../src/features/plan/TaskForm";
import { createTask } from "../../src/database/repositories/task-repository";
import { createDailyTask } from "../../src/database/repositories/daily-task-repository";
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
      onSubmit={async (values, repeat) => {
        if (repeat === "daily") await createDailyTask(values);
        else await createTask(values);
        haptic.tap();
        feedback.show({ title: repeat === "daily" ? "Daily task added" : "Task added", message: repeat === "daily" ? `Every day from ${relativeDayLabel(values.scheduledDate).toLowerCase()} · ${values.title}` : `${relativeDayLabel(values.scheduledDate)} · ${values.title}` });
        router.back();
      }}
    />
  );
}
