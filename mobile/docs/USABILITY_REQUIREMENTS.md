# Usability requirements and traceability

The targets below are **internal product goals**, taken from the project brief. ISO does not set these numbers. Every target is **pending evaluation**: none has been measured with users.

## Usability (ISO 9241-11 dimensions)

| ID | Dimension | Requirement | Target | Status |
|---|---|---|---|---|
| UR-01 | Efficiency | Identify today's next task | ≤ 5 s from opening Plan | Pending |
| UR-02 | Efficiency | Create a basic task | ≤ 15 s | Pending |
| UR-03 | Efficiency | Complete a visible task | 1 interaction (checkbox or "Mark done") | Met by design (CR) |
| UR-04 | Efficiency | Record a basic purchase | ≤ 20 s | Pending |
| UR-05 | Efficiency | Identify remaining monthly budget | ≤ 5 s after opening Money | Pending (budget is now the first section) |
| UR-06 | Efficiency | Start or stop the visible timer | 1 interaction | Met by design (CR) |
| UR-07 | Efficiency | Save a basic text idea | ≤ 15 s | Pending |
| UR-08 | Efficiency | Open any primary destination | 1 tap (bottom tabs) | Met by design (CR) |
| UR-09 | Effectiveness | Critical data loss in tested flows | 0 | Pending (discard guards and confirmations exist) |
| UR-10 | Effectiveness | Unintended horizontal overflow | 0 | 0 found at 320, 360, 390 and 430 in the browser (BW). Device pending. |
| UR-11 | Effectiveness | Duplicate rewards from repeated taps | 0 | Ledger is idempotent (AT). UI guards added (UX-01, UX-02). |
| UR-12 | Effectiveness | Critical usability issues at release | 0 | 0 known (expert review only) |
| UR-13 | Effectiveness | Critical tasks completed without help | ≥ 90 % of participants | Pending (no participants yet) |
| UR-14 | Satisfaction | Mean ease-of-use rating | ≥ 4 / 5 | Pending |
| UR-15 | Satisfaction | System Usability Scale | ≥ 80 | Pending |
| UR-16 | Effectiveness | Points never mistaken for real money | 100 % correct answers to "Is this real money?" | Pending. UI labels points as "pts", pesos as "₱", and says "not real money". |

## Accessibility (benchmarked against WCAG 2.2 AA and platform guidance)

| ID | Requirement | Status |
|---|---|---|
| AR-01 | Text contrast ≥ 4.5:1; non-text controls ≥ 3:1 | Tokens are checked in `ACCESSIBILITY.md`. UX-14 fixed. |
| AR-02 | Touch targets ≥ 44 pt (iOS) / 48 dp (Android) | 44 pt minimum in code (UX-12). Android 48 dp is reached on most controls through hit slop. Device pending. |
| AR-03 | Text scales with system settings. Caps only where geometry requires them, and an alternative exists. | See the scaling table in `ACCESSIBILITY.md` |
| AR-04 | Every control has a role, label and state | CR. VoiceOver and TalkBack pending. |
| AR-05 | Feedback is announced and can be reached in time | UX-04, UX-18 |
| AR-06 | Reduced motion respected | All Reanimated entering, layout and progress animations check `useReducedMotion()` |
| AR-07 | State never shown by colour alone | Budget (symbol, words and colour), priority, done, selected days |

## Traceability matrix

Verification: CR = code review, BW = browser walkthrough, AT = automated tests, Device = physical phone.

| Requirement ID | Reference | Identified problem | Design solution | Verification method | Status |
|---|---|---|---|---|---|
| UX-01 | ISO 9241-110 Use error robustness; Nielsen 5 | Double tap showed a duplicate reward toast and navigated back twice | In-flight guards | CR, AT; Device double-tap test | Implemented · device pending |
| UX-02 | ISO 9241-110 Use error robustness | Repeated send created duplicate tasks | One request at a time | CR; Device | Implemented · device pending |
| UX-03 | ISO 9241-110 Self-descriptiveness; Nielsen 1, 9 | Purchase validation error was off-screen | Scroll to the error, haptic, and a toast naming each problem | BW at 4 widths | Implemented · browser-verified |
| UX-04 | WCAG 2.2.1; ISO 9241-110 Controllability | Toasts timed out for screen-reader users | Longer or persistent toasts when a screen reader is on | CR; Device with VoiceOver | Implemented · device pending |
| UX-05 | WCAG 1.4.4; ProCreator "Readable text" | Calendar amounts unreadable at large text | List-by-day alternative, automatic at large text | BW; Device with Dynamic Type | Implemented · device pending |
| UX-06 | ISO 9241-110 Suitability for tasks; ProCreator "Visual hierarchy" | Remaining budget below points | Budget first on Money | BW; timed task UR-05 | Implemented · timing pending |
| UX-07 | Nielsen 2; ISO 9241-112 (information presentation, as summarised in the brief) | Point figures' relationship unclear | Explicit labels and an equation line | BW; comprehension question UR-16 | Implemented · comprehension pending |
| UX-08 | ISO 9241-110 Conformity with expectations | Timer scope and cost unclear | Cost and scope stated before starting | BW | Implemented |
| UX-09 | Nielsen 9 | Silent failures | Error toasts and settings reload | CR, AT | Implemented |
| UX-12 | Apple HIG / Material 3 touch targets; WCAG 2.5.8 | Targets under 44 pt | Raised to ≥ 44 pt | CR; Device | Implemented · device pending |
| UX-14 | WCAG 1.4.11 | Low-contrast star control | Muted tone | CR | Implemented |
| UX-15 | ProCreator "Devices & orientations" | Amount wrapped at 320 px | One-line, shrink-to-fit | BW at 320 | Implemented · browser-verified |
| UX-17 | ISO 9241-115 navigation and conceptual design (as summarised in the brief); Nielsen 4 | Mixed settings | Settings grouped by purpose | BW | Implemented |
| UX-18 | Nielsen 10; brief §15 | Assistant limits not stated | Limits stated; replies announced | BW, CR | Implemented |
| UX-23 | ProCreator "Minimize user input" | Typed time entry | Native time picker (needs a dependency) | — | Proposed · needs approval |
| UX-24 | ISO 9241-110 Use error robustness | No undo | Undo needs ledger support | — | Proposed |
