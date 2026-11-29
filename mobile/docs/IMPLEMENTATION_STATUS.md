# Implementation status

## Security hardening continuation (2026-11-29)

- Preserved recovery checkpoint `bd49f5a` and continued on `security/hardening`; no production deployment or merge.
- Replaced the previously vulnerable dependency versions/trees with compatible patched releases. A clean registry install succeeded; full and production-only npm audits report zero vulnerabilities.
- Added password-protected version-1 backup export/import (AES-256-GCM, PBKDF2-HMAC-SHA-256, 600,000 iterations, per-export secure random salt/nonce, authenticated format metadata). Export confirms passwords and warns that a forgotten password cannot be recovered. Existing validated plaintext JSON import remains supported; plaintext export is clearly labelled. Automatic pre-restore safety copies remain plaintext and local.
- Added optional app access PIN with SecureStore on native and localStorage on web, a one-time recovery code, escalating failed-attempt delays, inactivity choices, and optional lock on foreground return. This is an interface lock only; SQLite, OPFS and photos are not encrypted at rest. Biometrics remain disabled pending target-device verification.
- No personal data was reset, migrated, or uploaded. CSP remains report-only. Production Cloudflare Worker, actual production headers/commit, and physical iPhone Safari/PWA behavior have not been verified from this workspace.

**Verification for this phase:** see “Final security review and release preparation” below for the current results; the earlier 139-test and bundler-warning snapshot is historical. Cloudflare production response and physical iPhone behavior remain unverified. The review branch has not been merged or deployed.

## Final security review and release preparation (2026-11-29)

- App lock feedback remains visible while locked. Setup is activated only after recovery-code acknowledgement; competing auth operations serialize; stale authentication completions cannot unlock a later-locked session; lock notifications are shared across tabs using browser messaging/storage events. The current recovery code stays valid through credential recovery and PIN changes. Failed attempts preserve user records.
- Added unit coverage for lock timing/visibility policy, auth epochs, interruption-safe activation and competing attempts. Added Playwright coverage in Chromium, desktop WebKit and iPhone-sized WebKit for fictional large encrypted backups, response headers, SQLite startup, OPFS/IndexedDB smoke writes, offline relaunch, visible PIN-delay/recovery feedback, and tab handoff.
- Web SQLite holds a Web Lock while its OPFS connection is open. A second tab gets a recoverable close-and-reload message instead of racing the database; after the active tab closes, reload opens existing data. This is single-active-tab behavior, not simultaneous multi-tab database support.
- Updated `@noble/hashes` ESM imports to remove the old Metro warning. Added a browser runner that owns local preview startup and cleanup.
- Added `.github/workflows/start-security-checks.yml` with least-privilege `contents: read`, full-SHA-pinned actions, clean lockfile install, TypeScript, complete regression suite, production-only/full npm audits, web export, PWA validation and Chromium/WebKit checks. No secrets or user data are used.
- Cloudflare Worker configuration/production URL are not present or available in this workspace. Production deployment, live headers, and deployed-source commit remain unverified. CSP remains report-only. Browser WebKit emulation is not a physical iPhone test.
- Reviewed the branch-vs-main diff: it includes earlier approved UX/product changes to task creation/detail, navigation, forms, typography/theme, companion scenes and responsive design. These were preserved and will be called out separately in the PR for review.
- **Final checks:** clean `npm ci` completed (1,218 packages, zero audit findings); fresh production-only/full `npm audit` each reported zero vulnerabilities; TypeScript passed; 146 Jest tests in 16 suites passed; export completed without the Noble warning; PWA validation passed for 61 assets; all six browser checks passed. A 2.18 MB fictional backup took 1.9–2.6 seconds to encrypt and 2.2–3.2 seconds to decrypt in browser emulation, not physical-device benchmarks.
- Release blockers: verify the actual Cloudflare Worker/production URL and perform physical iPhone Safari/installed-PWA checks. Database/photos and automatic local safety copies remain unencrypted at rest; no irreversible encryption migration was made. Do not merge or deploy without owner approval.

Updated 2026-11-29 (Safari PWA cross-origin isolation compatibility fix).

## Web app / PWA foundation (implemented; deployment/device verification pending)

