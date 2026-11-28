import { Directory, File, Paths } from "expo-file-system";
import { exportTables, replaceAllTables } from "../../database/repositories/backup-repository";
import { CURRENT_SCHEMA_VERSION } from "../../database/migrations/001_initial";
import { readPhotoBase64, writePhotoFromBase64 } from "../ideas/photo-storage";
import { validateBackup, type BackupCheck, type BackupFile } from "./backup-format";
import { localDateKey } from "../../lib/dates";

async function buildBackup(): Promise<BackupFile> {
  const base = await exportTables();
  const photos: Record<string, string> = {};
  for (const attachment of base.tables.idea_attachments) {
    const data = await readPhotoBase64(String(attachment.local_uri));
    if (data) photos[String(attachment.id)] = data;
  }
  return { ...base, photos };
}

/** Asks the person for a folder and writes a dated backup file there. Returns null if they cancel. */
export async function saveBackupToFolder(): Promise<{ name: string; sizeKb: number } | null> {
  let folder: Directory;
  try { folder = await Directory.pickDirectoryAsync(); } catch { return null; }
  if (!folder) return null;
  const backup = await buildBackup();
  const name = `start-backup-${localDateKey()}-${Date.now().toString(36)}.json`;
  const file = folder.createFile(name, "application/json");
  const text = JSON.stringify(backup);
  file.write(text);
  return { name, sizeKb: Math.ceil(text.length / 1024) };
}

/** Lets the person choose a backup file and checks it without changing anything. */
export async function chooseBackupFile(): Promise<BackupCheck | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ["application/json", "text/plain", "*/*"] });
  if (picked.canceled || !picked.result) return null;
  try { return validateBackup(JSON.parse(await picked.result.text()), CURRENT_SCHEMA_VERSION); }
  catch { return { ok: false, reason: "This file couldn't be read as a START backup." }; }
}

/**
 * Replaces all data with the backup. A safety copy of the current data is written first
 * to START's private folder, so a mistaken restore can be reported and recovered.
 */
export async function restoreFromBackup(backup: BackupFile): Promise<{ safetyCopy: string }> {
  const safetyDir = new Directory(Paths.document, "backups");
  if (!safetyDir.exists) safetyDir.create({ intermediates: true, idempotent: true });
  const safety = new File(safetyDir, `before-restore-${Date.now()}.json`);
  safety.create();
  safety.write(JSON.stringify(await buildBackup()));

  const tables = { ...backup.tables, idea_attachments: backup.tables.idea_attachments.map((row) => {
    const data = backup.photos[String(row.id)];
    if (!data) return row;
    return { ...row, local_uri: writePhotoFromBase64(String(row.id), data, String(row.mime_type ?? "image/jpeg")) };
  }) };
  await replaceAllTables({ tables });
  return { safetyCopy: safety.uri };
}
