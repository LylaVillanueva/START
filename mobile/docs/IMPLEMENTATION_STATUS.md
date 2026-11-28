# Implementation status

Updated 2026-11-28 (redesign and feature-completion phase).

## Implemented

- **Navigation:** five tabs (Plan, Money, Ask START, Ideas, You) with a custom pixel tab bar. Stack routes cover task, purchase, goal and idea forms, plus the spending calendar, budget, goals, trophies, points history and backup. Onboarding runs on first launch.
- **Plan:** greeting, week strip, progress ring, *Up next* with direct completion, quick add, priority/to-do/done groups, coming up, and the social media timer. The task form has date chips, an inline calendar and a numeric time entry.
- **Money:** available / free / set-aside / lifetime points, monthly budget, categories that need attention, featured goal and recent purchases. The purchase form has remembered defaults and a points preview. The spending calendar has daily totals. The budget screen has per-category limits and point rules and can copy last month's plan.
- **Goals:** create, edit, feature, set aside, take back, reach ("I got it"), delete, with history and milestones.
- **Ideas:** quick capture, a full editor with camera or library photo, search, history grouped by time, and daily bonuses with reversal on removal.
- **Ask START:** local rule-based answers with facts, action links, adaptive suggestions and add-task support.
- **Trophies and You:** a distinct sprite per rank, locked silhouettes, unlock history, journey stats, preferences (haptics, timer rate and deduction) and data controls.
- **Backup and restore:** JSON export to a folder of your choice (photos included), and validated restore with a safety copy, confirmation and an all-or-nothing transaction.
- **Design system:** tokens, pixel icons, components, motion and accessibility rules (`docs/DESIGN_SYSTEM.md`).
- **Feedback:** toasts, trophy celebration, haptics (can be turned off), and reduced-motion support.

No schema migration was needed; all new features use tables that already existed in migration 001. Seeding was moved to `src/database/seed.ts` and remains `INSERT OR IGNORE`.

## Verified in this workspace

- `npm run typecheck`: passes.
- `npm test`: 31 tests in 4 suites pass. These include integration tests that run the real migration and repositories on an in-memory SQLite database (Node's built-in driver).
- `npx expo install --check`: dependencies match SDK 57.
- `npx expo export --platform android`: the full Android JavaScript bundle builds.
- A temporary web build (packages installed with `--no-save` and removed afterwards) was driven in a headless browser at phone size. Onboarding, adding and completing tasks, logging a purchase, setting a budget, creating a goal, saving an idea, Ask START (including add-task and an unsupported question), You, Trophies, Points history, the spending calendar and Plan all ran with no runtime errors, and screenshots were reviewed. This found and fixed a text-input overflow on the purchase form.

## Not verified

- No Android emulator, device or native build (`expo run:android`) was available. Haptics, camera and photo-library permissions, the folder and file pickers used by backup, keyboard avoidance, TalkBack and Android back-button behaviour are untested on a device.
- The unsaved-changes guard, swipe gestures and Reanimated layout animations were not exercised on native.
- No lint step is configured in this project.

## Not implemented

Notifications (the dependency is installed but unused), dark theme, custom categories and payment methods, recurring tasks, encrypted backups, and APK release validation.
