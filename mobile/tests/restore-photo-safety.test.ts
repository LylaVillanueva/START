/** @jest-environment node */
require("fake-indexeddb/auto");

jest.mock("../src/database/repositories/backup-repository", () => ({ exportTables: jest.fn(), replaceAllTables: jest.fn() }));
jest.mock("../src/features/ideas/photo-storage", () => ({ readPhotoBase64: jest.fn(), writePhotoFromBase64: jest.fn(), removePhotoFile: jest.fn() }));
jest.mock("../src/features/profile/profile-photo", () => ({ PROFILE_PHOTO_BACKUP_KEY: "profile-photo", writeProfilePhotoFromBase64: jest.fn(), removeProfilePhotoFile: jest.fn() }));
jest.mock("../src/database/repositories/settings-repository", () => ({ SETTINGS: { profilePhotoUri: "profile_photo_uri" }, setSetting: jest.fn() }));

import { exportTables, replaceAllTables } from "../src/database/repositories/backup-repository";
import { readPhotoBase64, removePhotoFile, writePhotoFromBase64 } from "../src/features/ideas/photo-storage";
import { removeProfilePhotoFile, writeProfilePhotoFromBase64 } from "../src/features/profile/profile-photo";
import { restoreFromBackup } from "../src/features/backup/backup-service.web";
import { BACKUP_FORMAT, BACKUP_TABLES, type BackupFile } from "../src/features/backup/backup-format";
import { SETTINGS } from "../src/database/repositories/settings-repository";
import { readSafetyCopy } from "../src/features/backup/safety-store.web";

const jpeg = "/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==";

function tables(): BackupFile["tables"] {
  return Object.fromEntries(BACKUP_TABLES.map((table) => [table, []])) as unknown as BackupFile["tables"];
}

function existingBackup(): BackupFile {
  const data = tables();
  data.ideas.push({ id: "idea-existing", title: "Fictional idea", notes: "", created_at: "2026-11-29T00:00:00.000Z", updated_at: "2026-11-29T00:00:00.000Z", reward_eligible: 0, awarded_minor: 0 });
  data.idea_attachments.push({ id: "attachment-existing", idea_id: "idea-existing", local_uri: "start-blob:old-photo", mime_type: "image/jpeg", created_at: "2026-11-29T00:00:00.000Z" });
  data.app_settings.push({ key: SETTINGS.profilePhotoUri, value: "start-blob:old-profile", updated_at: "2026-11-29T00:00:00.000Z" });
  return { format: BACKUP_FORMAT, formatVersion: 1, schemaVersion: 1, exportedAt: "2026-11-29T00:00:00.000Z", tables: data, photos: { "attachment-existing": jpeg, "profile-photo": jpeg } };
}

async function clearMediaDatabase(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("start-media-v1");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

describe("restore photo staging", () => {
  beforeEach(async () => {
    await clearMediaDatabase();
    jest.clearAllMocks();
    (exportTables as jest.Mock).mockResolvedValue(existingBackup());
    (readPhotoBase64 as jest.Mock).mockResolvedValue(jpeg);
    (writePhotoFromBase64 as jest.Mock).mockResolvedValue("start-blob:staged-photo");
    (writeProfilePhotoFromBase64 as jest.Mock).mockResolvedValue("start-blob:staged-profile");
  });
  afterEach(async () => { await clearMediaDatabase(); });

  it("keeps existing photo paths and a recovery copy if the database transaction fails", async () => {
    (replaceAllTables as jest.Mock).mockRejectedValue(new Error("fixture transaction failure"));
    await expect(restoreFromBackup(existingBackup())).rejects.toThrow("fixture transaction failure");
    expect(removePhotoFile).toHaveBeenCalledWith("start-blob:staged-photo");
    expect(removeProfilePhotoFile).toHaveBeenCalledWith("start-blob:staged-profile");
    expect(removePhotoFile).not.toHaveBeenCalledWith("start-blob:old-photo");
    expect(removeProfilePhotoFile).not.toHaveBeenCalledWith("start-blob:old-profile");
    expect(await readSafetyCopy()).toContain("start-blob:old-photo");
  });

  it("only removes old referenced photos after the replacement transaction commits", async () => {
    (replaceAllTables as jest.Mock).mockResolvedValue(undefined);
    await restoreFromBackup(existingBackup());
    expect(replaceAllTables).toHaveBeenCalledTimes(1);
    expect(removePhotoFile).toHaveBeenCalledWith("start-blob:old-photo");
    expect(removeProfilePhotoFile).toHaveBeenCalledWith("start-blob:old-profile");
  });
});
