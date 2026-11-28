# Architecture

START mobile is a feature-based Expo/React Native application. The root browser app is an earlier, separate version and remains intact.

```text
Expo Router screens (app/) → feature components & forms (src/features/*) → repositories (src/database/repositories) → Expo SQLite
                                     ↘ pure rule engines (src/features/*/*-engine.ts, assistant.ts, backup-format.ts)
```

- `app/`: routes. `(tabs)/` holds Plan, Money, Ask START, Ideas and You. Stack routes hold the forms (`tasks/`, `expenses/`, `goals/`, `ideas/`) and detail screens (`spending`, `budget`, `trophies`, `points`, `backup`, `welcome`).
- `src/features/`: business rules as pure functions (points, budget, goals, ideas, timer, trophies, the assistant, backup format) plus feature UI (task/purchase/goal forms, idea editor, social timer).
- `src/database/`: the schema, migration 001, idempotent seeding (`seed.ts`) and repositories. Repositories own every SQL statement and wrap related writes, such as ledger entries plus records plus trophy unlocks, in one transaction. They use the structural `SqlDatabase` type so they can be integration-tested against Node's SQLite.
- `src/components/`: the design system (see `docs/DESIGN_SYSTEM.md`).
- `src/lib/`: dates, haptics, the toast/celebration store, focus-data and unsaved-change hooks, and transient app flags.
- `src/theme/`: tokens.

State: SQLite is the source of truth. Zustand holds only transient UI state: the current toast, a pending trophy celebration, the haptics preference mirror and the onboarding flag. Screens reload from repositories when they gain focus.

All records are local. There is no account, network API, telemetry, banking integration or paid service. Idea photos and backup safety copies live in the app's private document directory.
