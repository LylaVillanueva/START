/**
 * "Every day" tasks. A repeating task is a template kept in app_settings (no schema change).
 * Each day it is added to Plan as an ordinary task with a predictable id, so completing it
 * earns its reward exactly like any other task, and a day's copy is never added twice.
 */
export type DailyTask = {
  id: string;
  title: string;
  description: string;
  time: string | null;
  priority: boolean;
  reward: number;
  /** First day it appears. */
  startDate: string;
  /** Last day a copy was added; deleting that copy doesn't bring it back the same day. */
  lastAdded: string | null;
};

export const DAILY_TASKS_SETTING = "daily_tasks";

function isDailyTask(value: unknown): value is DailyTask {
  const v = value as DailyTask;
  return Boolean(v) && typeof v.id === "string" && typeof v.title === "string" && typeof v.startDate === "string" && typeof v.reward === "number";
}

export function parseDailyTasks(text: string): DailyTask[] {
  try {
    const value: unknown = JSON.parse(text || "[]");
    return Array.isArray(value) ? value.filter(isDailyTask) : [];
  } catch {
    return [];
  }
}

export const dailyCopyId = (dailyId: string, date: string) => `daily-${dailyId}-${date}`;

/** The repeating task a day's copy came from, or null for a one-off task. */
export function dailyIdOf(taskId: string): string | null {
  return /^daily-(.+)-\d{4}-\d{2}-\d{2}$/.exec(taskId)?.[1] ?? null;
}

/** Repeating tasks that still need their copy for `date`. */
export function dueOn(list: readonly DailyTask[], date: string): DailyTask[] {
  return list.filter((daily) => daily.startDate <= date && (daily.lastAdded ?? "") < date);
}
