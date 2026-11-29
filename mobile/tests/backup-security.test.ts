import { BACKUP_FORMAT, BACKUP_TABLES, MAX_ROWS_PER_TABLE, validateBackup } from "../src/features/backup/backup-format";

function emptyBackup() {
  return {
    format: BACKUP_FORMAT,
    formatVersion: 1,
    schemaVersion: 1,
    exportedAt: "2026-11-29T00:00:00.000Z",
    tables: Object.fromEntries(BACKUP_TABLES.map((name) => [name, []])),
    photos: {},
  };
}

describe("backup input validation", () => {
  it("accepts an empty but structurally complete backup", () => {
    expect(validateBackup(emptyBackup(), 1).ok).toBe(true);
  });

  it("rejects unknown root data and incomplete table sets", () => {
    const backup = emptyBackup() as Record<string, any>;
    backup.privateRecords = [{ secret: "fixture only" }];
    expect(validateBackup(backup, 1).ok).toBe(false);
    delete backup.privateRecords;
    delete backup.tables.tasks;
    expect(validateBackup(backup, 1).ok).toBe(false);
  });

  it("rejects unknown or missing per-table columns and unsafe numeric ranges", () => {
    const backup = emptyBackup() as any;
    backup.tables.tasks.push({
      id: "task-fixture", title: "Fixture", description: "", scheduled_date: "2026-11-29",
      scheduled_time: null, priority: 0, reward_minor: 5, completed_at: null,
      created_at: "2026-11-29T00:00:00.000Z", updated_at: "2026-11-29T00:00:00.000Z", surprise: "no",
    });
    expect(validateBackup(backup, 1).ok).toBe(false);
    delete backup.tables.tasks[0].surprise;
    backup.tables.tasks[0].reward_minor = Number.MAX_SAFE_INTEGER;
    expect(validateBackup(backup, 1).ok).toBe(false);
    delete backup.tables.tasks[0].updated_at;
    expect(validateBackup(backup, 1).ok).toBe(false);
  });

  it("rejects oversized tables, unsupported image bytes, and unreferenced photos", () => {
    const tooMany = emptyBackup() as any;
    tooMany.tables.tasks = Array.from({ length: MAX_ROWS_PER_TABLE + 1 }, () => ({}));
    expect(validateBackup(tooMany, 1).ok).toBe(false);

    const invalidImage = emptyBackup() as any;
    invalidImage.photos["profile-photo"] = btoa("not an image");
    expect(validateBackup(invalidImage, 1).ok).toBe(false);
    delete invalidImage.photos["profile-photo"];
    invalidImage.photos["missing-attachment"] = "aGVsbG8=";
    expect(validateBackup(invalidImage, 1).ok).toBe(false);
  });
});
