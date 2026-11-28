# START data and storage

## What lives where

| Data | Native app | Web app |
| --- | --- | --- |
| Tasks, completions, budgets, purchases, goals, ideas, settings, points and trophies | Versioned SQLite file via Expo SQLite | Expo SQLite WebAssembly database in browser OPFS |
| Idea and profile image bytes | App private files | `start-media-v1` IndexedDB object store |
| Offline app files | Installed app package | Versioned Cache Storage service worker cache |

Service worker caches contain code and bundled static assets only. They never contain personal records. Storage can be cleared by the user or browser/OS when space is constrained; START provides a portable backup and displays current web storage estimates and persistence status.

## Money and points

The app retains existing integer minor-unit values, signed/idempotent point ledger entries, repository business rules, and database transactions. Web screens call the same services as native screens. Never add money or point arithmetic to a screen component.

## Browser data protection

On You, START shows estimated browser storage usage and whether the browser granted persistent storage. A person can request persistence where supported. These are browser-level protections, not a guarantee against user-initiated site-data clearing, device loss or private browsing behavior. Save backups to a place the person controls. Backup JSON includes personal data and photos and is not encrypted.

## Updates and schema changes

App code caches are versioned and replaced independently from OPFS/IndexedDB. Do not call database deletion, `deleteDatabase`, `caches.delete` on arbitrary caches, or reset a user's store as part of normal startup. Schema changes require a new forward-only migration and tests for preserving existing web and native records. The current database migration stays shared between platforms.
