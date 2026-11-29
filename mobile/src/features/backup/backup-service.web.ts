import { exportTables, replaceAllTables } from "../../database/repositories/backup-repository";
import { CURRENT_SCHEMA_VERSION } from "../../database/migrations/001_initial";
import * as Crypto from "expo-crypto";
import { readPhotoBase64, removePhotoFile, writePhotoFromBase64 } from "../ideas/photo-storage";
import { MAX_BACKUP_BYTES, serializeBackup, validateBackup, type BackupFile } from "./backup-format";
import { encryptBackup, inspectBackupFile, MAX_ENCRYPTED_BACKUP_BYTES, type BackupSelection } from "./encrypted-backup";
import { localDateKey } from "../../lib/dates";
import { SETTINGS, setSetting } from "../../database/repositories/settings-repository";
import { PROFILE_PHOTO_BACKUP_KEY, removeProfilePhotoFile, writeProfilePhotoFromBase64 } from "../profile/profile-photo";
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

export async function saveBackupToFolder(password: string): Promise<{ name: string; sizeKb: number } | null> {
  const backup = await buildBackup();
  const envelope = await encryptBackup(backup, password, CURRENT_SCHEMA_VERSION);
  const name = `start-backup-${localDateKey()}-${Date.now().toString(36)}.startbackup`;
  const text = JSON.stringify(envelope);
  download(text, name);
  await setSetting(SETTINGS.lastBackupAt, backup.exportedAt);
  return { name, sizeKb: Math.ceil(new Blob([text]).size / 1024) };
}

export async function savePlaintextBackupToFolder(): Promise<{ name: string; sizeKb: number } | null> {
  const backup = await buildBackup();
  const name = `start-backup-unencrypted-${localDateKey()}-${Date.now().toString(36)}.json`;
  const data = serializeBackup(backup, CURRENT_SCHEMA_VERSION);
  download(data, name);
  await setSetting(SETTINGS.lastBackupAt, backup.exportedAt);
  return { name, sizeKb: Math.ceil(new Blob([data]).size / 1024) };
}

export async function chooseBackupFile(): Promise<BackupSelection | null> {
  const file = await new Promise<File | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json,application/json,text/plain";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
  if (!file) return null;
  if (file.size > MAX_ENCRYPTED_BACKUP_BYTES) return { kind: "invalid", reason: "This backup is larger than START can safely open." };
  try {
    const selection = inspectBackupFile(JSON.parse(await file.text()), CURRENT_SCHEMA_VERSION);
    if (selection.kind === "plain" && file.size > MAX_BACKUP_BYTES) return { kind: "invalid", reason: "This backup is larger than START can safely open (50 MB maximum)." };
    return selection;
  } catch { return { kind: "invalid", reason: "This file couldn't be read as a START backup." }; }
}

export async function restoreFromBackup(backup: BackupFile): Promise<{ safetyCopy: string }> {
  const check = validateBackup(backup, CURRENT_SCHEMA_VERSION);
  if (!check.ok) throw new Error(check.reason);
  const current = await buildBackup();
  const safety = serializeBackup(current, CURRENT_SCHEMA_VERSION);
  await saveSafetyCopy(safety);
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
    if (committed) return { safetyCopy: "browser storage (START › Backup & restore)" };
    for (const uri of staged) await Promise.resolve(removePhotoFile(uri)).catch(() => undefined);
    if (stagedProfile) await Promise.resolve(removeProfilePhotoFile(stagedProfile)).catch(() => undefined);
    throw error;
  }
  return { safetyCopy: "browser storage (START › Backup & restore)" };
}

export async function downloadSafetyCopy(): Promise<boolean> {
  const text = await readSafetyCopy();
  if (!text) return false;
  download(text, `start-before-restore-${localDateKey()}.json`);
  return true;
}
