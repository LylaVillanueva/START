# Development plan

1. **Foundation and planner/points (done):** Expo shell, SQLite v1 schema, task create/edit/delete, date and description fields, priority, completion, progress and point history.
2. **Money and spending:** monthly/category budgets, configurable deduction settings, purchase methods/date/time, edits/reversals and calendar.
3. **Goals and trophies:** explicit allocations, featured goals, rank calculations and history.
4. **Ideas and Ask START:** photo-backed notes, capped daily awards and a read-only local rule assistant.
5. **Timer, privacy and reliability:** manual timer, notifications, backup/restore, error recovery and accessibility.
Phases 2–5 and the design part of phase 6 were delivered together in the redesign phase (see `IMPLEMENTATION_STATUS.md`). Notifications are still open from phase 5.

6. **Refinement and release (next):** design review, dark theme, migration/device testing, Android APK validation and release instructions.

The original static web implementation remains at the repository root as a separate legacy app. Do not delete it or imply data migrates between browser storage and the mobile SQLite database.
