# START security hardening

**Work branch:** `security/hardening`
**Recovery checkpoint:** `checkpoint/pre-security-hardening` at `bd49f5a` (preserved)
**Release state:** `security/hardening` pushed for review; no merge or production deployment.

## Audit findings and current disposition

| Original finding | Remediation in this work | Verification / remaining limit |
| --- | --- | --- |
| Source and local secret exclusions | Added `.dev.vars*` and `.wrangler/` to the root Git ignore rules. Existing `.env*`, database, backup, and media exclusions remain. | No local `.dev.vars` or Wrangler state was found. Git history review did not identify a credential exposure. |
| Dependency advisories | Updated Zod to the patched 4.x line; locked affected glob/minimatch trees to patched releases; overrode esbuild to patched 0.28.2 for the Drizzle Kit/tsx tool tree. Expo SDK dependencies remain on their SDK 58-compatible versions. | Clean `npm ci` completed. Fresh full `npm audit` and `npm audit --omit=dev` each report 0 vulnerabilities. The override tree is valid (`npm ls esbuild`); the full tests/typecheck/export are the compatibility checks. |
| GitHub release protections | Reviewed the START repository and available rulesets. | No repository rulesets were returned; the integration could not read classic branch protection (GitHub 403). Release protection is unverified and was not changed. |
| Worker deployment, HTTPS, production headers, reviewed source commit | Reviewed the repository source and available GitHub metadata. | No Worker configuration, production URL, or Cloudflare access was available. The live response, HTTPS, headers, and deployed commit remain unverified. No settings were invented. |
| SQLite / browser photos at rest | No data format or database changes made. | Records and photos remain unencrypted at rest. This is intentionally deferred to the separately reviewed encryption design below. |
| Backup validation and restore safety | Added exact version-1 table-column/type checks, bounded text/numbers/rows/photos/files, JPEG/PNG signature checks, rejection of unknown fields and photo references, restore-time revalidation, fresh photo staging, and post-commit cleanup of replaced referenced photos. Existing SQLite all-or-nothing transaction and safety copy remain. | Regression coverage verifies malformed input rejection and failed relational restore preserving existing rows/photos. Native and iPhone file-picker flows still need device testing. |
| Plaintext backup exports | Added version-1 password-protected backup envelope using AES-256-GCM, 16-byte random salt, 12-byte random nonce, PBKDF2-HMAC-SHA-256 at 600,000 iterations, and authenticated header metadata. Passwords are NFC-normalized and never saved. Export asks for confirmation; legacy JSON import remains supported and plaintext export is explicitly labelled and warned. | AES-GCM tamper, wrong-password, unsupported-parameters, and valid round-trip tests use fictional data. Actual native Expo Crypto execution and iPhone performance still require device verification. Forgetting the password makes that encrypted file unrecoverable. |
| App access lock | Added optional 6–12 digit PIN, salted PBKDF2 verifier, one-time 160-bit recovery code, escalating delay after repeated failures, 1/5/15/30/60 minute inactivity settings, and optional lock on foreground return. Native verifier/settings use Expo SecureStore; web uses localStorage. | Lock/recovery/delay tests pass. No records are deleted after failed PINs or recovery. The lock protects START's normal interface only; it is not database/photo encryption. Forgot PIN plus lost recovery code has no in-app reset path. No biometric unlock is enabled because it has not been verified on the target iPhone. |
| PWA cache contents | Service worker now caches only the explicit generated asset list. It fetches navigations normally but never stores navigation URLs, which can contain record identifiers. Cache version changes with the worker template. | Unit tests cover offline shell headers and that private/dynamic paths are not cached. Browser/iPhone offline testing remains outstanding. |
| PWA security policy | Added a `Content-Security-Policy-Report-Only` policy; moved the inline service-worker registration and base styles to local assets. COOP `same-origin` and COEP `require-corp` are preserved. | Production response headers and real CSP violation reports were not available. Policy remains report-only until the actual Worker response is checked in browsers. |
| Record identifiers in network requests | Dynamic navigation requests are no longer cached. | An online route can still send its path to the hosting Worker; record titles, descriptions, photos, and amounts are not in those paths. Route design changes were deferred to avoid unrelated navigation changes. |
| Legacy external fonts | No font asset was available locally for the legacy design. | Google Fonts requests remain in the preserved root legacy app so its approved typography is not silently changed. This low-severity item remains open until the exact licensed font files can be vendored and visually checked. |
| Automatic pre-restore safety copy | Existing automatic recovery copies remain plaintext so prior restore compatibility and recovery remain intact. | This is a separate exposure from exported encrypted backups. A future change should add opt-in encryption or a clear retention/export control only after a safe migration path is specified. |

## Backup restore protections implemented

- Version-1 table rows must contain the exact expected columns. Unknown root keys, tables, columns, records, non-integer numeric values, out-of-range integers, oversized strings, invalid photo signatures, unsupported image types, and photo IDs that do not match an attachment are rejected before database changes.
- Restore checks the supplied object again even if it came from the file picker.
- Incoming idea and profile photos are written to new randomized paths. The database transaction is then committed. Only after success are old photo paths that were referenced by the previous database and are no longer referenced by the restored database removed. A failed write/transaction cleans up only the newly staged files.
- A recovery copy is written before restore. A failed database transaction leaves the existing rows and current referenced photos intact.
- Plain JSON backup compatibility is retained. These exports remain readable by anyone with the file; password-protected export is not implemented in this phase.

