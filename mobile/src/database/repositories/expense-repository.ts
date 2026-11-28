import * as Crypto from "expo-crypto";
import { getSQLiteDatabase } from "../client";
import type { SqlDatabase } from "../seed";
import { insertLedgerEntry } from "./ledger";
import { formatPeso, toMinorUnits } from "../../features/points/points-engine";
import type { ExpenseFormValues } from "../../features/money/validation";

export type Category = { id: string; name: string; deduct_points_enabled: number };
export type PaymentMethod = { id: string; name: string };
export type ExpenseRecord = {
  id: string;
  amount_minor: number;
  category_id: string;
  category_name: string;
  payment_method_id: string;
  payment_method_name: string;
  purchase_date: string;
  purchase_time: string | null;
  description: string;
  deduct_points: number;
  point_transaction_id: string | null;
  created_at: string;
};

const SELECT_EXPENSE = `SELECT e.id, e.amount_minor, e.category_id, c.name AS category_name, e.payment_method_id, p.name AS payment_method_name,
  e.purchase_date, e.purchase_time, e.description, e.deduct_points, e.point_transaction_id, e.created_at
  FROM expenses e JOIN categories c ON c.id = e.category_id JOIN payment_methods p ON p.id = e.payment_method_id`;
const ORDER = "ORDER BY e.purchase_date DESC, e.purchase_time IS NULL, e.purchase_time DESC, e.created_at DESC";

export async function listCategories(): Promise<Category[]> {
  return getSQLiteDatabase().getAllAsync<Category>("SELECT id, name, deduct_points_enabled FROM categories WHERE archived_at IS NULL ORDER BY rowid");
}

export async function listPaymentMethods(): Promise<PaymentMethod[]> {
  return getSQLiteDatabase().getAllAsync<PaymentMethod>("SELECT id, name FROM payment_methods WHERE archived_at IS NULL ORDER BY rowid");
}

export async function setCategoryDeduction(categoryId: string, enabled: boolean): Promise<void> {
  await getSQLiteDatabase().runAsync("UPDATE categories SET deduct_points_enabled = ?, updated_at = ? WHERE id = ?", enabled ? 1 : 0, new Date().toISOString(), categoryId);
}

function label(values: ExpenseFormValues, categoryName: string) {
  return values.description.trim() ? `${values.description.trim()} · ${categoryName}` : categoryName;
}

async function categoryName(db: SqlDatabase, categoryId: string): Promise<string> {
  const row = await db.getFirstAsync<{ name: string }>("SELECT name FROM categories WHERE id = ?", categoryId);
  if (!row) throw new Error("That category no longer exists. Choose another one.");
  return row.name;
}

/** Records a purchase. When `deductPoints` is on, the same amount is deducted from points. */
export async function createExpense(values: ExpenseFormValues, id = Crypto.randomUUID()): Promise<{ id: string; deductedMinor: number }> {
  const db = getSQLiteDatabase();
  const amount = toMinorUnits(values.amount);
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const name = await categoryName(db, values.categoryId);
    let transactionId: string | null = null;
    if (values.deductPoints) {
      transactionId = await insertLedgerEntry(db, { type: "expense_deduction", signedAmountMinor: -amount, sourceType: "expense", sourceId: id, idempotencyKey: `expense:${id}:deduct:${Crypto.randomUUID()}`, description: `Purchase: ${label(values, name)} (${formatPeso(amount)})`, createdAt: now });
    }
    await db.runAsync(
      `INSERT INTO expenses (id, amount_minor, category_id, payment_method_id, purchase_date, purchase_time, description, deduct_points, point_transaction_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, amount, values.categoryId, values.paymentMethodId, values.purchaseDate, values.purchaseTime || null, values.description.trim(), values.deductPoints ? 1 : 0, transactionId, now, now,
    );
  });
  return { id, deductedMinor: values.deductPoints ? amount : 0 };
}

async function reverseDeduction(db: SqlDatabase, expense: { id: string; amount_minor: number; point_transaction_id: string | null }, reason: string) {
  if (!expense.point_transaction_id) return;
  await insertLedgerEntry(db, { type: "expense_deduction_reversal", signedAmountMinor: expense.amount_minor, sourceType: "expense", sourceId: expense.id, idempotencyKey: `expense:${expense.id}:reverse:${expense.point_transaction_id}`, description: reason });
}

/** Editing reverses the previous point deduction (if any) and applies the new one. */
export async function updateExpense(id: string, values: ExpenseFormValues): Promise<void> {
  const db = getSQLiteDatabase();
  const amount = toMinorUnits(values.amount);
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const current = await db.getFirstAsync<{ id: string; amount_minor: number; point_transaction_id: string | null }>("SELECT id, amount_minor, point_transaction_id FROM expenses WHERE id = ?", id);
    if (!current) throw new Error("This purchase no longer exists.");
    const name = await categoryName(db, values.categoryId);
    let transactionId = current.point_transaction_id;
    const deductionChanged = Boolean(current.point_transaction_id) !== values.deductPoints || current.amount_minor !== amount;
    if (deductionChanged) {
      await reverseDeduction(db, current, `Purchase updated: ${label(values, name)}`);
      transactionId = null;
      if (values.deductPoints) {
        transactionId = await insertLedgerEntry(db, { type: "expense_deduction", signedAmountMinor: -amount, sourceType: "expense", sourceId: id, idempotencyKey: `expense:${id}:deduct:${Crypto.randomUUID()}`, description: `Purchase: ${label(values, name)} (${formatPeso(amount)})`, createdAt: now });
      }
    }
    await db.runAsync(
      `UPDATE expenses SET amount_minor = ?, category_id = ?, payment_method_id = ?, purchase_date = ?, purchase_time = ?, description = ?, deduct_points = ?, point_transaction_id = ?, updated_at = ? WHERE id = ?`,
      amount, values.categoryId, values.paymentMethodId, values.purchaseDate, values.purchaseTime || null, values.description.trim(), values.deductPoints ? 1 : 0, transactionId, now, id,
    );
  });
}

/** Removing a purchase gives back any points it deducted. */
export async function deleteExpense(id: string): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    const current = await db.getFirstAsync<{ id: string; amount_minor: number; point_transaction_id: string | null; description: string }>("SELECT id, amount_minor, point_transaction_id, description FROM expenses WHERE id = ?", id);
    if (!current) return;
    await reverseDeduction(db, current, `Purchase removed${current.description ? `: ${current.description}` : ""}`);
    await db.runAsync("DELETE FROM expenses WHERE id = ?", id);
  });
}

export async function getExpense(id: string): Promise<ExpenseRecord | null> {
  return getSQLiteDatabase().getFirstAsync<ExpenseRecord>(`${SELECT_EXPENSE} WHERE e.id = ?`, id);
}

export async function listExpensesForDate(date: string): Promise<ExpenseRecord[]> {
  return getSQLiteDatabase().getAllAsync<ExpenseRecord>(`${SELECT_EXPENSE} WHERE e.purchase_date = ? ${ORDER}`, date);
}

export async function listExpensesForMonth(month: string): Promise<ExpenseRecord[]> {
  return getSQLiteDatabase().getAllAsync<ExpenseRecord>(`${SELECT_EXPENSE} WHERE substr(e.purchase_date, 1, 7) = ? ${ORDER}`, month);
}

export async function listRecentExpenses(limit = 3): Promise<ExpenseRecord[]> {
  return getSQLiteDatabase().getAllAsync<ExpenseRecord>(`${SELECT_EXPENSE} ${ORDER} LIMIT ?`, limit);
}
