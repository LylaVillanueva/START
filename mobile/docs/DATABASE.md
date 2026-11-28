# Database

SQLite database file: `start-local.sqlite`. Schema version is stored with `PRAGMA user_version`; migration 001 creates the initial normalized schema, enables constraints and indexes, and startup seeds defaults with `INSERT OR IGNORE`. Startup does not drop tables or reset records. Foreign key checks and WAL are enabled on open.

The schema covers profile, tasks and completion cycles, signed point transactions, categories and monthly budgets, spending and payment methods, savings goals and explicit allocations, ideas and local attachment paths, daily reward claims, social sessions, trophy definitions/history, and app settings. All tables are now used by screens. Seeding lives in `src/database/seed.ts`. App preferences are stored in `app_settings` (`onboarding_completed`, `haptics_enabled`, `social_rate_minor`, `social_deduct_points`, `last_category_id`, `last_payment_method_id`). Idea photos are files in the app's `idea-photos` folder; `idea_attachments.local_uri` points to them.

Money and points use signed integer hundredths (`minor`): ₱12.50 is 1,250. Timestamps are ISO UTC strings. Daily plan dates are derived from the device's local calendar. Daily idea reward claims have unique `(local_date, slot)` and unique idea constraints. Point transaction idempotency keys are unique. Task cycle history survives reopen/recomplete; deleting a task cascades completion history while ledger history is retained.

When changing schema, add a new versioned migration and increment `CURRENT_SCHEMA_VERSION`; never rewrite an already shipped migration in a way that drops user data. Test migration against both empty and populated databases before release.