## Dependency scan results

The previous lockfile scan counted 27 affected package instances: direct Zod (`GHSA-mrhx-c7xc-m3w5`), development-only esbuild under Drizzle Kit (`GHSA-67mh-4wv8-2f99`), and transitive glob (`GHSA-3g3m-2fjr-6pw4`) / minimatch (`GHSA-g3hv-75wg-m249`). Zod moved to the compatible 4.x line (the existing resolver supports Zod 4); glob and minimatch use patched releases; the Drizzle Kit/tsx esbuild tree is pinned to patched 0.28.2. Fresh npm audits report zero findings for both all dependencies and production-only dependencies. Drizzle Kit and esbuild are development tooling and are not shipped to START users; the esbuild advisory concerns the development server. No force upgrade of Expo or unrelated production packages was used.

## Encryption architecture proposal — no migration implemented

### Encrypted backup format

Implemented version-1 encrypted backups use Expo Crypto's cross-platform AES-GCM API and maintained `@noble/hashes` PBKDF2-HMAC-SHA-256. The KDF iteration count is fixed at 600,000; each export uses a new 16-byte secure random salt and 12-byte nonce. Canonical format/version/algorithm/KDF/salt/nonce fields are authenticated as additional data. The accepted format is bounded before expensive KDF work; plaintext and ciphertext size are capped; wrong password and authentication failures do not reach restore. Password confirmation is in the export UI, password fields clear after use, passwords/derived key bytes are not persisted, and existing validated plaintext JSON remains importable. Encrypted export is primary; plaintext export is explicitly named and warned. Forgotten backup passwords cannot be recovered.

Automatic pre-restore safety copies remain unencrypted, stored locally. This implementation documents that limit in the restore confirmation and recovery screen. Do not treat password-protected export as protection for those internal copies.

### Application data at rest

Keep all data local. Use a versioned key hierarchy with a random data-encryption key (DEK), a platform encryption provider, and an explicit recovery path. Native Expo SQLite supports SQLCipher behind a build-time config plugin; it requires a rebuilt binary, checking `PRAGMA cipher_version`, and a deliberate migration of the existing plaintext database. The current Expo SQLite WebAssembly build does not expose the same SQLCipher option, so the PWA needs a separately selected and tested encrypted SQLite VFS or an application-layer record/photo encryption design. Do not ship the two platforms as if they provide equivalent protection until both paths are proven.

For native devices, store only a wrapped DEK in iOS Keychain / Android Keystore using supported hardware-backed/device-auth controls where available. For the PWA, evaluate a passphrase-wrapped DEK and feature-detected WebAuthn PRF unlock; never rely on browser biometrics as a universal capability. Password changes should re-wrap the DEK instead of re-encrypting every record. Lost password/recovery material must be described as unrecoverable because START has no server-held key.

Before migration: create and verify an external backup; preserve the old database until an encrypted copy passes integrity checks, record-count checks, and photo decryption checks; use an atomic swap with a rollback copy; test power loss, low storage, interrupted upgrades, wrong keys, and rollback on native and iPhone PWA. Never clear or overwrite the existing database at startup.

References: [Expo SQLite / SQLCipher](https://docs.expo.dev/versions/latest/sdk/sqlite/), [Expo Crypto AES-GCM](https://docs.expo.dev/versions/latest/sdk/crypto/), [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), and [WebKit Safari 18 WebAuthn PRF announcement](https://webkit.org/blog/15865/webkit-features-in-safari-18-0/).

## Application access lock

The optional PIN lock is implemented as an interface gate only. PIN and recovery code verifiers use per-secret random salts and 600,000 PBKDF2-HMAC-SHA-256 iterations. Native settings/verifiers use Expo SecureStore; web settings/verifiers use localStorage. Five failures trigger a 30-second delay which grows to a 15-minute cap. Recovery rotates the one-time code. Inactivity and foreground-return behavior are configurable. The lock does not encrypt SQLite, OPFS, IndexedDB photos, or browser localStorage. Biometric unlock is not enabled because a target-device capability check has not been performed. No biometric or PIN result should be presented as data-at-rest encryption.

## Verification run

- `npm ci --ignore-scripts --no-audit --no-fund`: completed from the registry.
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities after compatible dependency updates.
- `npm run typecheck`: passed.
- `npm test -- --runInBand`: 13 suites, 139 tests passed (the prior 133 plus six security-specific tests; fictional fixtures only).
- `npm run build:web`: passed. The PWA export includes the SQLite WASM bundle, service worker, manifest, icons, local stylesheet/registration file, and 61 approved precached local assets. Metro emitted a non-fatal package-exports resolution warning from `@noble/hashes/crypto.js`; the output completed. It should be rechecked against production Safari bundling/device behavior.
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities each after a clean install.
- Actual Worker headers, CSP enforcement/violations, Chromium/WebKit, iPhone Safari/PWA, and physical-device storage checks: not run.
- No records, IndexedDB, OPFS, or local storage were deleted, migrated, or reset. No database encryption migration was made. The review branch was pushed; no merge or production deployment occurred.
