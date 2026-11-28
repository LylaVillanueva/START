/** Minimal structural type shared by Expo SQLite and the test adapter. */
export type SqlDatabase = {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: (string | number | null)[]): Promise<{ changes: number; lastInsertRowId: number }>;
  getAllAsync<T>(source: string, ...params: (string | number | null)[]): Promise<T[]>;
  getFirstAsync<T>(source: string, ...params: (string | number | null)[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export const defaultCategories = [
  ["food", "Food"], ["transportation", "Transportation"], ["education", "Education"],
  ["shopping", "Shopping"], ["entertainment", "Entertainment"], ["health", "Health"],
  ["bills", "Bills"], ["personal", "Personal"], ["other", "Other"],
] as const;
export const defaultPaymentMethods = ["Cash", "GCash", "Maya", "Debit card", "Credit card", "Bank transfer", "Other"] as const;
export const defaultTrophies = [
  ["beginner", "The Beginner", 0], ["starter", "The Starter", 10000], ["builder", "The Builder", 50000],
  ["achiever", "The Achiever", 100000], ["momentum-maker", "The Momentum Maker", 500000], ["unstoppable", "The Unstoppable", 1000000],
] as const;

/** Idempotent: INSERT OR IGNORE never overwrites user edits. */
export async function seedDefaults(db: SqlDatabase): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync("INSERT OR IGNORE INTO user_profile (id, display_name, created_at, updated_at) VALUES (1, '', ?, ?)", now, now);
  for (const [id, name] of defaultCategories) {
    await db.runAsync("INSERT OR IGNORE INTO categories (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)", id, name, now, now);
  }
  for (const name of defaultPaymentMethods) {
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await db.runAsync("INSERT OR IGNORE INTO payment_methods (id, name, created_at) VALUES (?, ?, ?)", id, name, now);
  }
  for (const [id, name, thresholdMinor] of defaultTrophies) {
    await db.runAsync("INSERT OR IGNORE INTO trophy_definitions (id, name, threshold_minor, sort_order) VALUES (?, ?, ?, ?)", id, name, thresholdMinor, defaultTrophies.findIndex((item) => item[0] === id));
  }
}