- Configured the Expo Router app for a single-page web export and added the PWA manifest, stable `/` ID/scope, install icons, Apple touch icon, safe-area viewport, readable mobile inputs, and reduced-motion web handling.
- Added a build step that fingerprints and precaches JavaScript, styles, fonts, icons, and SQLite WebAssembly. The service worker never caches user records. New versions wait for a user action before switching/reloading.
- Configured Cloudflare Workers static asset headers and Metro development responses for `Cross-Origin-Opener-Policy: same-origin` and Safari-compatible `Cross-Origin-Embedder-Policy: require-corp`.
- Updated the service worker's build fingerprint to include the worker template and `_headers`; a policy change replaces only the static asset cache, not OPFS, IndexedDB or user records.
- Web data reuses the existing Expo SQLite repositories and migrations through the OPFS-backed Expo SQLite web driver. Photos use a small versioned IndexedDB store. The existing portable backup format is supported in browser downloads/file selection, with pre-restore safety copy and transaction-backed record replacement.
- Added browser storage usage/persistence and offline preparation status to You. Added explicit guidance for Safari Add to Home Screen and native/browser backup transfer.
- Preserved the root legacy HTML app; no native schema or business rules were replaced.

**Verified in this workspace:** `npm run typecheck` passes; Jest passes (125 tests across 9 suites, including regression coverage for the Worker and Metro headers, offline cached document headers, and service-worker cache version changes); `npm run build:web` succeeds and generates the PWA shell plus 58 precached local assets, including SQLite WASM, manifest, icons and corrected `_headers`. The built headers contain `COOP: same-origin` and `COEP: require-corp`.

**Not verified:** The existing Cloudflare Workers project is owner-reported. This repository has no Wrangler config or Worker source entrypoint, and its production URL is not stored in the repo. No post-push Worker response or browser engine run was available in this workspace (no installed Safari/Chromium app or simulator); iPhone/Safari install, OPFS initialization, browser persistence grant, offline relaunch, direct dynamic-route offline navigation, and native↔web restore still require device testing. See `DEPLOYMENT.md`, `DATA_STORAGE.md`, `BACKUP_AND_RESTORE.md`, and `IPHONE_TESTING.md`.

Updated 2026-11-28 (human-centred UX round, after the SDK 58 upgrade).

## Repository cleanup (2026-11-29)

Removed stale duplicate files suffixed ` 2` (including duplicate Expo routes, docs, tests, layout and lockfile), the root `.DS_Store`, generated Expo cache, and 375 empty duplicate-named folders under `node_modules`. The duplicate Expo routes were being discovered as app routes. Confirmed `npm ls --depth=0` has no extraneous packages. Kept `node_modules` because it is the installed app toolchain, and retained source/docs/tests that are referenced or serve as project records. Removed the generated iOS export and Expo cache after validation.

**Verification:** `npm run typecheck`, all 106 Jest tests, `npm ls --depth=0`, and `npx expo export --platform ios` pass. Android export was not rerun for this cleanup.

## Contrast, spending calendar, copy and companion refinement (2026-11-28)

Primary and selected controls use dark wine when their labels/icons are white; pink controls use dark text. The spending calendar columns now have equal shrinkable widths and day circles scale to fit, keeping Saturday visible on compact screens. Removed the extra calendar instruction line, repeated month wording, and most tab header taglines; shortened the empty-day explanation. Redrew the SVG companion with visible cat eyes, triangular muzzle, whiskers, curled tail, pointed ears and paws, with the pilot goggles moved above the eyes.

**Verification:** `npm run typecheck` passes; Jest passes (60 tests across 5 suites), including the Saturday-cell calendar regression; iOS and Android Expo exports both bundle successfully. Device screenshot comparison has not been run.

## Loading screen and contrast fix (2026-11-28)

Replaced white labels on pink filled controls with high-contrast dark wine controls, keeping pink surfaces paired with dark text. The startup wait now introduces START with the companion's illustrated world, wordmark, a short loading message, and an accessible activity indicator. It shows no made-up percentage or progress estimate.

**Verification:** `npm run typecheck` passes; Jest passes (60 tests across 5 suites); iOS and Android Expo exports both bundle successfully. Device rendering has not been checked.

## Pocket-companion visual pass (2026-11-28)

Implemented the visual direction in the supplied design proposal across onboarding and the five primary tabs. Added an original, responsive SVG pocket world with the START companion (goggles, scarf, star backpack), cottage, flag, blossoms, sky and hills. Reused the shared `PocketHero` for Plan, Money, Ideas, You and Ask so the app has a consistent illustrated identity while keeping each feature's real data and controls. Updated the first-launch wordmark/tagline composition. No dependency, database schema, or business-rule changes.

**Checks:** `npm run typecheck` passes. Jest passes: 60 tests in 5 suites. `npx expo export --platform ios` and `--platform android` both bundle successfully. No simulator or physical-device rendering check was available.

## Pocket Companion × Pocket Life round (2026-11-28, evening)

