# START repository instructions

- The current root-level HTML/CSS/JavaScript app is the preserved legacy web version. Do not remove or overwrite it while developing the mobile app.
- The Android-first Expo application lives in `mobile/`.
- Personal records must remain local-first. SQLite is the source of truth; Zustand may hold transient UI state or a refreshable cache only.
- Keep business rules in `mobile/src/features` and persistence in `mobile/src/database/repositories`. Screens should compose these services rather than implement financial or points rules.
- Store money and points as integer minor units. Use signed, idempotent point ledger entries and database transactions for related writes.
- Preserve data through versioned migrations. Never reset a user's database during startup or development upgrades.
- No required cloud service, remote AI, analytics, paid API, or banking integration.
- After each feature phase, update `mobile/docs/IMPLEMENTATION_STATUS.md`, run the relevant type checks and tests, and report any device/build checks that could not be run.
- Keep docs synchronized with code. Never describe a scaffold or unverified behavior as complete.
