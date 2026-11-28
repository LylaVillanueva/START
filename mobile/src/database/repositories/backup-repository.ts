import { getSQLiteDatabase } from "../client";
import { CURRENT_SCHEMA_VERSION } from "../migrations/001_initial";
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, BACKUP_TABLES, type BackupFile, type Row } from "../../features/backup/backup-format";

/** Reads every table into a backup object (photos are added by the backup service). */
export async function exportTables(): Promise<Omit<BackupFile, "photos">> {
  const db = getSQLiteDatabase();
  const tables = {} as BackupFile["tables"];
  for (const table of BACKUP_TABLES) tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table}`);
  return { format: BACKUP_FORMAT, formatVersion: BACKUP_FORMAT_VERSION, schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables };
}

/**
 * Replaces all START data with the backup in one transaction. If anything fails,
 * nothing changes. Only columns that exist in this app's schema are written.
 */
export async function replaceAllTables(backup: Pick<BackupFile, "tables">): Promise<void> {
  const db = getSQLiteDatabase();
  await db.withTransactionAsync(async () => {
    for (const table of [...BACKUP_TABLES].reverse()) await db.runAsync(`DELETE FROM ${table}`);
    for (const table of BACKUP_TABLES) {
      const columns = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`)).map((column) => column.name));
      for (const row of backup.tables[table]) {
        const keys = Object.keys(row).filter((key) => columns.has(key));
        if (!keys.length) continue;
        await db.runAsync(`INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`, ...keys.map((key) => row[key] ?? null));
      }
    }
  });
}
