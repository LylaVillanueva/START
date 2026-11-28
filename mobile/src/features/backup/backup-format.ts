/** Backup file format. A backup is a JSON copy of every START table plus idea photos. */
export const BACKUP_FORMAT = "start-backup";
export const BACKUP_FORMAT_VERSION = 1;

/** Insert order: parents before children so foreign keys hold during restore. */
export const BACKUP_TABLES = [
  "user_profile", "app_settings", "categories", "payment_methods", "point_transactions",
  "trophy_definitions", "earned_trophies", "tasks", "task_completions", "social_sessions",
  "monthly_budgets", "category_limits", "expenses", "goals", "goal_allocations",
  "ideas", "idea_attachments", "daily_reward_claims",
] as const;

export type BackupTable = (typeof BACKUP_TABLES)[number];
export type Row = Record<string, string | number | null>;

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<BackupTable, Row[]>;
  /** attachment id → base64 JPEG/PNG data */
  photos: Record<string, string>;
};

export type BackupCheck = { ok: true; backup: BackupFile; counts: { tasks: number; expenses: number; ideas: number; goals: number } } | { ok: false; reason: string };

export function validateBackup(raw: unknown, currentSchemaVersion: number): BackupCheck {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "This file isn't a START backup." };
  const data = raw as Partial<BackupFile>;
  if (data.format !== BACKUP_FORMAT) return { ok: false, reason: "This file isn't a START backup." };
  if (typeof data.formatVersion !== "number" || data.formatVersion > BACKUP_FORMAT_VERSION) return { ok: false, reason: "This backup was made by a newer version of START. Update the app, then try again." };
  if (typeof data.schemaVersion !== "number" || data.schemaVersion > currentSchemaVersion) return { ok: false, reason: "This backup was made by a newer version of START. Update the app, then try again." };
  if (!data.tables || typeof data.tables !== "object") return { ok: false, reason: "This backup is incomplete and can't be restored." };
  for (const table of BACKUP_TABLES) {
    const rows = (data.tables as Record<string, unknown>)[table];
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) return { ok: false, reason: "This backup is incomplete and can't be restored." };
    for (const row of rows as Record<string, unknown>[]) {
      for (const value of Object.values(row)) if (value !== null && typeof value !== "string" && typeof value !== "number") return { ok: false, reason: "This backup contains data START doesn't recognize." };
    }
  }
  const photos = data.photos && typeof data.photos === "object" ? data.photos : {};
  const tables = data.tables as Record<BackupTable, Row[]>;
  return { ok: true, backup: { ...(data as BackupFile), photos }, counts: { tasks: tables.tasks.length, expenses: tables.expenses.length, ideas: tables.ideas.length, goals: tables.goals.length } };
}