**Source note.** The attached visual proposal wasn't received, so the design follows the brief's text (`CHARACTER_GUIDELINES.md`). An earlier uncommitted vector version of the scenes was found in the working tree. It was replaced with pixel art and archived in `docs/archive/PocketHero-vector.tsx.txt`.

**Implemented:**
- **Starty:**
  - 14-pose pixel expression library built from one 24×24 base (`src/components/starty/art.ts`)
  - a head portrait
  - `Starty`, `StartyAvatar` and `StartySays` components.
- **Pocket Life:** seven pixel scenes (plan, money, ideas, ask, you, goals, trophies) in `starty/world.ts`. `PocketHero` places the scene above the title and never behind it. `PocketBand` is used on the title and boot screens. The same palette is used for character and world.
- **Plan:**
  - Starty's line in the subtitle: the next step, "One step closer. N to go.", "Welcome back…" after 3+ days away, or "That's everything for today."
  - Segmented `PixelProgress` with the counts written beside it, replacing the ring.
  - "Your next move".
  - Empty state: "Every journey begins somewhere."
  - The profile-initial button was removed; You is one tab away.
- **Money:**
  - Starty's line gives the remaining budget, or the category closest to its limit, from saved data.
  - "By category" lists up to 5 categories with a limit or spending, most urgent first.
  - A treasure chest beside the featured goal.
  - A "More" list: Spending calendar, Savings goals, Points history, Budget & point rules.
  - Empty states for goals and purchases.
- **Ask START:** a welcome scene before the first question, then a compact portrait header. A portrait beside each reply. The limits note was restored; the earlier vector header had dropped it.
- **Ideas, You, Goals, Trophies, Spending, Points:** scenes or Starty empty states. Starty is the portrait on the You identity card and appears in the trophy celebration.
- **Tab icons:** wallet (Money), star (Ask START), explorer head (You).
- **Errors:** a failed purchase now says "Your purchase wasn't saved. Your records haven't changed…". This is true because the save is one transaction. Saving the last category and payment method can no longer turn a successful save into an error.
- **Docs:**
  - new: `CHARACTER_GUIDELINES.md`
  - updated: `VISUAL_IDENTITY.md`, `DESIGN_SYSTEM.md`, `UI_COMPONENTS.md`, `ACCESSIBILITY.md`, `RESPONSIVE_DESIGN.md`, `DESIGN_REFERENCES.md`, `DEVICE_TESTING.md` and `UX_AUDIT.md`.

**Not changed:** points, budget, deduction, goal, idea-reward, timer and trophy rules; the schema and migrations; dependencies. One UI-only setting key was added, `companion_last_seen_date`, read and written through the existing settings repository.

**Automatically tested:**
- Typecheck passes.
- 90/90 Jest tests pass, including 30 new ones covering:
  - every pose is 24×24 with palette colours only
  - the body is shared across poses and every pose is distinct
  - scene sizes
  - Starty's lines: exact peso formatting; no scolding, missed-day or pressure phrases.
- Expo Doctor 20/20; dependencies up to date.
- iOS bundle (1900 modules) and Android bundle (1895 modules).
- No diff in the database, engines, rules or the assistant since `2d752c3`.

**Browser tested:**
- Widths 320, 360, 375, 390, 414, 430 and 768: 0 horizontal overflow, 0 console errors.
- Screenshots reviewed for Plan, Money, Ask (welcome and conversation), Ideas, You, Trophies and the title screen. They led to three fixes: a continuous path, a smaller Ask header on compact phones, and a closer welcome layout.
- The last spacing tweak on the welcome screen was made after the final screenshots; it is typechecked only.

**Not tested:** simulator, physical iPhone, large text, VoiceOver, keyboard, users.

## Responsive and visual round (2026-11-28, later)

Applied the responsive, visual-identity and seven-principle brief, using the Saasfactor, DesignRush and Figma references, which were all read. The audit added 24 entries, RD-01 to RD-24:
- 19 fixed
- 2 open: RD-20 (large-text rules need a device) and RD-21 (spare space on Plan at 1024)
- 3 decisions: RD-22, RD-23 and RD-24 (portrait only, left to the product owner).

UX-20, UX-21 and UX-22 from the previous round are now fixed in code; UX-22 still needs a device check. **No business rules, schema, migrations or dependencies changed.**

**Implemented:**
- **Layout system:**
  - layout categories in `src/theme/breakpoints.ts`, read through `useResponsiveLayout()`
  - `semantic` colour roles
  - new type roles: `metric`, `amount`, `points` and `button`.
