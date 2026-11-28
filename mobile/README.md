# START Mobile

Android-first, offline-first Expo application. The current implemented slice is daily planning and task-earned points; the root-level browser app is an independent legacy version.

## Requirements and setup

- Node.js and npm
- Android Studio with Android SDK/platform tools for Android builds
- JDK compatible with the Expo SDK native toolchain

From this directory, install the declared compatible packages (`npm install`), then run:

```sh
npx expo install --check
npm run typecheck
npm test
npm start
```

Press `a` in Expo CLI to open an attached Android emulator. For a local native build, use `npm run android`. See `docs/BUILD_AND_RELEASE.md` for APK steps and signing notes.

## Current functionality

- **Plan:** daily tasks with priorities, points, quick add, *Up next*, week navigation, and a social media timer.
- **Money:** points (available, free, set aside, all-time), purchases with a per-purchase points switch, monthly and category budgets, a spending calendar, and savings goals.
- **Ask START:** a local, rule-based guide over your own data, with links to the right screen.
- **Ideas:** quick capture, a full editor with photos, search, and daily idea bonuses.
- **You:** journey stats, trophies, preferences, and backup and restore.

Everything is stored in local SQLite. Points are virtual planning values, not money held or paid by START. No network account or external service is required.

## Documentation and limitations

Architecture, data layout, business rules, design system, tests, build guidance, and implementation status are in [`docs/`](docs/). Typecheck, the test suite, and the Android JS bundle pass in this workspace. Native device behaviour has not been verified yet. See [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md).
