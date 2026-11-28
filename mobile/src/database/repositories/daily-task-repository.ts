import * as Crypto from "expo-crypto";
import { createTask, getTask } from "./task-repository";
import { getSetting, setSetting } from "./settings-repository";
import { DAILY_TASKS_SETTING, dailyCopyId, dueOn, parseDailyTasks, type DailyTask } from "../../features/plan/daily-tasks";
import type { TaskFormValues } from "../../features/plan/validation";

export async function listDailyTasks(): Promise<DailyTask[]> {
  return parseDailyTasks(await getSetting(DAILY_TASKS_SETTING, "[]"));
}

async function saveDailyTasks(list: DailyTask[]): Promise<void> {
  await setSetting(DAILY_TASKS_SETTING, JSON.stringify(list));
}

const valuesFor = (daily: DailyTask, date: string): TaskFormValues => ({
  title: daily.title, description: daily.description, scheduledDate: date, scheduledTime: daily.time, priority: daily.priority, reward: daily.reward,
});

const templateFrom = (values: TaskFormValues) => ({
  title: values.title.trim(), description: values.description.trim(), time: values.scheduledTime || null, priority: values.priority, reward: values.reward,
});

/** Adds today's copy of each repeating task that doesn't have one yet. Safe to call on every visit. */
export async function addDailyTasksFor(date: string): Promise<void> {
  const list = await listDailyTasks();
  const due = dueOn(list, date);
  if (!due.length) return;
  for (const daily of due) {
    const id = dailyCopyId(daily.id, date);
    if (!(await getTask(id))) {
      try { await createTask(valuesFor(daily, date), id); } catch { /* added by a parallel visit */ }
    }
  }
  const dueIds = new Set(due.map((daily) => daily.id));
  await saveDailyTasks(list.map((daily) => (dueIds.has(daily.id) ? { ...daily, lastAdded: date } : daily)));
}

/**
 * Starts repeating a task every day from `values.scheduledDate`. When `existingTaskDate` is given,
 * an ordinary task already covers that day, so the first copy is added the day after.
 */
export async function createDailyTask(values: TaskFormValues, existingTaskDate?: string): Promise<void> {
  const daily: DailyTask = { id: Crypto.randomUUID(), ...templateFrom(values), startDate: values.scheduledDate, lastAdded: existingTaskDate ?? values.scheduledDate };
  if (!existingTaskDate) await createTask(values, dailyCopyId(daily.id, values.scheduledDate));
  await saveDailyTasks([...(await listDailyTasks()), daily]);
}

/** Changes apply to the copies added from now on; earlier days keep what they had. */
export async function updateDailyTask(dailyId: string, values: TaskFormValues): Promise<void> {
  const list = await listDailyTasks();
  await saveDailyTasks(list.map((daily) => (daily.id === dailyId ? { ...daily, ...templateFrom(values) } : daily)));
}

/** Stops adding new copies. Copies already on Plan (and points they earned) stay. */
export async function stopDailyTask(dailyId: string): Promise<void> {
  await saveDailyTasks((await listDailyTasks()).filter((daily) => daily.id !== dailyId));
}
