import { createTask } from "../../database/repositories/task-repository";
import { createDailyTask } from "../../database/repositories/daily-task-repository";
import { feedback } from "../../lib/feedback";
import { haptic } from "../../lib/haptics";
import { relativeDayLabel } from "../../lib/dates";
import type { TaskFormValues } from "./validation";
import type { Repeat } from "./TaskForm";

/** Saves a task from the full form (one-off or every day) and confirms it. Shared by the pop-up and the page. */
export async function addTaskFromForm(values: TaskFormValues, repeat: Repeat): Promise<void> {
  if (repeat === "daily") await createDailyTask(values);
  else await createTask(values);
  haptic.tap();
  feedback.show({
    title: repeat === "daily" ? "Daily task added" : "Task added",
    message: repeat === "daily" ? `Every day from ${relativeDayLabel(values.scheduledDate).toLowerCase()} · ${values.title}` : `${relativeDayLabel(values.scheduledDate)} · ${values.title}`,
  });
}
