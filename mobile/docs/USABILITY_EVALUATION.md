# Usability evaluation

## What kind of evaluation this is

| Method | Done? | Notes |
|---|---|---|
| Heuristic evaluation (Nielsen 10, ISO 9241-110 principles, WCAG 2.2) | Yes | By the developer. Issues are in `UX_AUDIT.md`. |
| Cognitive walkthrough of the 20 brief scenarios | Yes | Code reading plus a browser walkthrough where possible |
| Browser walkthrough at 320, 360, 390 and 430 px | Yes | Web export in headless Microsoft Edge. Covers Plan, Money, the purchase form (invalid and valid save), the Spending calendar and list, Ask START, Ideas and You. 0 horizontal overflow and 0 console errors at all four widths. |
| Automated tests | Yes | 32 Jest tests (ledger, engines, backup format) and typecheck |
| iOS Simulator / Android emulator | **No** | Xcode isn't installed on this Mac |
| Physical device | **No** | Not run in this environment. Protocol in `DEVICE_TESTING.md`. |
| Sessions with participants, timings, SUS | **No** | No participants. All targets in `USABILITY_REQUIREMENTS.md` are pending. |

A browser walkthrough is **not** native verification. It doesn't exercise:
- iOS fonts, Dynamic Type or VoiceOver
- haptics or keyboard avoidance
- `adjustsFontSizeToFit`
- the photo picker or the file pickers.

## Scenario walkthroughs (20 scenarios from the brief)

Result values:
- **Pass (expert):** the expected behaviour is present in the code or the browser walkthrough.
- **Needs device:** can only be judged on a phone.
- **Not evaluated:** not checked yet.

**Environment:**
- **CR:** code review.
- **BW:** browser walkthrough.
- **AT:** automated tests.

| # | Scenario | Expected behaviour | What was checked | Env | Result | Issues found → status |
|---|---|---|---|---|---|---|
| 1 | New user understands START | Title screen, three plain promises, optional name, "No account needed" | Welcome flow driven end to end | BW | Pass (expert) | — |
| 2 | Create first task | Type in "Add a task", press return or + | Two tasks added (one 50 characters long), and the layout held | BW | Pass (expert) | UX-16 placeholder clipped at 320 → fixed |
| 3 | Complete a task, understand the points | One tap on the checkbox or "Mark done". Toast "+10 pts". Ring and "X of Y tasks done" update. | Code path; ledger tests | CR, AT | Pass (expert) | UX-01 double-tap toast → fixed; UX-10 0% ring → fixed |
| 4 | Reopen a completed task | Expand "Done", untick. Toast: "10 pts returned from your balance." | Code path; ledger reversal tests | CR, AT | Pass (expert) | — |
| 5 | Start and stop the timer | Cost and scope shown before Start. One tap each. State shown as words ("Timer running", "LIVE"), not colour alone. | Idle state rendered; code path for stop | BW, CR | Pass (expert) | UX-08 → fixed |
| 6 | Record a purchase one-handed | Amount autofocused with a decimal pad. Remembered category and payment method. Save pinned at the bottom. | Full form, invalid then valid save, at 4 widths | BW | Pass (expert), Needs device for keyboard and reach | UX-03 hidden error → fixed; UX-22 keyboard offset → open |
| 7 | Check remaining budget | First section on Money | Money rendered with and without a budget | BW | Pass (expert); timing pending | UX-06 → fixed |
| 8 | Understand whether a purchase deducts points | Switch plus a live preview "Takes X pts: A → B" before saving. Rows show "−X pts" or "budget only". | Preview rendered (including the negative-balance warning) | BW | Pass (expert) | — |
| 9 | Review a previous day's purchases | Spending: tap a day in the calendar, or use List by day | Calendar and list rendered at 4 widths | BW | Pass (expert) | UX-05, UX-15 → fixed |
| 10 | Edit or delete a purchase | Row opens the edit form. Remove explains the budget and points effect. | Code path | CR | Pass (expert) | — |
| 11 | Create a savings goal | Money → "Create a goal", or Goals → New goal | Code path | CR | Pass (expert) | — |
| 12 | Manage goal points | Set aside / Take back control, quick amounts, the limit stated, milestone toasts | Code path; goal engine tests | CR, AT | Pass (expert) | UX-09 silent failures → fixed |
| 13 | Save an idea with a photo | Ideas → "Add notes or a photo" → Camera or Photo → Save | Code path only; the picker needs a device | CR | Needs device | UX-11 empty title → fixed |
| 14 | Ask START what to do next | A suggestion chip answers from saved tasks, with links to act | Ask rendered with suggestions | BW | Pass (expert) | UX-02, UX-18 → fixed; UX-21 toast over input → open |
| 15 | Discover an unlocked trophy | One celebration modal; "See collection" or "Nice"; announced | Code path | CR | Pass (expert) | — |
| 16 | Change an interaction preference | You → Feedback & accessibility → Vibration feedback | Rendered at 4 widths | BW | Pass (expert) | UX-17 → fixed |
| 17 | Use with enlarged text | Text scales; the calendar has a list alternative | Code review of scaling caps | CR | Needs device | See `ACCESSIBILITY.md` |
| 18 | Use with a screen reader | Labels, roles, states; toasts and replies announced and given time | Code review | CR | Needs device | UX-04 → fixed |
| 19 | Export and restore a backup | Explains what's included, the folder picker, a preview of counts, and confirmation before replacing | Code path; backup format tests | CR, AT | Needs device (file pickers) | — |
| 20 | Use offline | No network calls in the app | Code search: no `fetch` or HTTP clients in `app/` or `src/` | CR | Pass (expert); confirm in airplane mode | — |

## Quality gates

| Gate | Result |
|---|---|
| Existing automated tests pass | **Passed** (60/60 after the responsive round; 32/32 before it) |
| TypeScript typecheck | **Passed** |
| Expo Doctor and dependency check | **Passed** (20/20; dependencies up to date) |
| iOS and Android bundles build | **Passed** |
| Business rules unchanged | **Passed** (no diff in repositories, engines or rules since `2d752c3`) |
| No new dependencies | **Passed** (`package.json` and the lockfile are unchanged in both rounds) |
| No unintended horizontal scrolling | **Partially verified** (browser at 9 widths, 320 to 1024, with extreme values; device pending) |
| Clear hierarchy, consistent but not repetitive | **Partially verified** (expert review only) |
| Every meaningful action has feedback | **Partially verified** (code review) |
| Labels and roles on interactive elements | **Partially verified** (code review; VoiceOver not run) |
| Touch targets meet platform targets | **Partially verified** (code; ≥ 44 pt; Android 48 dp not everywhere) |
| Enlarged text doesn't block essential functions | **Not tested** on a device |
| Reduced motion respected | **Partially verified** (code review) |
| Screen reader tested | **Not tested** |
| No duplicate submissions | **Partially verified** (guards in code; ledger idempotency tested) |
| No data loss from interface changes | **Partially verified** (no data-layer changes; discard guards in place) |
| Usability targets met | **Not tested** (no participants) |
