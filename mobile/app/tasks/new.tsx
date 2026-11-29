import { useLocalSearchParams, useRouter } from "expo-router";
import { TaskForm } from "../../src/features/plan/TaskForm";
import { addTaskFromForm } from "../../src/features/plan/add-task";
import { isValidDateKey } from "../../src/lib/dates";

/** The full task form as its own page (Ask START links here). From Plan it opens as a pop-up instead. */
export default function NewTaskScreen() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  return (
    <TaskForm
      initial={date && isValidDateKey(date) ? { scheduledDate: date } : undefined}
      submitLabel="Add task"
      onSubmit={async (values, repeat) => { await addTaskFromForm(values, repeat); router.back(); }}
    />
  );
}
