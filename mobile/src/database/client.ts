import * as SQLite from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { schema } from "./schema";
import { CURRENT_SCHEMA_VERSION, migrateToInitialSchema } from "./migrations/001_initial";
import { seedDefaults, type SqlDatabase } from "./seed";

export type AppDrizzle = ReturnType<typeof drizzle>;

let sqlite: SQLite.SQLiteDatabase | null = null;
let drizzleDb: AppDrizzle | null = null;
let initialization: Promise<AppDrizzle> | null = null;

export function initializeDatabase(): Promise<AppDrizzle> {
  if (initialization) return initialization;
  initialization = (async () => {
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
