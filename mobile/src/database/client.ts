import * as SQLite from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { schema } from "./schema";
import { CURRENT_SCHEMA_VERSION, migrateToInitialSchema } from "./migrations/001_initial";
import { seedDefaults, type SqlDatabase } from "./seed";

export type AppDrizzle = ReturnType<typeof drizzle>;

let sqlite: SQLite.SQLiteDatabase | null = null;
let drizzleDb: AppDrizzle | null = null;
let initialization: Promise<AppDrizzle> | null = null;
let releaseWebDatabaseLease: (() => void) | null = null;

async function acquireWebDatabaseLease(): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.locks?.request || releaseWebDatabaseLease) return;
  let signalAcquired!: () => void;
  let signalFailed!: (error: unknown) => void;
  let keepLock!: () => void;
  const acquired = new Promise<void>((resolve, reject) => { signalAcquired = resolve; signalFailed = reject; });
  const hold = new Promise<void>((resolve) => { keepLock = resolve; });
  releaseWebDatabaseLease = keepLock;
  void navigator.locks.request("start.sqlite.opfs.active-instance.v1", { ifAvailable: true }, async (lock) => {
    if (!lock) {
      releaseWebDatabaseLease = null;
      signalFailed(new Error("START is already open in another tab. Close the other START tab, then reload this one. Your saved records have not changed."));
      return;
    }
    signalAcquired();
    await hold;
  }).catch((error: unknown) => {
    releaseWebDatabaseLease?.();
    releaseWebDatabaseLease = null;
    signalFailed(error);
  });
  try { await acquired; }
  catch (error) { releaseWebDatabaseLease = null; throw error; }
}

export function initializeDatabase(): Promise<AppDrizzle> {
  if (initialization) return initialization;
  initialization = (async () => {
    await acquireWebDatabaseLease();
    const connection = await SQLite.openDatabaseAsync("start-local.sqlite");
    await connection.execAsync("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
    const versionRow = await connection.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    const version = versionRow?.user_version ?? 0;
    if (version > CURRENT_SCHEMA_VERSION) throw new Error("This START data was created by a newer app version.");
    if (version < 1) await connection.withTransactionAsync(() => migrateToInitialSchema(connection));
    await connection.withTransactionAsync(() => seedDefaults(connection as unknown as SqlDatabase));
    sqlite = connection;
    drizzleDb = drizzle(connection, { schema });
    return drizzleDb;
  })().catch((error: unknown) => {
    initialization = null;
    releaseWebDatabaseLease?.();
    releaseWebDatabaseLease = null;
    throw error;
  });
  return initialization;
}

/** Repositories use the structural SqlDatabase type so they can be integration-tested. */
export function getSQLiteDatabase(): SqlDatabase {
  if (!sqlite) throw new Error("START's local database has not been initialized.");
  return sqlite as unknown as SqlDatabase;
}

export function getDrizzleDatabase(): AppDrizzle {
  if (!drizzleDb) throw new Error("START's local database has not been initialized.");
  return drizzleDb;
}
