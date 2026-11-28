# Backup and restore

START uses the portable `start-backup` JSON v1 format on iOS, Android and web. It contains the database schema version, every application table, original row IDs, exported timestamp, and base64 photo contents. Backups can move between native SQLite and browser OPFS without a server.

Web Save backup downloads a dated JSON file. Restore first validates the version and table shapes, then shows record counts and asks before replacing current data. Before the transaction, the web adapter keeps one safety copy in IndexedDB; it can be downloaded from the Backup & restore page. The relational replacement uses the same single SQLite transaction as native. Photo files are written before their restored database references are committed. Interrupted photo import can leave an unreferenced blob, but cannot commit a partial set of relational records.

The browser cannot silently choose a filesystem folder. Its download flow is managed by Safari/browser settings. Keep backups private: files are unencrypted and contain all backed-up personal information and images. Saving a file or browser safety copy does not sync future changes.
