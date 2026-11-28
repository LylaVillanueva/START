import * as Crypto from "expo-crypto";
import type { SqlDatabase } from "../seed";
import { LIFETIME_EARNED_TYPES } from "../../features/points/points-engine";

export type LedgerWrite = {
  type: string;
  signedAmountMinor: number;
  sourceType: string;
  sourceId: string;
  idempotencyKey: string;
  description: string;
  createdAt?: string;
};

/** Inserts one signed ledger entry. Duplicate idempotency keys are ignored. Returns the row id, or null if it already existed. */
export async function insertLedgerEntry(db: SqlDatabase, entry: LedgerWrite): Promise<string | null> {
  if (entry.signedAmountMinor === 0) return null;
  const id = Crypto.randomUUID();
  const result = await db.runAsync(
    `INSERT OR IGNORE INTO point_transactions (id, transaction_type, signed_amount_minor, source_type, source_id, idempotency_key, description, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id, entry.type, entry.signedAmountMinor, entry.sourceType, entry.sourceId, entry.idempotencyKey, entry.description, entry.createdAt ?? new Date().toISOString(),
  );
  return result.changes ? id : null;
}

export async function availableMinor(db: SqlDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ total: number | null }>("SELECT SUM(signed_amount_minor) AS total FROM point_transactions");
  return row?.total ?? 0;
}

export async function lifetimeEarnedMinor(db: SqlDatabase): Promise<number> {
  const placeholders = LIFETIME_EARNED_TYPES.map(() => "?").join(", ");
  const row = await db.getFirstAsync<{ total: number | null }>(`SELECT SUM(signed_amount_minor) AS total FROM point_transactions WHERE transaction_type IN (${placeholders})`, ...LIFETIME_EARNED_TYPES);
  return row?.total ?? 0;
}
