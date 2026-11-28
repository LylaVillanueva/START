import * as Crypto from "expo-crypto";
import { getSQLiteDatabase } from "../client";
import type { SqlDatabase } from "../seed";
import { availableMinor, insertLedgerEntry } from "./ledger";
import { crossedMilestone, freeToUseMinor, validateAllocation, validateWithdrawal } from "../../features/goals/goal-engine";
import { formatPts } from "../../features/points/points-engine";

export type GoalRecord = {
  id: string;
  title: string;
  description: string;
  target_minor: number;
  target_date: string | null;
  featured: number;
  status: "active" | "completed" | "archived";
  allocated_minor: number;
  created_at: string;
  updated_at: string;
};
export type AllocationRecord = { id: string; amount_minor: number; allocation_type: "allocate" | "withdraw"; created_at: string };
export type GoalInput = { title: string; description: string; targetMinor: number; targetDate: string | null };

const ALLOCATED = "COALESCE((SELECT SUM(CASE WHEN allocation_type = 'allocate' THEN amount_minor ELSE -amount_minor END) FROM goal_allocations a WHERE a.goal_id = g.id), 0)";
const SELECT_GOAL = `SELECT g.id, g.title, g.description, g.target_minor, g.target_date, g.featured, g.status, ${ALLOCATED} AS allocated_minor, g.created_at, g.updated_at FROM goals g`;

async function reservedIn(db: SqlDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ total: number | null }>(`SELECT SUM(${ALLOCATED}) AS total FROM goals g WHERE g.status = 'active'`);
  return row?.total ?? 0;
}

/** Available, reserved-for-goals and free-to-use points, computed together. */
export async function getPointBreakdown(): Promise<{ availableMinor: number; reservedMinor: number; freeMinor: number }> {
  const db = getSQLiteDatabase();
  const available = await availableMinor(db);
  const reserved = await reservedIn(db);
  return { availableMinor: available, reservedMinor: reserved, freeMinor: freeToUseMinor(available, reserved) };
}

export async function listGoals(): Promise<GoalRecord[]> {
  return getSQLiteDatabase().getAllAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.status != 'archived' ORDER BY g.status = 'completed', g.featured DESC, g.created_at`);
}

export async function getFeaturedGoal(): Promise<GoalRecord | null> {
  return getSQLiteDatabase().getFirstAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.status = 'active' ORDER BY g.featured DESC, g.created_at LIMIT 1`);
}

export async function getGoal(id: string): Promise<{ goal: GoalRecord; history: AllocationRecord[] } | null> {
  const db = getSQLiteDatabase();
  const goal = await db.getFirstAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.id = ?`, id);
  if (!goal) return null;
  const history = await db.getAllAsync<AllocationRecord>("SELECT id, amount_minor, allocation_type, created_at FROM goal_allocations WHERE goal_id = ? ORDER BY created_at DESC, rowid DESC", id);
  return { goal, history };
}

/** The first active goal becomes featured automatically. */
export async function createGoal(input: GoalInput, id = Crypto.randomUUID()): Promise<string> {
  const db = getSQLiteDatabase();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const featured = await db.getFirstAsync<{ id: string }>("SELECT id FROM goals WHERE status = 'active' AND featured = 1");
    await db.runAsync(
      "INSERT INTO goals (id, title, description, target_minor, target_date, featured, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)",
      id, input.title.trim(), input.description.trim(), input.targetMinor, input.targetDate, featured ? 0 : 1, now, now,
    );
  });
  return id;
}

export async function updateGoal(id: string, input: GoalInput): Promise<void> {
  const db = getSQLiteDatabase();
  const goal = await db.getFirstAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.id = ?`, id);
  if (!goal) throw new Error("This goal no longer exists.");
  if (goal.status === "active" && input.targetMinor < goal.allocated_minor) throw new Error(`You've already set aside ${formatPts(goal.allocated_minor)}. Take some back first, or keep the target at least that high.`);
  await db.runAsync("UPDATE goals SET title = ?, description = ?, target_minor = ?, target_date = ?, updated_at = ? WHERE id = ?", input.title.trim(), input.description.trim(), input.targetMinor, input.targetDate, new Date().toISOString(), id);
}

