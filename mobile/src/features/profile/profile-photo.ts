import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { getSetting, setSetting, SETTINGS } from "../../database/repositories/settings-repository";
import type { PickedPhoto } from "../ideas/photo-storage";

/**
 * The profile picture is a copy in START's private folder; its path is kept in app_settings,
 * so no database table changes. Backups carry the picture under PROFILE_PHOTO_BACKUP_KEY.
 */
export const PROFILE_PHOTO_BACKUP_KEY = "profile-photo";

function profileDirectory(): Directory {
  const directory = new Directory(Paths.document, "profile");
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

const extensionFor = (mimeType: string) => (mimeType === "image/png" ? "png" : "jpg");

function deleteQuietly(uri: string) {
  try { const file = new File(uri); if (file.exists) file.delete(); } catch { /* already gone */ }
}

/** The saved picture's path, or null when there is none or its file is missing. */
export async function getProfilePhotoUri(): Promise<string | null> {
  const uri = await getSetting(SETTINGS.profilePhotoUri, "");
  if (!uri) return null;
  try { return new File(uri).exists ? uri : null; } catch { return null; }
}

/** Copies the picked photo in, points the setting at it, then removes the previous picture. */
export async function saveProfilePhoto(photo: PickedPhoto): Promise<void> {
  const previous = await getSetting(SETTINGS.profilePhotoUri, "");
  const destination = new File(profileDirectory(), `${Crypto.randomUUID()}.${extensionFor(photo.mimeType)}`);
  await new File(photo.uri).copy(destination);
  try { await setSetting(SETTINGS.profilePhotoUri, destination.uri); }
  catch (error) { deleteQuietly(destination.uri); throw error; }
  if (previous) deleteQuietly(previous);
}

export async function removeProfilePhoto(): Promise<void> {
  const previous = await getSetting(SETTINGS.profilePhotoUri, "");
  await setSetting(SETTINGS.profilePhotoUri, "");
  if (previous) deleteQuietly(previous);
}

/** Writes a picture from a backup and returns its new path (paths differ between installs). */
export async function writeProfilePhotoFromBase64(base64: string, previousUri: string): Promise<string> {
  const file = new File(profileDirectory(), `${Crypto.randomUUID()}.${previousUri.endsWith(".png") ? "png" : "jpg"}`);
  file.create();
  await file.write(base64, { encoding: "base64" });
  return file.uri;
}

export function removeProfilePhotoFile(uri: string): void { deleteQuietly(uri); }
