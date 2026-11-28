import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const userProfile = sqliteTable("user_profile", {
  id: integer("id").primaryKey(),
  displayName: text("display_name").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  scheduledDate: text("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time"),
  priority: integer("priority").notNull().default(0),
  rewardMinor: integer("reward_minor").notNull(),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [index("tasks_date_idx").on(table.scheduledDate), index("tasks_date_priority_idx").on(table.scheduledDate, table.priority)]);

export const taskCompletions = sqliteTable("task_completions", {
  id: text("id").primaryKey(),
  taskId: text("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  sequence: integer("sequence").notNull(),
  completedAt: text("completed_at").notNull(),
  active: integer("active").notNull().default(1),
}, (table) => [uniqueIndex("task_completion_sequence_uq").on(table.taskId, table.sequence), index("task_completion_active_idx").on(table.taskId, table.active)]);

export const pointTransactions = sqliteTable("point_transactions", {
  id: text("id").primaryKey(),
  transactionType: text("transaction_type").notNull(),
  signedAmountMinor: integer("signed_amount_minor").notNull(),
  sourceType: text("source_type").notNull(),
  sourceId: text("source_id").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  description: text("description").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("point_transactions_idempotency_uq").on(table.idempotencyKey), index("point_transactions_created_idx").on(table.createdAt), index("point_transactions_source_idx").on(table.sourceType, table.sourceId)]);

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  archivedAt: text("archived_at"),
  deductPointsEnabled: integer("deduct_points_enabled").notNull().default(1),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("categories_name_uq").on(table.name), index("categories_archived_idx").on(table.archivedAt)]);

export const monthlyBudgets = sqliteTable("monthly_budgets", {
  month: text("month").primaryKey(),
  amountMinor: integer("amount_minor").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const categoryLimits = sqliteTable("category_limits", {
  month: text("month").notNull(),
  categoryId: text("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  amountMinor: integer("amount_minor").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [primaryKey({ columns: [table.month, table.categoryId] })]);

export const paymentMethods = sqliteTable("payment_methods", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  archivedAt: text("archived_at"),
  createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("payment_methods_name_uq").on(table.name)]);

export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  amountMinor: integer("amount_minor").notNull(),
  categoryId: text("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  paymentMethodId: text("payment_method_id").notNull().references(() => paymentMethods.id, { onDelete: "restrict" }),
  purchaseDate: text("purchase_date").notNull(),
  purchaseTime: text("purchase_time"),
  description: text("description").notNull().default(""),
  deductPoints: integer("deduct_points").notNull(),
  pointTransactionId: text("point_transaction_id").references(() => pointTransactions.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [index("expenses_date_idx").on(table.purchaseDate), index("expenses_category_date_idx").on(table.categoryId, table.purchaseDate), index("expenses_payment_idx").on(table.paymentMethodId)]);

export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  targetMinor: integer("target_minor").notNull(),
  targetDate: text("target_date"),
  featured: integer("featured").notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [index("goals_featured_idx").on(table.featured), index("goals_status_idx").on(table.status)]);

export const goalAllocations = sqliteTable("goal_allocations", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
  amountMinor: integer("amount_minor").notNull(),
  allocationType: text("allocation_type").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("goal_allocations_goal_idx").on(table.goalId, table.createdAt)]);

export const ideas = sqliteTable("ideas", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  rewardEligible: integer("reward_eligible").notNull(),
  awardedMinor: integer("awarded_minor").notNull().default(0),
}, (table) => [index("ideas_created_idx").on(table.createdAt), index("ideas_title_idx").on(table.title)]);

export const ideaAttachments = sqliteTable("idea_attachments", {
  id: text("id").primaryKey(),
  ideaId: text("idea_id").notNull().references(() => ideas.id, { onDelete: "cascade" }),
  localUri: text("local_uri").notNull(),
  mimeType: text("mime_type").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("idea_attachments_idea_idx").on(table.ideaId)]);

export const dailyRewardClaims = sqliteTable("daily_reward_claims", {
  localDate: text("local_date").notNull(),
  slot: integer("slot").notNull(),
  ideaId: text("idea_id").notNull().references(() => ideas.id, { onDelete: "restrict" }),
  pointTransactionId: text("point_transaction_id").notNull().references(() => pointTransactions.id, { onDelete: "restrict" }),
  claimedAt: text("claimed_at").notNull(),
}, (table) => [primaryKey({ columns: [table.localDate, table.slot] }), uniqueIndex("daily_reward_idea_uq").on(table.ideaId)]);

export const socialSessions = sqliteTable("social_sessions", {
  id: text("id").primaryKey(),
  startedAt: text("started_at").notNull(),
  endedAt: text("ended_at"),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  rateMinorPerMinute: integer("rate_minor_per_minute").notNull(),
  amountMinor: integer("amount_minor").notNull().default(0),
  deductPoints: integer("deduct_points").notNull(),
  pointTransactionId: text("point_transaction_id").references(() => pointTransactions.id, { onDelete: "set null" }),
}, (table) => [index("social_sessions_started_idx").on(table.startedAt), index("social_sessions_ended_idx").on(table.endedAt)]);

export const trophyDefinitions = sqliteTable("trophy_definitions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  thresholdMinor: integer("threshold_minor").notNull(),
  sortOrder: integer("sort_order").notNull(),
  active: integer("active").notNull().default(1),
}, (table) => [uniqueIndex("trophy_threshold_uq").on(table.thresholdMinor), index("trophy_sort_idx").on(table.sortOrder)]);

export const earnedTrophies = sqliteTable("earned_trophies", {
  trophyId: text("trophy_id").notNull().references(() => trophyDefinitions.id, { onDelete: "restrict" }),
  qualifiedAt: text("qualified_at").notNull(),
  qualifiedLifetimeMinor: integer("qualified_lifetime_minor").notNull(),
}, (table) => [primaryKey({ columns: [table.trophyId] })]);

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const schema = { userProfile, tasks, taskCompletions, pointTransactions, categories, monthlyBudgets, categoryLimits, paymentMethods, expenses, goals, goalAllocations, ideas, ideaAttachments, dailyRewardClaims, socialSessions, trophyDefinitions, earnedTrophies, appSettings };