- **Shared containers:** `StackScreen` and `Columns`. `FormScreen` now measures its keyboard offset, which removed four hard-coded 90 pt offsets. `FigureGroup` shows numbers as columns or a list. `Row` reflows.
- **Components that reflow:**
  - task rows
  - purchase rows
  - budget meters
  - segmented labels
  - trophy grid (1–5 columns, even rows)
  - calendar (dots on narrow cells, fuller spoken labels).
- **Screens:**
  - two columns at ≥ 840 pt on Plan, Money, Spending and You
  - Ask START in a 680-pt reading column
  - the toast capped and raised clear of the Ask input
  - "Ask" tab label on compact widths
  - the points balance never truncated or shrunk.
- **Purchase form:** reordered to amount → category → paid with → when → optional note (behind "Add a note") → points preview → Save.
- **Ideas:** `IdeaPhoto` keeps a 4:3 frame and handles a missing photo file. The idea editor moved onto `FormScreen`.
- **New docs:** `RESPONSIVE_DESIGN.md`, `VISUAL_IDENTITY.md` and `UI_COMPONENTS.md`. Updated: `UX_AUDIT.md`, `DESIGN_SYSTEM.md`, `DESIGN_REFERENCES.md`, `ACCESSIBILITY.md`, `DEVICE_TESTING.md`, `USABILITY_EVALUATION.md` and `HUMAN_CENTRED_DESIGN.md`.

**Automatically tested:**
- Typecheck passes.
- 60/60 Jest tests pass, including 28 new ones for the layout rules and for these formats: ₱0.00, ₱25.50, ₱1,250.00, ₱99,999.99, 125 pts, 12.50 pts and negative balances.
- Expo Doctor 20/20.
- `expo install --check` reports dependencies up to date.
- iOS bundle (1895 modules) and Android bundle (1890 modules) export.
- `git diff 2d752c3` shows no change to the database, engines, rules, validation or the assistant.

**Browser tested** (a temporary web export in headless Edge, removed afterwards; the lockfile is byte-identical):
- "Before" at 320, 390, 768 and 1024.
- "After" at 320, 360, 375, 390, 414, 430, 600, 768 and 1024, with a long task title, a ₱99,999.99 purchase, an overspent budget and a −100,015.49 pts balance.
- Results: 126 screenshots, 0 horizontal overflow, 0 console errors.
- Screenshots are in the session scratchpad, not the repo.

