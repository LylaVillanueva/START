import * as Crypto from "expo-crypto";
import * as ImagePicker from "expo-image-picker";
import type { PhotoInput } from "../../database/repositories/idea-repository";
import { photoFromBase64, photoToBase64, putPhoto, removePhoto, resolvePhotoUri } from "./web-photo-store";

export type PickedPhoto = { uri: string; mimeType: string };
export { resolvePhotoUri };
export function releasePhotoUri(uri: string): void { if (uri.startsWith("blob:")) URL.revokeObjectURL(uri); }

export async function persistPhoto(sourceUri: string, mimeType = "image/jpeg"): Promise<PhotoInput> {
  const response = await fetch(sourceUri);
  if (!response.ok) throw new Error("That photo couldn't be read. Choose it again and retry.");
  const uri = await putPhoto(Crypto.randomUUID(), await response.blob(), mimeType);
  return { id: uri.slice("start-blob:".length), localUri: uri, mimeType };
}

export function deletePhotoFiles(uris: readonly string[]): void {
  for (const uri of uris) void removePhoto(uri).catch(() => undefined);
}

export async function removePhotoFile(uri: string): Promise<void> { await removePhoto(uri); }

export async function readPhotoBase64(uri: string): Promise<string | null> { return photoToBase64(uri); }
export async function writePhotoFromBase64(id: string, base64: string, mimeType: string): Promise<string> { return photoFromBase64(id, base64, mimeType); }

export async function pickPhoto(source: "camera" | "library", { square = false } = {}): Promise<PickedPhoto | null> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: "images", quality: 0.7, exif: false,
    ...(square ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : { allowsEditing: false }),
  };
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" };
}
