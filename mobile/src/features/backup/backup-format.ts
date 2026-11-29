/** Backup file format. Backups contain a JSON copy of local START tables and photos. */
export const BACKUP_FORMAT = "start-backup";
export const BACKUP_FORMAT_VERSION = 1;
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
export const MAX_ROWS_PER_TABLE = 50_000;
export const MAX_TOTAL_ROWS = 100_000;
export const MAX_PHOTOS = 10_000;
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const MAX_TOTAL_PHOTO_BYTES = 25 * 1024 * 1024;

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
  /** attachment id (or "profile-photo") → base64 JPEG/PNG data */
  photos: Record<string, string>;
};

export type BackupCheck = { ok: true; backup: BackupFile; counts: { tasks: number; expenses: number; ideas: number; goals: number } } | { ok: false; reason: string };

type Rule = { kind: "text"; max: number; nullable?: boolean } | { kind: "int"; min?: number; max?: number; nullable?: boolean };
const text = (max: number, nullable = false): Rule => ({ kind: "text", max, nullable });
const int = (min = -2_147_483_648, max = 2_147_483_647, nullable = false): Rule => ({ kind: "int", min, max, nullable });
const flag = () => int(0, 1);
const stamp = () => text(64);
const id = () => text(160);

/** Exact version-1 SQLite columns and bounded types. Unknown columns are rejected. */
const TABLE_FIELDS: Record<BackupTable, Record<string, Rule>> = {
  user_profile: { id: int(1, 1), display_name: text(120), created_at: stamp(), updated_at: stamp() },
  app_settings: { key: text(100), value: text(5_000), updated_at: stamp() },
  categories: { id: id(), name: text(100), archived_at: text(64, true), deduct_points_enabled: flag(), created_at: stamp(), updated_at: stamp() },
  payment_methods: { id: id(), name: text(100), archived_at: text(64, true), created_at: stamp() },
  point_transactions: { id: id(), transaction_type: text(80), signed_amount_minor: int(), source_type: text(80), source_id: id(), idempotency_key: text(200), description: text(500), created_at: stamp() },
  trophy_definitions: { id: id(), name: text(100), threshold_minor: int(0), sort_order: int(0), active: flag() },
  earned_trophies: { trophy_id: id(), qualified_at: stamp(), qualified_lifetime_minor: int(0) },
  tasks: { id: id(), title: text(300), description: text(10_000), scheduled_date: text(10), scheduled_time: text(20, true), priority: int(0, 10), reward_minor: int(0), completed_at: text(64, true), created_at: stamp(), updated_at: stamp() },
  task_completions: { id: id(), task_id: id(), sequence: int(1), completed_at: stamp(), active: flag() },
  social_sessions: { id: id(), started_at: stamp(), ended_at: text(64, true), elapsed_seconds: int(0), rate_minor_per_minute: int(0), amount_minor: int(0), deduct_points: flag(), point_transaction_id: text(160, true) },
  monthly_budgets: { month: text(7), amount_minor: int(0), created_at: stamp(), updated_at: stamp() },
  category_limits: { month: text(7), category_id: id(), amount_minor: int(0), updated_at: stamp() },
  expenses: { id: id(), amount_minor: int(1), category_id: id(), payment_method_id: id(), purchase_date: text(10), purchase_time: text(20, true), description: text(2_000), deduct_points: flag(), point_transaction_id: text(160, true), created_at: stamp(), updated_at: stamp() },
  goals: { id: id(), title: text(300), description: text(10_000), target_minor: int(0), target_date: text(10, true), featured: flag(), status: text(30), created_at: stamp(), updated_at: stamp() },
  goal_allocations: { id: id(), goal_id: id(), amount_minor: int(0), allocation_type: text(40), created_at: stamp() },
  ideas: { id: id(), title: text(300), notes: text(20_000), created_at: stamp(), updated_at: stamp(), reward_eligible: flag(), awarded_minor: int(0) },
  idea_attachments: { id: id(), idea_id: id(), local_uri: text(2_048), mime_type: text(40), created_at: stamp() },
  daily_reward_claims: { local_date: text(10), slot: int(0, 100), idea_id: id(), point_transaction_id: id(), claimed_at: stamp() },
};

const invalid = (reason: string): BackupCheck => ({ ok: false, reason });
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

function validRow(table: BackupTable, value: unknown): value is Row {
  if (!isObject(value)) return false;
  const fields = TABLE_FIELDS[table];
  const keys = Object.keys(value);
  if (keys.length !== Object.keys(fields).length || keys.some((key) => !Object.hasOwn(fields, key))) return false;
  return Object.entries(fields).every(([key, rule]) => {
    const field = value[key];
    if (field === null) return !!rule.nullable;
    if (rule.kind === "text") return typeof field === "string" && field.length <= rule.max && (field.length > 0 || key === "description" || key === "notes" || key === "display_name" || key === "value");
    return typeof field === "number" && Number.isSafeInteger(field) && field >= (rule.min ?? -2_147_483_648) && field <= (rule.max ?? 2_147_483_647);
  });
}

