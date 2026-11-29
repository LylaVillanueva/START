import { Directory, File, Paths, type PickSingleFileResult } from "expo-file-system";
import { exportTables, replaceAllTables } from "../../database/repositories/backup-repository";
import { CURRENT_SCHEMA_VERSION } from "../../database/migrations/001_initial";
import * as Crypto from "expo-crypto";
import { readPhotoBase64, removePhotoFile, writePhotoFromBase64 } from "../ideas/photo-storage";
import { MAX_BACKUP_BYTES, serializeBackup, validateBackup, type BackupFile } from "./backup-format";
import { encryptBackup, inspectBackupFile, MAX_ENCRYPTED_BACKUP_BYTES, type BackupSelection } from "./encrypted-backup";
import { isPickerCancellation } from "./picker-errors";
import { localDateKey } from "../../lib/dates";
import { SETTINGS, setSetting } from "../../database/repositories/settings-repository";
import { PROFILE_PHOTO_BACKUP_KEY, removeProfilePhotoFile, writeProfilePhotoFromBase64 } from "../profile/profile-photo";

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
export async function saveBackupToFolder(password: string): Promise<{ name: string; sizeKb: number } | null> {
  let folder: Directory;
  try { folder = await Directory.pickDirectoryAsync(); }
  catch (error) { if (isPickerCancellation(error)) return null; throw error; }
  if (!folder) return null;
  const backup = await buildBackup();
  const envelope = await encryptBackup(backup, password, CURRENT_SCHEMA_VERSION);
  const name = `start-backup-${localDateKey()}-${Date.now().toString(36)}.startbackup`;
  const file = folder.createFile(name, "application/json");
  const text = JSON.stringify(envelope);
  await file.write(text); // SDK 58: async write — report success only once the file is on disk.
  await setSetting(SETTINGS.lastBackupAt, backup.exportedAt);
  return { name, sizeKb: Math.ceil(text.length / 1024) };
}

export async function savePlaintextBackupToFolder(): Promise<{ name: string; sizeKb: number } | null> {
  let folder: Directory;
  try { folder = await Directory.pickDirectoryAsync(); }
  catch (error) { if (isPickerCancellation(error)) return null; throw error; }
  if (!folder) return null;
  const backup = await buildBackup();
  const name = `start-backup-unencrypted-${localDateKey()}-${Date.now().toString(36)}.json`;
  const text = serializeBackup(backup, CURRENT_SCHEMA_VERSION);
  const file = folder.createFile(name, "application/json");
  await file.write(text);
  await setSetting(SETTINGS.lastBackupAt, backup.exportedAt);
  return { name, sizeKb: Math.ceil(new TextEncoder().encode(text).byteLength / 1024) };
}

/** Lets the person choose a backup file and checks it without changing anything. */
export async function chooseBackupFile(): Promise<BackupSelection | null> {
  let picked: PickSingleFileResult;
  try { picked = await File.pickFileAsync({ mimeTypes: ["application/json", "text/plain", "*/*"] }); }
  catch (error) { if (isPickerCancellation(error)) return null; throw error; }
  if (picked.canceled || !picked.result) return null;
  if ((picked.result.size ?? 0) > MAX_ENCRYPTED_BACKUP_BYTES) return { kind: "invalid", reason: "This backup is larger than START can safely open." };
  try {
    const text = await picked.result.text();
    const size = new TextEncoder().encode(text).byteLength;
    const selection = inspectBackupFile(JSON.parse(text), CURRENT_SCHEMA_VERSION);
    if (selection.kind === "plain" && size > MAX_BACKUP_BYTES) return { kind: "invalid", reason: "This backup is larger than START can safely open (50 MB maximum)." };
    return selection;
  }
  catch { return { kind: "invalid", reason: "This file couldn't be read as a START backup." }; }
}

/**
 * Replaces all data with the backup. A safety copy of the current data is written first
 * to START's private folder, so a mistaken restore can be reported and recovered.
 */
export async function restoreFromBackup(backup: BackupFile): Promise<{ safetyCopy: string }> {
  const check = validateBackup(backup, CURRENT_SCHEMA_VERSION);
  if (!check.ok) throw new Error(check.reason);
  const current = await buildBackup();
  const safetyDir = new Directory(Paths.document, "backups");
  if (!safetyDir.exists) safetyDir.create({ intermediates: true, idempotent: true });
  const safety = new File(safetyDir, `before-restore-${Date.now()}.json`);
  safety.create();
  await safety.write(serializeBackup(current, CURRENT_SCHEMA_VERSION));

  const staged = new Set<string>();
  let stagedProfile: string | undefined;
  let committed = false;
  try {
    const attachments = [];
    for (const row of backup.tables.idea_attachments) {
      const data = backup.photos[String(row.id)];
      if (!data) { attachments.push(row); continue; }
      const uri = await writePhotoFromBase64(Crypto.randomUUID(), data, String(row.mime_type));
      staged.add(uri);
      attachments.push({ ...row, local_uri: uri });
    }
    const profileData = backup.photos[PROFILE_PHOTO_BACKUP_KEY];
    const oldProfile = String(current.tables.app_settings.find((row) => row.key === SETTINGS.profilePhotoUri)?.value ?? "");
    if (profileData) stagedProfile = await writeProfilePhotoFromBase64(profileData, oldProfile);
    const settings = backup.tables.app_settings.map((row) => row.key === SETTINGS.profilePhotoUri
      ? { ...row, value: profileData ? stagedProfile! : "" }
      : row);
    await replaceAllTables({ tables: { ...backup.tables, idea_attachments: attachments, app_settings: settings } });
    committed = true;

    const retained = new Set(attachments.map((row) => String(row.local_uri)));
    const obsolete = current.tables.idea_attachments.map((row) => String(row.local_uri)).filter((uri) => !retained.has(uri));
    for (const uri of obsolete) await Promise.resolve(removePhotoFile(uri)).catch(() => undefined);
    if (oldProfile && oldProfile !== stagedProfile) await Promise.resolve(removeProfilePhotoFile(oldProfile)).catch(() => undefined);
  } catch (error) {
    if (committed) return { safetyCopy: safety.uri };
    for (const uri of staged) await Promise.resolve(removePhotoFile(uri)).catch(() => undefined);
    if (stagedProfile) await Promise.resolve(removeProfilePhotoFile(stagedProfile)).catch(() => undefined);
    throw error;
  }
  return { safetyCopy: safety.uri };
}

/** Native safety copies live beside the app database; web builds provide a download action. */
export async function downloadSafetyCopy(): Promise<boolean> { return false; }
