import * as Crypto from "expo-crypto";
import { getSetting, setSetting, SETTINGS } from "../../database/repositories/settings-repository";
import type { PickedPhoto } from "../ideas/photo-storage";
import { getPhotoBlob, isStoredPhoto, photoFromBase64, putPhoto, removePhoto, resolvePhotoUri } from "../ideas/web-photo-store";

export const PROFILE_PHOTO_BACKUP_KEY = "profile-photo";

export async function getProfilePhotoUri(): Promise<string | null> {
  const stored = await getSetting(SETTINGS.profilePhotoUri, "");
  if (!stored) return null;
  if (!isStoredPhoto(stored)) return null;
  return await getPhotoBlob(stored) ? resolvePhotoUri(stored) : null;
}

export async function saveProfilePhoto(photo: PickedPhoto): Promise<void> {
  const previous = await getSetting(SETTINGS.profilePhotoUri, "");
  const response = await fetch(photo.uri);
  if (!response.ok) throw new Error("That photo couldn't be read. Choose it again and retry.");
  const uri = await putPhoto(Crypto.randomUUID(), await response.blob(), photo.mimeType);
  try { await setSetting(SETTINGS.profilePhotoUri, uri); }
  catch (error) { await removePhoto(uri); throw error; }
  if (previous) await removePhoto(previous);
}

export async function removeProfilePhoto(): Promise<void> {
  const previous = await getSetting(SETTINGS.profilePhotoUri, "");
  await setSetting(SETTINGS.profilePhotoUri, "");
  if (previous) await removePhoto(previous);
}

export async function writeProfilePhotoFromBase64(base64: string, _previousUri: string): Promise<string> {
  const mimeType = base64.startsWith("iVBORw0KGgo") ? "image/png" : "image/jpeg";
  return photoFromBase64(`profile-${Crypto.randomUUID()}`, base64, mimeType);
}

export async function removeProfilePhotoFile(uri: string): Promise<void> { await removePhoto(uri); }