export async function setFeaturedGoal(id: string): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("UPDATE goals SET featured = 0 WHERE featured = 1");
    await db.runAsync("UPDATE goals SET featured = 1, updated_at = ? WHERE id = ? AND status = 'active'", new Date().toISOString(), id);
  });
}

/** Sets points aside. Returns a milestone percentage if one was crossed. */
export async function allocateToGoal(id: string, amountMinor: number): Promise<number | null> {
  const db = getSQLiteDatabase();
  let milestone: number | null = null;
  await db.withTransactionAsync(async () => {
    const goal = await db.getFirstAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.id = ?`, id);
    if (!goal || goal.status !== "active") throw new Error("This goal isn't active anymore.");
    const free = freeToUseMinor(await availableMinor(db), await reservedIn(db));
    const problem = validateAllocation(amountMinor, free, goal.allocated_minor, goal.target_minor);
    if (problem) throw new Error(problem);
    await db.runAsync("INSERT INTO goal_allocations (id, goal_id, amount_minor, allocation_type, created_at) VALUES (?, ?, ?, 'allocate', ?)", Crypto.randomUUID(), id, amountMinor, new Date().toISOString());
    milestone = crossedMilestone(goal.allocated_minor, goal.allocated_minor + amountMinor, goal.target_minor);
  });
  return milestone;
}

export async function withdrawFromGoal(id: string, amountMinor: number): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    const goal = await db.getFirstAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.id = ?`, id);
    if (!goal || goal.status !== "active") throw new Error("This goal isn't active anymore.");
    const problem = validateWithdrawal(amountMinor, goal.allocated_minor);
    if (problem) throw new Error(problem);
    await db.runAsync("INSERT INTO goal_allocations (id, goal_id, amount_minor, allocation_type, created_at) VALUES (?, ?, ?, 'withdraw', ?)", Crypto.randomUUID(), id, amountMinor, new Date().toISOString());
  });
}

/**
 * "I got it": spends the target from the ledger, marks the goal completed and
 * features the next active goal. Requires the goal to be fully funded.
 */
export async function completeGoal(id: string): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    const goal = await db.getFirstAsync<GoalRecord>(`${SELECT_GOAL} WHERE g.id = ?`, id);
    if (!goal || goal.status !== "active") throw new Error("This goal isn't active anymore.");
    if (goal.allocated_minor < goal.target_minor) throw new Error(`Set aside ${formatPts(goal.target_minor - goal.allocated_minor)} more to reach this goal.`);
    const now = new Date().toISOString();
    await insertLedgerEntry(db, { type: "goal_redemption", signedAmountMinor: -goal.target_minor, sourceType: "goal", sourceId: id, idempotencyKey: `goal:${id}:redeem`, description: `Goal reached: ${goal.title}`, createdAt: now });
    await db.runAsync("UPDATE goals SET status = 'completed', featured = 0, updated_at = ? WHERE id = ?", now, id);
    const next = await db.getFirstAsync<{ id: string }>("SELECT id FROM goals WHERE status = 'active' ORDER BY created_at LIMIT 1");
    const hasFeatured = await db.getFirstAsync<{ id: string }>("SELECT id FROM goals WHERE status = 'active' AND featured = 1");
    if (next && !hasFeatured) await db.runAsync("UPDATE goals SET featured = 1 WHERE id = ?", next.id);
  });
}

/** Deleting an active goal releases its set-aside points. Completed goals keep their ledger history. */
export async function deleteGoal(id: string): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    const goal = await db.getFirstAsync<{ featured: number }>("SELECT featured FROM goals WHERE id = ?", id);
    if (!goal) return;
    await db.runAsync("DELETE FROM goals WHERE id = ?", id);
    if (goal.featured) {
      const next = await db.getFirstAsync<{ id: string }>("SELECT id FROM goals WHERE status = 'active' ORDER BY created_at LIMIT 1");
      if (next) await db.runAsync("UPDATE goals SET featured = 1 WHERE id = ?", next.id);
    }
  });
}
