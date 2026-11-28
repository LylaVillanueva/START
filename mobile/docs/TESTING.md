# Testing

Run from `mobile/`:

```sh
npm run typecheck
npm test
npx expo export --platform android   # optional: proves the JS bundle builds
```

- `tests/points-engine.test.ts`, `tests/task-validation.test.ts`: the original unit tests.
- `tests/engines.test.ts`: pure rules for budget status, purchase validation, goal progress and milestones, idea reward slots, timer charges, point/peso formatting, calendar grids, trophy progress, Ask START replies and suggestions, and backup validation.
- `tests/repositories.test.ts`: integration tests that run migration 001, the seed, and the real repositories on an in-memory SQLite database (`tests/helpers/test-db.ts`, built on Node's `node:sqlite`). They cover task awards and reversals with trophy unlocks, purchase deductions through edit and delete, budget statuses and copying, goal allocation limits and redemption, daily idea bonuses and reversal, timer charges with deduction on and off, and backup round-trip plus all-or-nothing restore.

These tests need Node 22.13+ (the SDK 58 minimum, which also provides `node:sqlite`). Jest 30 with `jest-expo` 58.

For checks on a physical iPhone, follow `docs/IPHONE_TESTING.md`.

Not covered by automated tests: UI rendering on native devices, permissions, file pickers, and haptics. See `IMPLEMENTATION_STATUS.md` for what was manually checked.
