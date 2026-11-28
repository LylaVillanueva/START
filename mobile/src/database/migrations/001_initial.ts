import type { SQLiteDatabase } from "expo-sqlite";

export const CURRENT_SCHEMA_VERSION = 1;

export async function migrateToInitialSchema(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1), display_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      description TEXT NOT NULL DEFAULT '', scheduled_date TEXT NOT NULL, scheduled_time TEXT,
      priority INTEGER NOT NULL DEFAULT 0 CHECK (priority IN (0, 1)),
      reward_minor INTEGER NOT NULL CHECK (reward_minor > 0), completed_at TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tasks_date_idx ON tasks(scheduled_date);
    CREATE INDEX IF NOT EXISTS tasks_date_priority_idx ON tasks(scheduled_date, priority);
    CREATE TABLE IF NOT EXISTS task_completions (
      id TEXT PRIMARY KEY NOT NULL, task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      sequence INTEGER NOT NULL CHECK (sequence > 0), completed_at TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)), UNIQUE(task_id, sequence)
    );
    CREATE INDEX IF NOT EXISTS task_completion_active_idx ON task_completions(task_id, active);
    CREATE TABLE IF NOT EXISTS point_transactions (
      id TEXT PRIMARY KEY NOT NULL, transaction_type TEXT NOT NULL,
      signed_amount_minor INTEGER NOT NULL CHECK (signed_amount_minor <> 0),
      source_type TEXT NOT NULL, source_id TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS point_transactions_created_idx ON point_transactions(created_at);
    CREATE INDEX IF NOT EXISTS point_transactions_source_idx ON point_transactions(source_type, source_id);
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL UNIQUE, archived_at TEXT,
      deduct_points_enabled INTEGER NOT NULL DEFAULT 1 CHECK (deduct_points_enabled IN (0, 1)),
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS categories_archived_idx ON categories(archived_at);
    CREATE TABLE IF NOT EXISTS monthly_budgets (
      month TEXT PRIMARY KEY NOT NULL, amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS category_limits (
      month TEXT NOT NULL, category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0), updated_at TEXT NOT NULL,
      PRIMARY KEY(month, category_id)
    );
    CREATE TABLE IF NOT EXISTS payment_methods (
      id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL UNIQUE, archived_at TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL, amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      payment_method_id TEXT NOT NULL REFERENCES payment_methods(id) ON DELETE RESTRICT,
      purchase_date TEXT NOT NULL, purchase_time TEXT, description TEXT NOT NULL DEFAULT '',
      deduct_points INTEGER NOT NULL CHECK (deduct_points IN (0, 1)),
      point_transaction_id TEXT REFERENCES point_transactions(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS expenses_date_idx ON expenses(purchase_date);
    CREATE INDEX IF NOT EXISTS expenses_category_date_idx ON expenses(category_id, purchase_date);
    CREATE INDEX IF NOT EXISTS expenses_payment_idx ON expenses(payment_method_id);
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      description TEXT NOT NULL DEFAULT '', target_minor INTEGER NOT NULL CHECK (target_minor > 0),
      target_date TEXT, featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS goals_featured_idx ON goals(featured);
    CREATE INDEX IF NOT EXISTS goals_status_idx ON goals(status);
    CREATE TABLE IF NOT EXISTS goal_allocations (
      id TEXT PRIMARY KEY NOT NULL, goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
      allocation_type TEXT NOT NULL CHECK (allocation_type IN ('allocate', 'withdraw')),
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS goal_allocations_goal_idx ON goal_allocations(goal_id, created_at);
    CREATE TABLE IF NOT EXISTS ideas (
      id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      reward_eligible INTEGER NOT NULL CHECK (reward_eligible IN (0, 1)),
      awarded_minor INTEGER NOT NULL DEFAULT 0 CHECK (awarded_minor >= 0)
    );
    CREATE INDEX IF NOT EXISTS ideas_created_idx ON ideas(created_at);
    CREATE INDEX IF NOT EXISTS ideas_title_idx ON ideas(title);
    CREATE TABLE IF NOT EXISTS idea_attachments (
      id TEXT PRIMARY KEY NOT NULL, idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
      local_uri TEXT NOT NULL, mime_type TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idea_attachments_idea_idx ON idea_attachments(idea_id);
    CREATE TABLE IF NOT EXISTS daily_reward_claims (
      local_date TEXT NOT NULL, slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 3),
      idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE RESTRICT,
      point_transaction_id TEXT NOT NULL REFERENCES point_transactions(id) ON DELETE RESTRICT,
      claimed_at TEXT NOT NULL, PRIMARY KEY(local_date, slot), UNIQUE(idea_id)
    );
    CREATE TABLE IF NOT EXISTS social_sessions (
      id TEXT PRIMARY KEY NOT NULL, started_at TEXT NOT NULL, ended_at TEXT,
      elapsed_seconds INTEGER NOT NULL DEFAULT 0 CHECK (elapsed_seconds >= 0),
      rate_minor_per_minute INTEGER NOT NULL CHECK (rate_minor_per_minute >= 0),
      amount_minor INTEGER NOT NULL DEFAULT 0 CHECK (amount_minor >= 0),
      deduct_points INTEGER NOT NULL CHECK (deduct_points IN (0, 1)),
      point_transaction_id TEXT REFERENCES point_transactions(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS social_sessions_started_idx ON social_sessions(started_at);
    CREATE INDEX IF NOT EXISTS social_sessions_ended_idx ON social_sessions(ended_at);
    CREATE UNIQUE INDEX IF NOT EXISTS social_one_active_session_uq ON social_sessions((ended_at IS NULL)) WHERE ended_at IS NULL;
    CREATE TABLE IF NOT EXISTS trophy_definitions (
      id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL,
      threshold_minor INTEGER NOT NULL UNIQUE CHECK (threshold_minor >= 0),
      sort_order INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
    );
    CREATE INDEX IF NOT EXISTS trophy_sort_idx ON trophy_definitions(sort_order);
    CREATE TABLE IF NOT EXISTS earned_trophies (
      trophy_id TEXT PRIMARY KEY NOT NULL REFERENCES trophy_definitions(id) ON DELETE RESTRICT,
      qualified_at TEXT NOT NULL, qualified_lifetime_minor INTEGER NOT NULL CHECK (qualified_lifetime_minor >= 0)
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    PRAGMA user_version = 1;
  `);
}
