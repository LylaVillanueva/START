import { getSQLiteDatabase } from "../client";
import type { SqlDatabase } from "../seed";
import { lifetimeEarnedMinor } from "./ledger";
import { newlyQualified, type TrophyDefinition } from "../../features/trophies/trophy-engine";

export type TrophyRecord = TrophyDefinition & { qualified_at: string | null; qualified_lifetime_minor: number | null };

/**
 * Records every rank whose threshold is met. Earned trophies are never removed.
 * Call inside the same transaction as the ledger write that may have unlocked them.
 */
export async function syncEarnedTrophies(db: SqlDatabase): Promise<TrophyDefinition[]> {
  const lifetime = await lifetimeEarnedMinor(db);
  const definitions = await db.getAllAsync<TrophyDefinition>("SELECT id, name, threshold_minor, sort_order FROM trophy_definitions WHERE active = 1");
  const earned = await db.getAllAsync<{ trophy_id: string }>("SELECT trophy_id FROM earned_trophies");
  const fresh = newlyQualified(definitions, lifetime, new Set(earned.map((row) => row.trophy_id)));
  const now = new Date().toISOString();
  for (const trophy of fresh) {
    await db.runAsync("INSERT OR IGNORE INTO earned_trophies (trophy_id, qualified_at, qualified_lifetime_minor) VALUES (?, ?, ?)", trophy.id, now, Math.max(0, lifetime));
  }
  // The zero-point welcome rank is recorded quietly; only real milestones are celebrated.
  return fresh.filter((trophy) => trophy.threshold_minor > 0);
}

export async function listTrophies(): Promise<{ trophies: TrophyRecord[]; lifetimeMinor: number }> {
  const db = getSQLiteDatabase();
  const trophies = await db.getAllAsync<TrophyRecord>(
    `SELECT d.id, d.name, d.threshold_minor, d.sort_order, e.qualified_at, e.qualified_lifetime_minor
     FROM trophy_definitions d LEFT JOIN earned_trophies e ON e.trophy_id = d.id
     WHERE d.active = 1 ORDER BY d.threshold_minor`,
  );
  return { trophies, lifetimeMinor: await lifetimeEarnedMinor(db) };
}

/** Run at startup so existing histories (and the welcome rank) are reflected. */
export async function ensureTrophiesSynced(): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => { await syncEarnedTrophies(db); });
}