function photoBytes(base64: string): number { return Math.floor(base64.length * 3 / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0); }

function validPhotoData(base64: unknown, mimeType: unknown): base64 is string {
  if (typeof base64 !== "string" || typeof mimeType !== "string" || (mimeType !== "image/jpeg" && mimeType !== "image/png")) return false;
  if (base64.length === 0 || base64.length > Math.ceil(MAX_PHOTO_BYTES / 3) * 4 + 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) return false;
  const bytes = photoBytes(base64);
  if (bytes < 8 || bytes > MAX_PHOTO_BYTES) return false;
  return mimeType === "image/png" ? base64.startsWith("iVBORw0KGgo") : base64.startsWith("/9j/");
}

export function validateBackup(raw: unknown, currentSchemaVersion: number): BackupCheck {
  if (!isObject(raw)) return invalid("This file isn't a START backup.");
  const rootKeys = Object.keys(raw);
  if (rootKeys.some((key) => !["format", "formatVersion", "schemaVersion", "exportedAt", "tables", "photos"].includes(key))) return invalid("This backup contains unsupported data.");
  if (raw.format !== BACKUP_FORMAT) return invalid("This file isn't a START backup.");
  if (!Number.isSafeInteger(raw.formatVersion) || Number(raw.formatVersion) < 1 || Number(raw.formatVersion) > BACKUP_FORMAT_VERSION) return invalid("This backup was made by a newer version of START. Update the app, then try again.");
  if (!Number.isSafeInteger(raw.schemaVersion) || Number(raw.schemaVersion) < 1 || Number(raw.schemaVersion) > currentSchemaVersion) return invalid("This backup was made by a newer version of START. Update the app, then try again.");
  if (typeof raw.exportedAt !== "string" || raw.exportedAt.length > 64 || !Number.isFinite(Date.parse(raw.exportedAt))) return invalid("This backup is missing its saved date.");
  if (!isObject(raw.tables) || !isObject(raw.photos ?? {})) return invalid("This backup is incomplete and can't be restored.");
  if (Object.keys(raw.tables).length !== BACKUP_TABLES.length || Object.keys(raw.tables).some((key) => !(BACKUP_TABLES as readonly string[]).includes(key))) return invalid("This backup has an unexpected data table.");

  let totalRows = 0;
  for (const table of BACKUP_TABLES) {
    const rows = raw.tables[table];
    if (!Array.isArray(rows) || rows.length > MAX_ROWS_PER_TABLE || rows.some((row) => !validRow(table, row))) return invalid("This backup contains incomplete or unsupported table data.");
    totalRows += rows.length;
    if (totalRows > MAX_TOTAL_ROWS) return invalid("This backup contains too many records.");
  }

  const attachments = raw.tables.idea_attachments as Record<string, unknown>[];
  const attachmentTypes = new Map(attachments.map((row) => [String(row.id), row.mime_type]));
  const photos = (raw.photos ?? {}) as Record<string, unknown>;
  const profileSetting = (raw.tables.app_settings as Record<string, unknown>[]).find((row) => row.key === "profile_photo_uri");
  if (Object.hasOwn(photos, "profile-photo") && (!profileSetting || !profileSetting.value)) return invalid("This backup's profile photo is missing its profile setting.");
  const photoEntries = Object.entries(photos);
  if (photoEntries.length > MAX_PHOTOS) return invalid("This backup contains too many photos.");
  let totalPhotoBytes = 0;
  for (const [key, value] of photoEntries) {
    if (key !== "profile-photo" && !attachmentTypes.has(key)) return invalid("This backup contains an unrecognized photo.");
    const expectedType = key === "profile-photo" ? undefined : attachmentTypes.get(key);
    const mimeType = key === "profile-photo" ? (String(value).startsWith("iVBORw0KGgo") ? "image/png" : "image/jpeg") : expectedType;
    if (!validPhotoData(value, mimeType)) return invalid("This backup contains an invalid or unsupported photo.");
    totalPhotoBytes += photoBytes(value);
    if (totalPhotoBytes > MAX_TOTAL_PHOTO_BYTES) return invalid("This backup's photos are too large.");
  }

  const tables = raw.tables as Record<BackupTable, Row[]>;
  return {
    ok: true,
    backup: { format: BACKUP_FORMAT, formatVersion: Number(raw.formatVersion), schemaVersion: Number(raw.schemaVersion), exportedAt: raw.exportedAt, tables, photos: photos as Record<string, string> },
    counts: { tasks: tables.tasks.length, expenses: tables.expenses.length, ideas: tables.ideas.length, goals: tables.goals.length },
  };
}

export function serializeBackup(backup: BackupFile, currentSchemaVersion: number): string {
  const validation = validateBackup(backup, currentSchemaVersion);
  if (!validation.ok) throw new Error(validation.reason);
  const text = JSON.stringify(backup);
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error("This backup is larger than START can safely save (50 MB maximum). Remove a few photos and try again.");
  return text;
}
