import { getSQLiteDatabase } from "../client";
import { budgetStatus, type BudgetStatus } from "../../features/money/budget-engine";
import { shiftMonth } from "../../lib/dates";

export type CategoryBudget = { id: string; name: string; deductPoints: boolean; status: BudgetStatus };
export type BudgetOverview = { month: string; total: BudgetStatus; categories: CategoryBudget[] };

export async function getMonthlyBudget(month: string): Promise<number | null> {
  const row = await getSQLiteDatabase().getFirstAsync<{ amount_minor: number }>("SELECT amount_minor FROM monthly_budgets WHERE month = ?", month);
  return row && row.amount_minor > 0 ? row.amount_minor : null;
}

/** `null` removes the budget for that month. */
export async function setMonthlyBudget(month: string, amountMinor: number | null): Promise<void> {
  const db = getSQLiteDatabase();
  const now = new Date().toISOString();
  if (amountMinor == null) {
    await db.runAsync("DELETE FROM monthly_budgets WHERE month = ?", month);
    return;
  }
  await db.runAsync(
    "INSERT INTO monthly_budgets (month, amount_minor, created_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(month) DO UPDATE SET amount_minor = excluded.amount_minor, updated_at = excluded.updated_at",
    month, amountMinor, now, now,
  );
}

export async function setCategoryLimit(month: string, categoryId: string, amountMinor: number | null): Promise<void> {
  const db = getSQLiteDatabase();
  if (amountMinor == null || amountMinor <= 0) {
    await db.runAsync("DELETE FROM category_limits WHERE month = ? AND category_id = ?", month, categoryId);
    return;
  }
  await db.runAsync(
    "INSERT INTO category_limits (month, category_id, amount_minor, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(month, category_id) DO UPDATE SET amount_minor = excluded.amount_minor, updated_at = excluded.updated_at",
    month, categoryId, amountMinor, new Date().toISOString(),
  );
}

/** Copies last month's budget and category limits into `month` when it has none. Returns false if there was nothing to copy. */
export async function copyPreviousMonthBudget(month: string): Promise<boolean> {
  const db = getSQLiteDatabase();
  const previous = shiftMonth(month, -1);
  const total = await getMonthlyBudget(previous);
  const limits = await db.getAllAsync<{ category_id: string; amount_minor: number }>("SELECT category_id, amount_minor FROM category_limits WHERE month = ?", previous);
  if (total == null && !limits.length) return false;
  await db.withTransactionAsync(async () => {
    const now = new Date().toISOString();
    if (total != null) await db.runAsync("INSERT OR IGNORE INTO monthly_budgets (month, amount_minor, created_at, updated_at) VALUES (?, ?, ?, ?)", month, total, now, now);
    for (const limit of limits) await db.runAsync("INSERT OR IGNORE INTO category_limits (month, category_id, amount_minor, updated_at) VALUES (?, ?, ?, ?)", month, limit.category_id, limit.amount_minor, now);
  });
  return true;
}

export async function getBudgetOverview(month: string): Promise<BudgetOverview> {
  const db = getSQLiteDatabase();
  const rows = await db.getAllAsync<{ id: string; name: string; deduct_points_enabled: number; spent: number | null; limit_minor: number | null }>(
    `SELECT c.id, c.name, c.deduct_points_enabled,
       (SELECT SUM(amount_minor) FROM expenses e WHERE e.category_id = c.id AND substr(e.purchase_date, 1, 7) = ?) AS spent,
       (SELECT amount_minor FROM category_limits l WHERE l.category_id = c.id AND l.month = ?) AS limit_minor
     FROM categories c WHERE c.archived_at IS NULL ORDER BY c.rowid`,
    month, month,
  );
  const spentTotal = rows.reduce((sum, row) => sum + (row.spent ?? 0), 0);
  return {
    month,
    total: budgetStatus(spentTotal, await getMonthlyBudget(month)),
    categories: rows.map((row) => ({ id: row.id, name: row.name, deductPoints: row.deduct_points_enabled === 1, status: budgetStatus(row.spent ?? 0, row.limit_minor) })),
  };
}

export async function hasPreviousMonthBudget(month: string): Promise<boolean> {
  const previous = shiftMonth(month, -1);
  const row = await getSQLiteDatabase().getFirstAsync<{ n: number }>("SELECT (SELECT COUNT(*) FROM monthly_budgets WHERE month = ?) + (SELECT COUNT(*) FROM category_limits WHERE month = ?) AS n", previous, previous);
  return (row?.n ?? 0) > 0;
}
