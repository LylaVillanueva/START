import * as Crypto from "expo-crypto";
import { getSQLiteDatabase } from "../client";
import { toMinorUnits } from "../../features/points/points-engine";
import type { TaskFormValues } from "../../features/plan/validation";
import type { TrophyDefinition } from "../../features/trophies/trophy-engine";
import { localDateKey } from "../../lib/dates";
import { syncEarnedTrophies } from "./trophy-repository";

export { localDateKey };

export type TaskRecord = {
  id: string;
  title: string;
  description: string;
  scheduled_date: string;
  scheduled_time: string | null;
  priority: number;
  reward_minor: number;
  completed_at: string | null;
};

export async function listTasksForDate(date: string): Promise<TaskRecord[]> {
  return getSQLiteDatabase().getAllAsync<TaskRecord>(
    `SELECT id, title, description, scheduled_date, scheduled_time, priority, reward_minor, completed_at
     FROM tasks WHERE scheduled_date = ?
     ORDER BY completed_at IS NOT NULL, priority DESC, scheduled_time IS NULL, scheduled_time, created_at`,
    date,
  );
}

export async function createTask(input: TaskFormValues, id = Crypto.randomUUID()): Promise<string> {
  const now = new Date().toISOString();
  await getSQLiteDatabase().runAsync(
    `INSERT INTO tasks (id, title, description, scheduled_date, scheduled_time, priority, reward_minor, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, input.title.trim(), input.description.trim(), input.scheduledDate, input.scheduledTime || null,
    input.priority ? 1 : 0, toMinorUnits(input.reward), now, now,
  );
  return id;
}

export async function updateTask(taskId: string, input: TaskFormValues): Promise<void> {
  const now = new Date().toISOString();
  const db = getSQLiteDatabase();
  const newReward = toMinorUnits(input.reward);
  await db.withTransactionAsync(async () => {
    const current = await db.getFirstAsync<{ reward_minor: number; completed_at: string | null }>("SELECT reward_minor, completed_at FROM tasks WHERE id = ?", taskId);
    if (!current) throw new Error("This task no longer exists.");
    if (current.completed_at && current.reward_minor !== newReward) {
      const active = await db.getFirstAsync<{ sequence: number }>("SELECT sequence FROM task_completions WHERE task_id = ? AND active = 1 ORDER BY sequence DESC LIMIT 1", taskId);
      if (active) {
        const adjustment = newReward - current.reward_minor;
        await db.runAsync(
          `INSERT INTO point_transactions (id, transaction_type, signed_amount_minor, source_type, source_id, idempotency_key, description, created_at)
           VALUES (?, 'task_reward_adjustment', ?, 'task', ?, ?, ?, ?)`,
          Crypto.randomUUID(), adjustment, taskId, `task:${taskId}:completion:${active.sequence}:adjust:${Crypto.randomUUID()}`,
          `Updated reward: ${input.title.trim()}`, now,
        );
      }
    }
    await db.runAsync(
      `UPDATE tasks SET title = ?, description = ?, scheduled_date = ?, scheduled_time = ?, priority = ?, reward_minor = ?, updated_at = ? WHERE id = ?`,
      input.title.trim(), input.description.trim(), input.scheduledDate, input.scheduledTime || null,
      input.priority ? 1 : 0, newReward, now, taskId,
    );
    await syncEarnedTrophies(db);
  });
}

export async function getTask(taskId: string): Promise<TaskRecord | null> {
  return getSQLiteDatabase().getFirstAsync<TaskRecord>(
    "SELECT id, title, description, scheduled_date, scheduled_time, priority, reward_minor, completed_at FROM tasks WHERE id = ?", taskId,
  );
}

/** Returns trophies newly unlocked by this completion (empty when reopening). */
export async function setTaskCompleted(taskId: string, completed: boolean): Promise<TrophyDefinition[]> {
  const db = getSQLiteDatabase();
  const now = new Date().toISOString();
  let unlocked: TrophyDefinition[] = [];
  await db.withTransactionAsync(async () => {
    const task = await db.getFirstAsync<{ id: string; title: string; reward_minor: number; completed_at: string | null }>(
      "SELECT id, title, reward_minor, completed_at FROM tasks WHERE id = ?", taskId,
    );
    if (!task) throw new Error("This task no longer exists.");

    if (completed && task.completed_at) return;
    if (!completed && !task.completed_at) return;

    if (completed) {
      const seq = await db.getFirstAsync<{ next_sequence: number }>(
        "SELECT COALESCE(MAX(sequence), 0) + 1 AS next_sequence FROM task_completions WHERE task_id = ?", taskId,
      );
      const sequence = seq?.next_sequence ?? 1;
      const completionId = Crypto.randomUUID();
      const transactionId = Crypto.randomUUID();
      await db.runAsync(
        "INSERT INTO task_completions (id, task_id, sequence, completed_at, active) VALUES (?, ?, ?, ?, 1)",
        completionId, taskId, sequence, now,
      );
      await db.runAsync(
        `INSERT INTO point_transactions (id, transaction_type, signed_amount_minor, source_type, source_id, idempotency_key, description, created_at)
         VALUES (?, 'task_reward', ?, 'task', ?, ?, ?, ?)`,
        transactionId, task.reward_minor, taskId, `task:${taskId}:completion:${sequence}:award`, `Completed: ${task.title}`, now,
      );
      await db.runAsync("UPDATE tasks SET completed_at = ?, updated_at = ? WHERE id = ?", now, now, taskId);
      unlocked = await syncEarnedTrophies(db);
    } else {
      const active = await db.getFirstAsync<{ id: string; sequence: number }>(
        "SELECT id, sequence FROM task_completions WHERE task_id = ? AND active = 1 ORDER BY sequence DESC LIMIT 1", taskId,
      );
      if (active) {
        await db.runAsync("UPDATE task_completions SET active = 0 WHERE id = ?", active.id);
        await db.runAsync(
          `INSERT OR IGNORE INTO point_transactions (id, transaction_type, signed_amount_minor, source_type, source_id, idempotency_key, description, created_at)
           VALUES (?, 'task_reversal', ?, 'task', ?, ?, ?, ?)`,
          Crypto.randomUUID(), -task.reward_minor, taskId,
          `task:${taskId}:completion:${active.sequence}:reversal`, `Reopened: ${task.title}`, now,
        );
      }
      await db.runAsync("UPDATE tasks SET completed_at = NULL, updated_at = ? WHERE id = ?", now, taskId);
    }
  });
  return unlocked;
}

export async function deleteTask(taskId: string): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    const task = await db.getFirstAsync<{ title: string; reward_minor: number }>("SELECT title, reward_minor FROM tasks WHERE id = ?", taskId);
    if (!task) return;
    const active = await db.getFirstAsync<{ sequence: number }>(
      "SELECT sequence FROM task_completions WHERE task_id = ? AND active = 1 ORDER BY sequence DESC LIMIT 1", taskId,
    );
    if (active) {
      const now = new Date().toISOString();
      await db.runAsync("UPDATE task_completions SET active = 0 WHERE task_id = ? AND active = 1", taskId);
      await db.runAsync(
        `INSERT OR IGNORE INTO point_transactions (id, transaction_type, signed_amount_minor, source_type, source_id, idempotency_key, description, created_at)
         VALUES (?, 'task_reversal', ?, 'task', ?, ?, ?, ?)`,
        Crypto.randomUUID(), -task.reward_minor, taskId,
        `task:${taskId}:completion:${active.sequence}:reversal`, `Deleted completed task: ${task.title}`, now,
      );
    }
    await db.runAsync("DELETE FROM tasks WHERE id = ?", taskId);
  });
}

/** Task counts per date for week/day indicators. */
export async function taskCountsBetween(startDate: string, endDate: string): Promise<Record<string, { total: number; done: number }>> {
  const rows = await getSQLiteDatabase().getAllAsync<{ scheduled_date: string; total: number; done: number }>(
    `SELECT scheduled_date, COUNT(*) AS total, SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) AS done
     FROM tasks WHERE scheduled_date BETWEEN ? AND ? GROUP BY scheduled_date`,
    startDate, endDate,
  );
  return Object.fromEntries(rows.map((row) => [row.scheduled_date, { total: row.total, done: row.done ?? 0 }]));
}

/** Upcoming incomplete tasks after `afterDate`, for the Plan "coming up" list. */
export async function listUpcomingTasks(afterDate: string, limit = 3): Promise<TaskRecord[]> {
  return getSQLiteDatabase().getAllAsync<TaskRecord>(
    `SELECT id, title, description, scheduled_date, scheduled_time, priority, reward_minor, completed_at
     FROM tasks WHERE scheduled_date > ? AND completed_at IS NULL
     ORDER BY scheduled_date, priority DESC, scheduled_time IS NULL, scheduled_time, created_at LIMIT ?`,
    afterDate, limit,
  );
}

export async function taskStats(): Promise<{ completedTasks: number; activeDays: number }> {
  const row = await getSQLiteDatabase().getFirstAsync<{ completed: number; days: number }>(
    `SELECT (SELECT COUNT(*) FROM tasks WHERE completed_at IS NOT NULL) AS completed,
            (SELECT COUNT(DISTINCT scheduled_date) FROM tasks WHERE completed_at IS NOT NULL) AS days`,
  );
  return { completedTasks: row?.completed ?? 0, activeDays: row?.days ?? 0 };
}
