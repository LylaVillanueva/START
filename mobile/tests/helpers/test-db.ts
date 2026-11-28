/**
 * In-memory SQLite (Node's built-in driver) exposing the subset of the Expo SQLite
 * async API that START's repositories use. Runs the real migration and seed.
 */
import { DatabaseSync } from "node:sqlite";
import { seedDefaults, type SqlDatabase } from "../../src/database/seed";
import { migrateToInitialSchema } from "../../src/database/migrations/001_initial";

type Param = string | number | null;

export function createTestDatabase(): SqlDatabase & { raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  return {
    raw,
    async execAsync(source: string) { raw.exec(source); },
    async runAsync(source: string, ...params: Param[]) {
      const result = raw.prepare(source).run(...params);
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    async getAllAsync<T>(source: string, ...params: Param[]) { return raw.prepare(source).all(...params) as T[]; },
    async getFirstAsync<T>(source: string, ...params: Param[]) { return (raw.prepare(source).get(...params) as T | undefined) ?? null; },
    async withTransactionAsync(task: () => Promise<void>) {
      raw.exec("BEGIN");
      try { await task(); raw.exec("COMMIT"); } catch (error) { raw.exec("ROLLBACK"); throw error; }
    },
  };
}

export async function prepareSchema(db: SqlDatabase): Promise<void> {
  await migrateToInitialSchema(db as never);
  await seedDefaults(db);
}
