import * as Crypto from "expo-crypto";
import * as ImagePicker from "expo-image-picker";
import { Directory, File, Paths } from "expo-file-system";
import type { PhotoInput } from "../../database/repositories/idea-repository";

/** Idea photos are copied into START's private document folder so they survive the picker's cache being cleared. */
function photoDirectory(): Directory {
  const directory = new Directory(Paths.document, "idea-photos");
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

const extensionFor = (mimeType: string) => (mimeType === "image/png" ? "png" : "jpg");

export async function persistPhoto(sourceUri: string, mimeType = "image/jpeg"): Promise<PhotoInput> {
  const id = Crypto.randomUUID();
  const destination = new File(photoDirectory(), `${id}.${extensionFor(mimeType)}`);
  await new File(sourceUri).copy(destination);
  return { id, localUri: destination.uri, mimeType };
}

export function deletePhotoFiles(uris: readonly string[]): void {
  for (const uri of uris) {
    try { const file = new File(uri); if (file.exists) file.delete(); } catch { /* a missing file is fine */ }
  }
}

export async function removePhotoFile(uri: string): Promise<void> {
  deletePhotoFiles([uri]);
}

export async function readPhotoBase64(uri: string): Promise<string | null> {
  try { const file = new File(uri); return file.exists ? await file.base64() : null; } catch { return null; }
}

export async function writePhotoFromBase64(id: string, base64: string, mimeType: string): Promise<string> {
  const file = new File(photoDirectory(), `${id}.${extensionFor(mimeType)}`);
  if (file.exists) file.delete();
  file.create();
  // SDK 58: File.write() is async; await it so the photo exists before the database points to it.
  await file.write(base64, { encoding: "base64" });
  return file.uri;
}

export type PickedPhoto = { uri: string; mimeType: string };
export function resolvePhotoUri(uri: string): Promise<string> { return Promise.resolve(uri); }
export function releasePhotoUri(_uri: string): void {}

/**
 * Returns null when the person cancels; throws a readable error when permission is refused.
 * `square` lets the person crop to a square first (used for the profile picture).
 */
export async function pickPhoto(source: "camera" | "library", { square = false } = {}): Promise<PickedPhoto | null> {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error("START needs camera access to take a photo. You can allow it in your phone's settings, or choose a photo instead.");
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: "images", quality: 0.7, exif: false, ...(square ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : { allowsEditing: false }) };
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" };
}
