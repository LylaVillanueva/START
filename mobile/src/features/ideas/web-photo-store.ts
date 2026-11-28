/** Browser-only persistent photo store. SQLite keeps relational data; IndexedDB owns photo blobs. */
const DB_NAME = "start-media-v1";
const STORE = "photos";
const PREFIX = "start-blob:";

type StoredPhoto = { id: string; blob: Blob; mimeType: string; updatedAt: string };

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
      if (!request.result.objectStoreNames.contains("restore-safety")) request.result.createObjectStore("restore-safety", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Browser photo storage couldn't be opened."));
  });
}

async function write(record: StoredPhoto): Promise<void> {
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Photo couldn't be saved."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Photo save was interrupted."));
  });
  database.close();
}

export function isStoredPhoto(uri: string): boolean { return uri.startsWith(PREFIX); }
export function photoKey(uri: string): string { return uri.startsWith(PREFIX) ? uri.slice(PREFIX.length) : uri; }

export async function putPhoto(id: string, blob: Blob, mimeType = blob.type || "image/jpeg"): Promise<string> {
  await write({ id, blob, mimeType, updatedAt: new Date().toISOString() });
  return `${PREFIX}${id}`;
}

export async function getPhotoBlob(uri: string): Promise<Blob | null> {
  if (!isStoredPhoto(uri)) return null;
  const database = await db();
  const result = await new Promise<StoredPhoto | undefined>((resolve, reject) => {
    const request = database.transaction(STORE, "readonly").objectStore(STORE).get(photoKey(uri));
    request.onsuccess = () => resolve(request.result as StoredPhoto | undefined);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return result?.blob ?? null;
}

export async function removePhoto(uri: string): Promise<void> {
  if (!isStoredPhoto(uri)) return;
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).delete(photoKey(uri));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

export async function photoToBase64(uri: string): Promise<string | null> {
  const blob = await getPhotoBlob(uri);
  if (!blob) return null;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function photoFromBase64(id: string, base64: string, mimeType: string): Promise<string> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return putPhoto(id, new Blob([bytes], { type: mimeType }), mimeType);
}

export async function resolvePhotoUri(uri: string): Promise<string> {
  const blob = await getPhotoBlob(uri);
  return blob ? URL.createObjectURL(blob) : "";
}

export function releasePhotoUri(uri: string): void {
  if (uri.startsWith("blob:")) URL.revokeObjectURL(uri);
}