**Not tested:** simulator, physical device, large text (the browser can't simulate it), keyboard behaviour, VoiceOver, and users.

## Human-centred UX round (2026-11-28)

An expert audit against the HCD brief (`UX_AUDIT.md`) found 29 issues: 22 fixed (one of them documentation only), 6 open, 1 decision. **No business rules, schema, migrations or dependencies changed.** The four "(changed)" money rules still await a decision.

**Implemented** (changed in code):
- **Duplicate actions blocked.** Task completion and Ask START now ignore repeat taps while a save is running. This prevents duplicate reward toasts, double back-navigation and duplicate tasks.
- **Purchase and task forms.** An invalid Save scrolls to the top, buzzes, and lists each problem in a toast.
- **Toasts.** With a screen reader on, they stay longer. Toasts with an action stay until dismissed.
- **Money layout.** Remaining budget comes first. Point figures are relabelled "Free to use" and "Set aside", with the line "Available = free to use + set aside".
- **Spending.** New "List by day" view, the default at large text sizes. The total no longer wraps at 320 px.
- **Timer.** States the cost before starting, and that it only times sessions started in START.
- **You.** Settings are grouped by purpose. It explains which accessibility settings come from the phone.
- **Ask START.** States its limits (no bank data, not advice). Replies are announced to screen readers.
- **Accessibility fixes:**
  - contrast: darker `muted`, plus the new `outline` token for control edges
  - stronger focus border
  - 44 pt touch targets
  - minimum 11 to 12 pt text
  - "New idea" and "Idea" screen titles
  - decorative sprites hidden from TalkBack.
- **Plan ring.** Shows "–" rather than "0%" when nothing is planned.
- **Errors reported.** Goal delete and feature, and preference changes, now report failures instead of failing silently.
- **New documents:**
  - `UX_AUDIT.md`
  - `HUMAN_CENTRED_DESIGN.md`
  - `USABILITY_REQUIREMENTS.md`
  - `USABILITY_EVALUATION.md`
  - `ACCESSIBILITY.md`
  - `DEVICE_TESTING.md`
  - `DESIGN_REFERENCES.md`.

  `DESIGN_SYSTEM.md` was revised.

**Automatically tested:** typecheck, 32/32 Jest tests, Expo Doctor 20/20, `expo install --check`, and iOS and Android bundle exports.

**Browser tested** (temporary web export in headless Edge; removed afterwards, lockfile unchanged):
- Widths: 320, 360, 390 and 430 px.
- Flows: onboarding, adding tasks, Plan, Money, an invalid then a valid purchase, the Spending calendar and list, Ask START, Ideas and You.
- Results: 0 horizontal overflow, 0 console errors.

**Simulator tested:** no. **Physically tested:** no. **User-evaluated:** no. All usability targets are pending (`USABILITY_REQUIREMENTS.md`). The device checklist and session protocol are in `DEVICE_TESTING.md`.

## SDK 58 upgrade (compatibility only — no UI or business-rule changes)

- Expo 57.0.34 → 58.1.0. React Native 0.86.3 → 0.88.1, React 19.2.3 → 19.3.0, with all Expo modules aligned by `npx expo install --fix`. The dependency tree installs cleanly without `--legacy-peer-deps`; `react-dom` is pinned to the React version.
- Code changes required by SDK 58:
  - The unsaved-changes guard moved from the removed `beforeRemove` event to `usePreventRemove`.
  - The custom tab bar uses the new `emitter` / `navigateToTab` props.
  - Refs use `TextInputInstance` / `ScrollViewInstance` (strict React Native types).
  - `File.write()` is now awaited in backup, restore and photo restore.
  - Removed app.json keys that SDK 58 no longer allows (`newArchEnabled`, `android.edgeToEdgeEnabled`); both are always on now.
  - Expo types are loaded via `tsconfig.json` because SDK 58 no longer generates `expo-env.d.ts`.
- iPhone fix: iOS document pickers reject on cancel. Backup and restore now treat that as a quiet cancel and surface any other error (with a regression test).
- Checks: Expo Doctor 20/20, typecheck passes, 32 tests pass, iOS and Android bundles build, and the dev server serves an SDK 58 iOS manifest and bundle. **Not yet run on a physical iPhone or a simulator.** Use `docs/IPHONE_TESTING.md`.


## Implemented

- **Navigation:** five tabs (Plan, Money, Ask START, Ideas, You) with a custom pixel tab bar. Stack routes cover task, purchase, goal and idea forms, plus the spending calendar, budget, goals, trophies, points history and backup. Onboarding runs on first launch.
- **Plan:** greeting, week strip, progress ring, *Up next* with direct completion, quick add, priority/to-do/done groups, coming up, and Starty's "Congratulations!" pop when a task is checked. (The social media timer moved to Money › Points; it only takes points.) The task form has a Today / Tomorrow / Pick a date control (with a bottom-sheet calendar) and a numeric time entry.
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
- `npm test`: 32 tests in 4 suites pass. These include integration tests that run the real migration and repositories on an in-memory SQLite database (Node's built-in driver).
- `npx expo install --check`: dependencies match SDK 58. `npx expo-doctor@latest`: 20/20 checks pass.
- `npx expo export --platform ios` and `--platform android`: both JavaScript bundles build.
- Before the SDK 58 upgrade, a temporary web build (packages installed with `--no-save` and removed afterwards) was driven in a headless browser at phone size. Onboarding, adding and completing tasks, logging a purchase, setting a budget, creating a goal, saving an idea, Ask START (including add-task and an unsupported question), You, Trophies, Points history, the spending calendar and Plan all ran with no runtime errors, and screenshots were reviewed. This found and fixed a text-input overflow on the purchase form.

## Not verified

- No Android emulator, device or native build (`expo run:android`) was available. Haptics, camera and photo-library permissions, the folder and file pickers used by backup, keyboard avoidance, TalkBack and Android back-button behaviour are untested on a device.
- The unsaved-changes guard, swipe gestures and Reanimated layout animations were not exercised on native.
- No lint step is configured in this project.

## Not implemented

Notifications (the dependency is installed but unused), dark theme, custom categories and payment methods, recurring tasks, encrypted backups, and APK release validation.
## Earlier security audit snapshot (superseded by the continuation above)

This was the initial 133-test audit snapshot before the follow-up work below. Its open dependency, encrypted-backup, and app-lock items were subsequently addressed; data-at-rest encryption and live/device verification remain open. See [SECURITY_REMEDIATION.md](SECURITY_REMEDIATION.md) for current findings and limits.

Validation: 133 Jest tests pass, TypeScript passes with the currently installed dependency tree, and the production web export builds. The npm registry was unavailable, so no dependency lock changes were retained and the advisory findings remain open. Live Cloudflare Worker headers, CSP reports, and iPhone Safari behavior remain unverified. Existing databases, photos, and records were not modified by this source work.
