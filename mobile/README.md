# START

Android-first, local-first Expo application with a statically exported web/PWA build. The root-level HTML/CSS/JavaScript app remains a preserved legacy version.

## Requirements and setup

- Expo SDK 58 (React Native 0.88, React 19.3).
- Node.js 24 for web release builds.
- Node.js 22.13+ (22 line), 24.3+ (24 line), or 26+. Odd-numbered Node versions aren't supported.
- To try START on an iPhone for free: Expo Go for SDK 58. See [`docs/IPHONE_TESTING.md`](docs/IPHONE_TESTING.md).
- For Android native builds: Android Studio and a compatible JDK.

```sh
npm install
npx expo start --go --clear      # scan the QR code with the iPhone camera
npx expo start --go --tunnel     # if the phone is on another network (needs a free `npx expo login`)
npm run typecheck
npm test
npx expo-doctor@latest
```

`npm install` needs no `--force` or `--legacy-peer-deps`. See `docs/BUILD_AND_RELEASE.md` for native builds.

For the web app, run `npm run web` for development or `npm run build:web` for the Cloudflare Pages output. The owner reports that the GitHub repository is already connected to an existing Pages project. Read [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), [`docs/PWA_ARCHITECTURE.md`](docs/PWA_ARCHITECTURE.md), and [`docs/IPHONE_TESTING.md`](docs/IPHONE_TESTING.md) before calling a PWA release production-ready.

## Current functionality

- **Plan:** daily tasks with priorities, points, quick add, *Up next*, week navigation, and Starty's congratulations when a task is done. The social media timer is on Money › Points.
- **Money:** points (available, free, set aside, all-time), purchases with a per-purchase points switch, monthly and category budgets, a spending calendar, and savings goals.
- **Ask START:** a local, rule-based guide over your own data, with links to the right screen.
- **Ideas:** quick capture, a full editor with photos, search, and daily idea bonuses.
- **You:** journey stats, trophies, preferences, and backup and restore.

Everything is stored in local SQLite. Points are virtual planning values, not money held or paid by START. No network account or external service is required.

## Documentation and limitations

Architecture, data layout, business rules, design system, tests, build guidance, and implementation status are in [`docs/`](docs/). Typecheck, the test suite, and the Android JS bundle pass in this workspace. Native device behaviour has not been verified yet. See [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md).
