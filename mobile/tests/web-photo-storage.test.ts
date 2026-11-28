/** @jest-environment node */
require("fake-indexeddb/auto");
const { getPhotoBlob, photoFromBase64, removePhoto } = require("../src/features/ideas/web-photo-store") as typeof import("../src/features/ideas/web-photo-store");
const { readSafetyCopy, saveSafetyCopy } = require("../src/features/backup/safety-store.web") as typeof import("../src/features/backup/safety-store.web");

function clearMediaDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase("start-media-v1");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

describe("web IndexedDB storage", () => {
  beforeEach(async () => { await clearMediaDatabase(); });
  afterEach(async () => { await clearMediaDatabase(); });

  it("persists and reads an idea photo blob by its stable SQLite URI key", async () => {
    const uri = await photoFromBase64("idea-17", "aGVsbG8=", "image/jpeg");
    expect(uri).toBe("start-blob:idea-17");
    expect(await getPhotoBlob(uri)).toBeTruthy();
    await removePhoto(uri);
    expect(await getPhotoBlob(uri)).toBeNull();
  });

  it("saves and reads the pre-restore safety copy in the same versioned database", async () => {
    const snapshot = JSON.stringify({ format: "start-backup", tables: { tasks: [{ id: "task-1" }] }, photos: {} });
    await saveSafetyCopy(snapshot);
    expect(await readSafetyCopy()).toBe(snapshot);
  });
});
