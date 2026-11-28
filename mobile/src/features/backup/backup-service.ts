import { Directory, File, Paths, type PickSingleFileResult } from "expo-file-system";
import { exportTables, replaceAllTables } from "../../database/repositories/backup-repository";
import { CURRENT_SCHEMA_VERSION } from "../../database/migrations/001_initial";
import { readPhotoBase64, writePhotoFromBase64 } from "../ideas/photo-storage";
import { validateBackup, type BackupCheck, type BackupFile } from "./backup-format";
import { isPickerCancellation } from "./picker-errors";
import { localDateKey } from "../../lib/dates";
import { SETTINGS, setSetting } from "../../database/repositories/settings-repository";
import { PROFILE_PHOTO_BACKUP_KEY, writeProfilePhotoFromBase64 } from "../profile/profile-photo";

async function buildBackup(): Promise<BackupFile> {
  const base = await exportTables();
  const photos: Record<string, string> = {};
  for (const attachment of base.tables.idea_attachments) {
    const data = await readPhotoBase64(String(attachment.local_uri));
    if (data) photos[String(attachment.id)] = data;
  }
  const profileUri = base.tables.app_settings.find((row) => row.key === SETTINGS.profilePhotoUri)?.value;
  if (profileUri) {
    const data = await readPhotoBase64(String(profileUri));
    if (data) photos[PROFILE_PHOTO_BACKUP_KEY] = data;
  }
  return { ...base, photos };
}

/** Asks the person for a folder and writes a dated backup file there. Returns null if they cancel. */
export async function saveBackupToFolder(): Promise<{ name: string; sizeKb: number } | null> {
  let folder: Directory;
  try { folder = await Directory.pickDirectoryAsync(); }
  catch (error) { if (isPickerCancellation(error)) return null; throw error; }
  if (!folder) return null;
  const backup = await buildBackup();
  const name = `start-backup-${localDateKey()}-${Date.now().toString(36)}.json`;
  const file = folder.createFile(name, "application/json");
  const text = JSON.stringify(backup);
  await file.write(text); // SDK 58: async write — report success only once the file is on disk.
  await setSetting(SETTINGS.lastBackupAt, backup.exportedAt);
  return { name, sizeKb: Math.ceil(text.length / 1024) };
}

/** Lets the person choose a backup file and checks it without changing anything. */
export async function chooseBackupFile(): Promise<BackupCheck | null> {
  let picked: PickSingleFileResult;
  try { picked = await File.pickFileAsync({ mimeTypes: ["application/json", "text/plain", "*/*"] }); }
  catch (error) { if (isPickerCancellation(error)) return null; throw error; }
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
  await safety.write(JSON.stringify(await buildBackup()));

  const attachments = [];
  for (const row of backup.tables.idea_attachments) {
    const data = backup.photos[String(row.id)];
    attachments.push(data ? { ...row, local_uri: await writePhotoFromBase64(String(row.id), data, String(row.mime_type ?? "image/jpeg")) } : row);
  }
  // The profile picture's path is rewritten to where its file now lives on this phone.
  const profileData = backup.photos[PROFILE_PHOTO_BACKUP_KEY];
  const settings = [];
  for (const row of backup.tables.app_settings) {
    settings.push(row.key === SETTINGS.profilePhotoUri && row.value && profileData ? { ...row, value: await writeProfilePhotoFromBase64(profileData, String(row.value)) } : row);
  }
  const tables = { ...backup.tables, idea_attachments: attachments, app_settings: settings };
  await replaceAllTables({ tables });
  return { safetyCopy: safety.uri };
}

/** Native safety copies live beside the app database; web builds provide a download action. */
export async function downloadSafetyCopy(): Promise<boolean> { return false; }
