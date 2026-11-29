# START web app architecture

The installable site is the same Expo Router app in `mobile/`, exported as one HTML app shell and local assets. It uses client-side routes because tasks, expenses, goals and ideas receive local IDs after build time. It reuses the screens, repositories, points ledger, budget rules, assistant and backup format. The root level legacy HTML/CSS/JS app is kept intact.

## Browser data

- Relational records use the existing `expo-sqlite` repositories and versioned schema. On web, Expo SQLite stores its database in the browser's origin private file system (OPFS); it is not Dexie/IndexedDB. This keeps the existing transactions, IDs and signed point ledger rules in one place.
- Expo's web SQLite backend needs WebAssembly plus cross-origin isolation (`Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`). Cloudflare Workers Static Assets serves both headers from `public/_headers`; same-origin JavaScript, WASM, fonts, and icons remain permitted by `require-corp`.
- Idea and profile photos use the versioned IndexedDB database `start-media-v1`, separate from relational data. SQLite rows point to stable `start-blob:` keys. The backup adapter resolves those blobs into the existing portable `start-backup` JSON format.
- A restore validates the full file before asking for confirmation, saves a one-deep browser safety snapshot, rewrites photo references, then replaces relational tables in one SQLite transaction. The browser can download that safety file from Backup & restore.
- The Expo SQLite web backend relies on modern WebAssembly, cross-origin isolation and OPFS support. Safari private browsing may not provide durable storage. START reports browser storage status and provides explicit backup/export; it does not claim that browser storage is a substitute for a user-owned backup.

## Offline and updates

`npm run build:web` exports the Expo Router app shell and injects a versioned service worker precache containing local HTML, JavaScript, styles, fonts, icons and WebAssembly. The cache version includes the service worker template and `_headers`, so changing isolation headers replaces only the old static asset cache on activation. Cached HTML retains the response headers it received from the Worker. User data is never put in service-worker caches. Updates wait for a user tap before the waiting worker takes control; a page reload happens only after that tap. The SQLite database and photo IndexedDB are not cleared by app updates.

The service worker needs a first successful online visit before all app files are cached. Online assistant replies are not required: Ask START is a local rules engine. The social timer stores start/end timestamps in SQLite and calculates elapsed time after foregrounding, so it does not depend on a background JavaScript interval.

## Native compatibility

Both platforms write `start-backup` version 1. The web adapter preserves table names, row IDs, schema version, and base64 photo entries, so users can transfer data using the existing backup/restore screens. There is no automatic cloud sync; OPFS browser data and iPhone/Android SQLite files remain separate until a person exports and imports a backup.
