# Human-centred design process for START

This follows the activities of ISO 9241-210 as described in the project brief:
1. Understand the context of use.
2. Specify requirements.
3. Produce design solutions.
4. Evaluate.
5. Iterate.

The full ISO text was not available (see `DESIGN_REFERENCES.md`).

## Where the evidence comes from

| Source | What it is | Status |
|---|---|---|
| The product owner's own use on an iPhone (2026-11-28) | One person's feedback: poor date picker, odd white, hard-to-read pixel fonts, unorganised layout | Real feedback from one user, who is also the designer. Acted on in the previous round. |
| Expert heuristic review and cognitive walkthrough | The developer's review, recorded in `UX_AUDIT.md` | Done. This is not user research. |
| Browser walkthrough at 320, 360, 390 and 430 px | Layout and flow checks on a web export | Done. Not native rendering. |
| Usability testing with participants | Timed tasks, ratings, SUS | **Not done.** The protocol is in `DEVICE_TESTING.md`. |

No participants, interviews or survey results were invented. The user groups and contexts below are **provisional assumptions** until they are tested.

## Context of use (provisional)

**Provisional user groups**
- Students planning study tasks and tracking an allowance.
- Young adults managing personal spending.
- People who want a light, rewarding productivity habit.

**Environment**
- Mostly an iPhone in portrait, often one-handed: commuting, standing in a shop, in bed.
- Works offline; there is no account.
- Text size, Bold Text, Reduce Motion and VoiceOver may be turned on.

**Situations and what they mean for the design**

| Situation | Design consequence in START |
|---|---|
| Planning right after waking | Plan opens on today: progress, *Up next* with a single "Mark done", then quick add |
| Recording a purchase in a shop | "Log a purchase" is the first control on Money. The amount field takes focus with a decimal keypad. The last category and payment method are remembered. Date and time default to now. Save is pinned above the keyboard. |
| Saving an idea before it slips away | Ideas opens with a capture box and a Save button. Notes and a photo are optional and come later. |
| Checking budget before buying | Remaining budget is the first number on Money (UX-06) |
| One-handed use | Primary actions are full-width or bottom-pinned. Targets are ≥ 44 pt. The tab bar is at the bottom. |
| Returning after several days | The week strip and "Coming up" show what is pending. Ask START suggests what to do next from saved data. |
| Accessibility settings on | System font scales. A list alternative replaces the calendar at large text. Animations are skipped under Reduce Motion. Toasts stay longer under a screen reader. |
| No internet | Everything works. Nothing in the UI depends on a network. |

## Most frequent and most consequential tasks

**Frequent:**
- Add a task.
- Complete a task.
- Log a purchase.
- Check the remaining budget.
- Save an idea.

**Consequential** (mistakes cost money, points or data):
- Purchases that also take points.
- Goal allocations and withdrawals.
- Deletes that reverse points.
- Restoring a backup.

These get previews, such as "Takes 120 pts: 300 → 180". They also get confirmations that say exactly what changes, and guards against duplicate submission.

## Design solutions and alternatives considered

| Problem | Alternatives | Chosen | Why |
|---|---|---|---|
| Calendar amounts unreadable at large text (UX-05) | (a) Let cells grow; (b) hide amounts at large text; (c) offer a list view | (c), on by default at ≥ 135 % text | A 7-column grid can't grow without breaking. Hiding amounts loses information. A list keeps everything readable. |
| Validation error off-screen (UX-03) | (a) Preselect a category; (b) move Save to the top; (c) scroll to the error and announce it | (c) | (a) silently mis-records spending. (b) breaks the platform pattern and one-handed reach. (c) keeps the user's input and explains what to fix. |
| Budget hard to find on Money (UX-06) | (a) A budget figure in the header; (b) reorder the sections | (b) | Keeps one consistent header pattern and puts the most-asked question first |
| Toast timing for screen readers (UX-04) | (a) Always longer; (b) longer only with a screen reader | (b) | Sighted users keep quick, non-blocking feedback. Screen-reader users get time to reach the message and its action. |
| Points versus pesos confusion (UX-07) | (a) Separate screens; (b) explicit labels and a relationship line | (b) | Keeps the overview in one place while stating how the figures relate |

## Iteration log

1. **Round 1:** the pink pixel identity was applied everywhere.
2. **Round 2,** after the owner's phone test: pixel type limited to titles, a card and section structure, a bottom-sheet date picker, and no stark white.
3. **Round 3,** this round: an expert audit against the brief. 22 issues were fixed and 6 remain open (`UX_AUDIT.md`). Widths were checked at 320 to 430.
4. **Round 4,** responsive and visual: layout categories, components that reflow, two-column tablet layouts and the visual-identity rules. Checked at nine widths in the browser (`UX_AUDIT.md`, RD-01 to RD-24).
5. **Next:** physical-device sessions using `DEVICE_TESTING.md`. Fix what they find, then re-test.
