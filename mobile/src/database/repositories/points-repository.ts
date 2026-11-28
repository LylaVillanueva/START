import { getSQLiteDatabase } from "../client";
import { calculateAvailableMinor, calculateLifetimeEarnedMinor } from "../../features/points/points-engine";

export type PointTransaction = {
  id: string;
  transaction_type: string;
  signed_amount_minor: number;
  description: string;
  created_at: string;
};

export async function listPointTransactions(): Promise<PointTransaction[]> {
  return getSQLiteDatabase().getAllAsync<PointTransaction>(
    "SELECT id, transaction_type, signed_amount_minor, description, created_at FROM point_transactions ORDER BY created_at DESC, rowid DESC",
  );
}

export async function getPointSummary(): Promise<{ availableMinor: number; lifetimeMinor: number }> {
  const db = getSQLiteDatabase();
  const rows = await db.getAllAsync<{ transaction_type: string; signed_amount_minor: number }>(
    "SELECT transaction_type, signed_amount_minor FROM point_transactions",
  );
  return {
    availableMinor: calculateAvailableMinor(rows.map((row) => ({ transactionType: row.transaction_type, signedAmountMinor: row.signed_amount_minor }))),
    lifetimeMinor: calculateLifetimeEarnedMinor(rows.map((row) => ({ transactionType: row.transaction_type, signedAmountMinor: row.signed_amount_minor }))),
  };
}
