import { exportTables, replaceAllTables } from "../../database/repositories/backup-repository";
import { CURRENT_SCHEMA_VERSION } from "../../database/migrations/001_initial";
import { readPhotoBase64, writePhotoFromBase64 } from "../ideas/photo-storage";
import { validateBackup, type BackupCheck, type BackupFile } from "./backup-format";
import { localDateKey } from "../../lib/dates";
import { SETTINGS, setSetting } from "../../database/repositories/settings-repository";
import { PROFILE_PHOTO_BACKUP_KEY, writeProfilePhotoFromBase64 } from "../profile/profile-photo";
import { saveSafetyCopy, readSafetyCopy } from "./safety-store.web";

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

function download(text: string, name: string): void {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; anchor.rel = "noopener"; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function saveBackupToFolder(): Promise<{ name: string; sizeKb: number } | null> {
  const backup = await buildBackup();
  const name = `start-backup-${localDateKey()}-${Date.now().toString(36)}.json`;
  const text = JSON.stringify(backup);
  download(text, name);
  await setSetting(SETTINGS.lastBackupAt, backup.exportedAt);
  return { name, sizeKb: Math.ceil(new Blob([text]).size / 1024) };
}

export async function chooseBackupFile(): Promise<BackupCheck | null> {
  const file = await new Promise<File | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json,application/json,text/plain";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
  if (!file) return null;
  try { return validateBackup(JSON.parse(await file.text()), CURRENT_SCHEMA_VERSION); }
  catch { return { ok: false, reason: "This file couldn't be read as a START backup." }; }
}

export async function restoreFromBackup(backup: BackupFile): Promise<{ safetyCopy: string }> {
  const safety = JSON.stringify(await buildBackup());
  await saveSafetyCopy(safety);
  const attachments = [];
  for (const row of backup.tables.idea_attachments) {
    const data = backup.photos[String(row.id)];
    attachments.push(data ? { ...row, local_uri: await writePhotoFromBase64(String(row.id), data, String(row.mime_type ?? "image/jpeg")) } : row);
  }
  const profileData = backup.photos[PROFILE_PHOTO_BACKUP_KEY];
  const settings = [];
  for (const row of backup.tables.app_settings) {
    settings.push(row.key === SETTINGS.profilePhotoUri && row.value && profileData
      ? { ...row, value: await writeProfilePhotoFromBase64(profileData, String(row.value)) }
      : row);
  }
  await replaceAllTables({ tables: { ...backup.tables, idea_attachments: attachments, app_settings: settings } });
  return { safetyCopy: "browser storage (START › Backup & restore)" };
}

export async function downloadSafetyCopy(): Promise<boolean> {
  const text = await readSafetyCopy();
  if (!text) return false;
  download(text, `start-before-restore-${localDateKey()}.json`);
  return true;
}
