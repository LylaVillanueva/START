# UX audit and issue register

**Type of evaluation:** expert heuristic review and cognitive walkthrough by the developer, using Nielsen's 10 heuristics, ISO 9241-110's seven interaction principles (as summarised in the project brief) and WCAG 2.2 as benchmarks. **No users took part.** Nothing here is a finding from user research.

**Date:** 2026-11-28. **Build:** Expo SDK 58, `mobile/` working tree (uncommitted, on top of checkpoint `2d752c3`).

**Evidence used:**
- **Code review:** every screen in `app/` and every shared component in `src/components/`.
- **Browser walkthrough:** the app exported to web and driven in headless Microsoft Edge at 320, 360, 390 and 430 px wide (script in the session scratchpad, not in the repo). This checks layout and flow only. It is not native iOS or Android rendering.
- **Automated checks:** typecheck, 32 Jest tests, Expo Doctor, and iOS and Android bundle exports.

## Severity scale

| | |
|---|---|
| 0 | No usability issue (a recorded decision) |
| 1 | Minor presentation issue |
| 2 | Minor usability difficulty |
| 3 | Major usability problem |
| 4 | Critical: blocks a task or risks data |

No severity 4 issues were found in this round. The earlier purchase-form overflow (severity 4: Save pushed off-screen) was fixed in a previous round. The width checks below confirm it has not come back.

## Baseline before this round

- Typecheck: clean.
- Tests: 32/32.
- Previous user feedback (from the product owner's phone): the date picker was poor, white was used oddly, pixel fonts were hard to read, and the app looked unorganised. These were addressed in the round before this one.

## Issue register

Status: **Fixed** = changed in code. **Open** = not changed. **Decision** = intentionally left as is.

Verification:
- **CR:** code review.
- **BW:** browser walkthrough.
- **AT:** automated tests or typecheck.
- **Device:** still needs a physical phone.

| ID | Screen / flow | Principle | Issue | User impact | Sev | Change | Status | Verified by |
|---|---|---|---|---|---|---|---|---|
| UX-01 | Plan, Task detail: completing a task | Error robustness · N5 Error prevention | A fast double tap ran the toggle twice. The database ignored the second one (it is idempotent), but Plan showed a second "+10 pts" toast. Task detail called `router.back()` twice. | Misleading reward feedback; could pop an extra screen | 3 | Pending-ID guard on Plan; busy state and loading button on Task detail | Fixed | CR, AT · Device |
| UX-02 | Ask START: "add task: …" or suggestion taps | Error robustness · N5 | Sending again before the reply arrived could create the same task twice | Duplicate records | 3 | One question at a time (`asking` guard) | Fixed | CR · Device |
| UX-03 | Log a purchase (first use) | Self-descriptiveness · N1 Visibility of status, N9 Recover from errors | No category is preselected on first use. Tapping Save showed the error at the top of the form, scrolled out of view, so Save seemed to do nothing. | Purchase not recorded; user unsure why | 3 | On invalid Save: scroll to top, warning haptic, toast naming each problem ("Choose a category."). Same in the task form. | Fixed | BW at 320 to 430 |
| UX-04 | All toasts | Controllability · WCAG 2.2.1 Timing adjustable | Toasts disappeared after 3.2 s even with VoiceOver or TalkBack on. Toasts with actions ("Log it", "Calendar") could vanish before a screen-reader user reached them. | Missed confirmations and actions | 3 | With a screen reader on: plain toasts stay 10 s, and toasts with an action stay until dismissed. Larger dismiss target. | Fixed | CR · Device (VoiceOver) |
| UX-05 | Spending calendar | Readability · N7 Flexibility | Day totals were 10 pt, with text scaling capped at 1.1×. No alternative view. | Unreadable at large text sizes | 3 | "Calendar / List by day" switch. The list is the default when the phone's text size is ≥ 135 %. Notes are now 11 pt with a 1.2× cap. | Fixed | BW · Device (Dynamic Type) |
| UX-06 | Money | Suitability for tasks · Visual hierarchy | Remaining budget sat below the points card, against the target of reading it within 5 s | Slower to answer "can I afford this?" | 2 | Budget section moved directly under "Log a purchase". Header now reads "Budget & points". | Fixed | BW |
| UX-07 | Money, Points history | Self-descriptiveness · N2 Match real world | "Available", "Free" and "For goals" were shown without saying how they relate | Confusion between point totals | 2 | Labels changed to "Free to use" and "Set aside", plus the line "Available = free to use + set aside", and "not real money" | Fixed | BW |
| UX-08 | Plan: social media timer | Self-descriptiveness · Conformity with expectations | It didn't say the timer only measures sessions started in START. The point cost appeared only after starting. | Users may think START tracks other apps; surprise deductions | 2 | Before starting, the card states the cost per minute (or "time only") and "START only times sessions you start here; it can't see other apps." | Fixed | BW |
| UX-09 | Goal detail, Goals list, You | N9 · Controllability | Deleting a goal, featuring a goal and changing preferences had no error handling. The haptics switch updated before the save succeeded. | Silent failures; a switch showing the wrong state | 2 | try/catch with a warning toast. Settings reload after a failure. The haptics store updates only after the save. | Fixed | CR, AT |
| UX-10 | Plan: progress ring | N1 · Information presentation | The ring showed "0%" when nothing was planned | Misleading progress | 1 | Shows "–" and "Nothing planned yet." The text reads "X of Y tasks done". The accessibility label gives counts. | Fixed | BW |
| UX-11 | New idea and edit idea | Self-descriptiveness | The header title was empty, so VoiceOver announced nothing | Unclear location | 2 | Titles are "New idea" and "Idea" | Fixed | CR |
| UX-12 | Done toggle, name Save, choice chips, segmented control, Ask actions and suggestions, date sheet "Today" | Touch targets (44 pt iOS / 48 dp Android) | Targets were 36 to 42 pt | Mis-taps, especially one-handed | 2 | Raised to 44 pt, or to 44 pt with hit slop | Fixed | CR |
| UX-13 | Purchase rows, goal badges, calendar notes, timer state | Readability | Text at 10 to 11 pt | Hard to read | 1 | Raised to 11 to 12 pt minimum (calendar notes 11 pt, plus the list alternative) | Fixed | CR, BW |
| UX-14 | Goals list: "feature" star | WCAG 1.4.11 Non-text contrast | The star used `lineStrong`, about 1.5:1 on paper | Control is barely visible | 2 | Changed to `muted` (≈4.6:1), 16 px | Fixed | CR |
| UX-15 | Spending: month total | Device adaptability | At 320 px the total wrapped mid-number ("₱1,234.5 / 0") | Misreadable amount | 2 | Stacked layout; the amount stays on one line and shrinks to fit. Same safeguard on the Money hero numbers. | Fixed | BW at 320 |
| UX-16 | Plan: quick add | Device adaptability | Placeholder "Add a task for today" was clipped at 320 px | Cosmetic | 1 | Placeholder shortened to "Add a task". The accessibility label still names the day. | Fixed | BW at 320 |
| UX-17 | You | Content organisation · N4 | Settings mixed vibration, timer rules and money links under "Preferences". There was no accessibility information. | Harder to find settings | 2 | Sections: Feedback & accessibility, Social media timer, Money & your data. Explains that text size, Bold Text, Reduce Motion and VoiceOver follow the phone's settings. | Fixed | BW |
| UX-18 | Ask START | N10 Help · trust | Didn't state that it can't see bank data and isn't advice. On iOS, replies weren't announced. | Over-trust; screen-reader users miss replies | 2 | Header text states the limits. Replies are announced with `announceForAccessibility`. Action and suggestion targets are 44 pt. | Fixed | BW, CR |
| UX-19 | Warning toasts | Self-descriptiveness | Warnings used the clock icon | Ambiguous meaning | 1 | New pixel "alert" (!) sprite | Fixed | CR |
| UX-28 | Captions on tinted cards (*Up next*, purchase points preview, fully funded goal) | WCAG 1.4.3 Contrast | `muted` measured 4.2:1 on `blushSoft`, below 4.5:1. (The theme comment also claimed `roseText` was 6.9:1; it is 5.3:1.) | Hard-to-read secondary text | 2 | `muted` darkened to #845C68: 5.2 / 5.4 / 4.7:1 on cream / paper / blushSoft. Comment corrected with measured values. | Fixed | Calculated (WCAG formula) |
| UX-29 | Checkboxes, text inputs, unselected chips, segmented control, search | WCAG 1.4.11 Non-text contrast · N4 | Control edges used `line` or `lineStrong`, about 1.3 to 1.6:1, so an empty checkbox or input was barely visible. Focus used `rose` (2.8:1). | Hard to see what can be tapped or typed in | 2 | New `outline` token #B07A86 (3.2 / 3.3:1) for control edges. Focus is now `roseStrong`, 2 px. Card borders stay soft, because cards are not controls. | Fixed | Calculated; BW at 390 |
| UX-20 | Tab bar at 320 px | Readability | "Ask START" truncates in the browser. iOS and Android shrink the label to fit (`adjustsFontSizeToFit`); the browser doesn't. | Possible truncation on the smallest phones | 1 | Responsive round: the visible label is "Ask" on compact widths or at large text. Screen readers still hear "Ask START". | Fixed | BW at 320 · Device |
| UX-21 | Toast over the Ask START input | Controllability | A toast can cover the message bar for up to 5 s | Brief obstruction; can be dismissed | 2 | Responsive round: on Ask the toast sits 64 pt higher, clear of the input bar | Fixed | CR · Device (with keyboard open) |
| UX-22 | Forms, Budget, Goal detail | Keyboard safety | `keyboardVerticalOffset` is a fixed 90. The header height in modal sheets may differ. | Save might sit partly under the keyboard | 2 | Responsive round: `FormScreen` measures its own position on screen and uses it as the offset, with no new dependency. Budget, goal detail and the idea editor moved onto `FormScreen`. | Fixed in code | CR · **Device** (keyboard behaviour can't be checked in a browser) |
| UX-23 | Time fields | Minimise input | Time is typed as HH:MM (with "Now" and "Clear" buttons). There's no wheel picker. | Slower; 24-hour format may be unfamiliar | 2 | Proposal: `@react-native-community/datetimepicker`, which is included in Expo Go. Not added, because the brief requires authorisation for new dependencies. | Open | Needs approval |
| UX-24 | Deletes (task, purchase, idea, goal) | Error robustness: undo | Confirmation dialogs explain the point effect, but there's no undo | Mistakes need re-entry | 2 | Undo would need new repository operations (restore with the same ledger entries). Out of UI scope. | Open | Proposal |
| UX-25 | All | Device adaptability | No dark theme | Glare at night | 1 | Not designed | Open | — |
| UX-26 | Design system doc | Consistency | DESIGN_SYSTEM.md said both "one container per screen" and "every group in a card". The brief warns against excessive cards. | Inconsistent future work | 1 | Doc rewritten: cards group related rows; key figures and the timer have their own composition | Fixed | — |
| UX-27 | Log a purchase | Minimise input versus accuracy | Category isn't preselected on first use | One extra tap the first time | 0 | Decision: guessing a category would silently mis-record spending. After the first purchase, the last category is remembered. | Decision | — |

## Responsive and visual round (2026-11-28, later)

The same method (expert review, no users), this time against the responsive and visual brief and three new references: Saasfactor, DesignRush and Figma (`DESIGN_REFERENCES.md`).

**Evidence:**
- "Before" browser screenshots at 320, 390, 768 and 1024.
- "After" browser walkthrough at nine widths: 320, 360, 375, 390, 414, 430, 600, 768 and 1024. It used deliberately awkward data: a 90-character task title, a ₱99,999.99 purchase with a long note, a ₱25.50 purchase, a budget that is overspent, and a negative balance of −100,015.49 pts.
- Results: 126 screenshots, 0 horizontal overflow, 0 console errors, every scripted step completed.
- Unit tests for the layout rules and number formats.

| ID | Screen / component | Principle | Issue | Sev | Change | Status | Verified by |
|---|---|---|---|---|---|---|---|
| RD-01 | Every screen at ≥ 600 pt | Fluid layout · Alignment | The phone layout stretched edge to edge, with 960-pt lines, a stretched button and a stretched toast (before: 1024 Money) | 2 | Centred column, max 640. Two columns at ≥ 840 (`Columns`) on Plan, Money, Spending and You. Toast max 520. | Fixed | BW 600/768/1024 |
| RD-02 | Task rows | Component responsiveness · Proximity | The "+10 pts" reward held the right edge, squeezing long titles; titles were cut after two lines | 2 | On compact phones and at large text the reward moves under the title. Titles wrap to six lines; time and note get their own lines. | Fixed | BW 320/360, AT |
| RD-03 | Money, You, Goals, Points history figures | Responsive typography | Three side-by-side figures at 320 pt shrank their numbers to fit | 2 | `FigureGroup`: a list with right-aligned values when narrow | Fixed | BW 320/360 |
| RD-04 | Money points balance | Financial legibility | A large negative balance was cut to "−100,015.49 …" in the browser and shrunk to 60 % on devices | 3 | The number never shrinks; the smaller "pts" unit wraps. The budget figure shrinks at most to 75 %. | Fixed | BW 320 |
| RD-05 | Spending calendar | Adaptive component · Accessibility | Short amounts were squeezed into 36-pt cells at 320. The spoken label gave only the amount. | 2 | Dots plus a legend when cells are under 40 pt or text is ≥ 130 %. Spoken: "3 purchases, total spending ₱250.00". | Fixed | BW 320, CR |
| RD-06 | Segmented control (date) | Readability | "Pick a date" was cut to "Pick a d…" at 320 | 2 | Labels wrap to two lines | Fixed | BW 320 |
| RD-07 | Purchase rows | Alignment · Proximity | Description on one line; amounts not formally aligned | 1 | Two lines each; amounts tabular and right-aligned (`type.amount`), or under the title when narrow | Fixed | BW |
| RD-08 | Budget meter | Proximity | A long status could squeeze the category name | 1 | Status goes under the name when narrow | Fixed | CR, AT |
| RD-09 | Trophies | Adaptive grid | Fixed 2 columns at any width and text size | 2 | 1–5 columns from width and text size, chosen so rows are even. Single wide column at large text. | Fixed | BW 320–1024 |
| RD-10 | Stack screens | Consistency · Alignment | Six screens had their own padding and no maximum width | 1 | Shared `StackScreen` / `FormScreen` | Fixed | BW |
| RD-11 | Forms (with UX-22) | Keyboard safety | A fixed 90-pt keyboard offset in four places | 2 | Measured offset; drag to dismiss the keyboard | Fixed in code | Device |
| RD-12 | Log a purchase | Progressive disclosure · Hierarchy | The points block sat before the date; the optional note was always open | 1 | Order: amount → category → paid with → when → "Add a note" → points preview → Save | Fixed | BW |
| RD-13 | Ideas | Interface states | A missing photo file showed an empty pink box | 2 | `IdeaPhoto`: "Photo not found on this phone"; the idea itself is untouched | Fixed | CR (the missing-file state wasn't triggered in the browser) |
| RD-14 | Ask START on tablets | Readability | The conversation spanned the full window | 1 | 680-pt reading column; suggestions wrap in rows on phones wider than compact | Fixed | BW 768/1024 |
| RD-15 | Progress ring at 320 | Proportion | The 88-pt ring took about 30 % of the card width | 1 | 68 pt on compact phones, 84 pt elsewhere. Goal ring 80 or 100. | Fixed | BW |
| RD-16 | You | Hierarchy | Personal progress ran straight into preferences | 1 | A "Settings" heading separates them; two columns on expanded windows | Fixed | BW |
| RD-17 | Points history "+" mark | WCAG 1.4.11 | White "+" on `rose` (2.8:1) | 1 | `roseStrong` (4.9:1) | Fixed | Calculated |
| RD-18 | Tab bar on tablets | Proportion | Five items spread across 1024 pt | 1 | Items share the content width | Fixed | BW |
| RD-19 | Purchase and task forms on tablets | Fluid layout | Fields and footer stretched across the window | 1 | Column and footer capped at 640 | Fixed | BW 768/1024 |
| RD-20 | Large text | Responsive typography | Text-size rules can't be emulated in the browser (React Native Web reports `fontScale` 1) | — | Rules covered by unit tests | Open | Device (Dynamic Type) |
| RD-21 | Plan at 1024 | Balance | The right-hand column (Coming up and the timer) is short, leaving empty space below | 1 | Accepted for now; tablet polish is secondary in the brief | Open | — |
| RD-22 | Web-only switch thumb | — | React Native Web draws the switch thumb teal | 0 | Web artefact; on iOS and Android the thumb is white | Decision | — |
| RD-23 | Long titles in purchase rows | Content limits | Descriptions over two lines are cut with "…" in the list | 1 | Accepted: the full text is on the purchase screen and in the spoken label | Decision | — |
| RD-24 | Orientation | Device adaptability | Portrait only (`app.json`) | 1 | Decision for the product owner. Unlocking landscape changes how the app behaves on every phone. Layouts already respond to width and side insets. | Decision | — |

## Pocket Companion round (2026-11-28, evening)

| ID | Area | Issue found | Sev | Change | Status | Verified by |
|---|---|---|---|---|---|---|
| PC-01 | Earlier uncommitted vector header | The screen title sat on the illustrated sky. The same scene with the same cat appeared on every tab, with only colours changed. | 2 | Scenes moved *above* the title; one scene per feature, each with its own pose | Fixed | BW |
| PC-02 | Ask START header (vector version) | The note that Ask answers only from saved data and isn't financial advice had been dropped | 2 | Restored, with a shorter version on compact phones | Fixed | BW |
| PC-03 | Character | One static illustration; no expression system | 2 | 14 poses from one base, checked by tests | Fixed | AT, BW |
| PC-04 | Ask START at 320 | Welcome header took over half the screen | 2 | Smaller art and shorter note on compact; the header shrinks to a portrait after the first question | Fixed | BW 320 |
| PC-05 | Scene path | Path drawn as three disconnected planks | 1 | Continuous path | Fixed | BW |
| PC-06 | Welcome title screen | A large empty gap between the art and the wordmark | 1 | Layout reflowed | Fixed in code | Typecheck only (after the last screenshots) |
| PC-07 | Purchase save error | "Couldn't save the purchase" didn't say whether anything changed. A failure saving the remembered category would have reported a saved purchase as failed. | 2 | Precise message; the preference save can no longer fail the purchase | Fixed | CR |
| PC-08 | Plan progress | The ring used space without adding counts | 1 | `PixelProgress` plus "X of Y tasks done · N%" | Fixed | BW |
| PC-09 | Visual proposal | The attached proposal wasn't received | — | Designed from the brief's text; documented | Open | Owner review |
| PC-10 | Starty art quality | Developer-drawn 24×24 sprites, not professional illustration | 1 | Asset production list in `CHARACTER_GUIDELINES.md` | Open | Owner decision |
| PC-11 | Trophy art | Existing rank sprites (sprout to crown) don't yet use explorer gear | 1 | Kept to avoid churn; listed for the illustrator | Open | — |

## Owner feedback round (2026-11-28, night)

This is real feedback from the product owner, not expert review.

| ID | Feedback | Cause found | Change | Status | Verified by |
|---|---|---|---|---|---|
| OF-01 | "What's on your mind" doesn't lead anywhere; text typed before "Add a photo" disappeared | The quick box and the editor were separate; the draft wasn't carried over | Quick box removed. "Write a new idea" opens the full editor, where title, notes and photo live together. | Fixed | BW 320/390 |
| OF-02 | Starty has no use | Starty was decoration only | Tap Starty to ask: questions per screen, answered offline from saved data, with links to act | Fixed | AT (each question understood), BW |
| OF-03 | Social media timer "not working", unclear how it works | Summaries rounded down to minutes, so a short test showed "0m". Nothing explained that START can't see other apps. | Three-step how-to; a live clock with start time; cost so far ("If you stop now: 3 full minutes = −3 pts"); totals include seconds. Timer rules unchanged. | Fixed | BW (running for 6 s) |
| OF-04 | Doesn't like the spending calendar look | A generic date-picker grid with tiny notes | New `SpendingCalendar`: shaded day tiles with a legend, amounts on tiles where they fit, solid selected and dashed today borders. One month header with the total for both views. | Fixed | BW, AT (shading) |
| OF-05 | Money page ambiguous | Pesos and points mixed on one long screen; the budget was one big number that needed a caption | "₱ Spending" and "★ Points" views. Budget shown as Spent / Budget / Left (or Over by), plus a status line. A "How points work" card. | Fixed | BW |
| OF-07 | Calendar should be organised like the iPhone Calendar; highlight the tapped day; keep today's border | — | iOS-style month: title left, arrows right, weekday letters, plain numbers with week separators, a dot for purchases. Tapped day: filled pink circle. Today: a wine ring, kept when another day is tapped. | Fixed | BW 320/390 (tapped day 23 with today 28) |
| OF-08 | Repeated buttons leading to the same page | Money had "Calendar" plus a "Spending calendar" row, "Edit" plus "Budget & point rules", "History" plus "Points history", "All goals" plus "Savings goals". You repeated budget, goals and points. Goals showed "New goal" plus "Create your first goal". | One way to each page: removed Money's two "More" lists; budget "Set up" hidden when the empty state has "Plan this month"; You keeps only Backup & restore; "New goal" hidden when the empty state shows "Create your first goal" | Fixed | BW |
| OF-09 | Spending calendar dates didn't line up under their weekday letters on the person's phone | — | The grid measures its width and gives the letters and every day the same fixed column width (flex only until measured). Numbers are centred in their circles with a fixed line height. | Fixed | BW 320/390 (columns evenly spaced, 1 Nov under S). Phone not re-tested |
| OF-10 | Social media timer: should take points, not money; should be with the points | — | Moved from Plan to Money › Points. The copy says only points go down and ₱ money and budget never change. Accounting unchanged: it was already a points-ledger entry, never an expense. Starty's "Open timer" link opens Money › Points. | Fixed | BW, unit tests |
| OF-11 | Profile picture | — | Tap the avatar on You: choose from photos (square crop), take a photo, or remove. The file is copied into START's folder; its path is a setting (no schema change). Backups include it. | Built | BW (button only; the photo picker needs a phone) |
| OF-12 | Starty should be animated and say hi | — | Starty is a separate layer over the scene. When a tab first opens, Starty waves, hops twice and shows a "Hi!" bubble for 2.6 s, then the "Ask me" tag returns. Under Reduce Motion it waves without moving. A test checks the layered scene matches the still one. | Built | BW, unit test |
| OF-13 | A congratulations pop by Starty when a task is checked | — | Checking a task (Plan or task detail) shows Starty celebrating with "Congratulations!", the task name and its reward. Closes on tap or after 2.4 s (6 s with a screen reader). A new trophy shows its own Starty celebration instead, so two pop-ups never stack. | Built | BW, unit test |
| OF-09b | Calendar still misaligned on iPhone (days packed to the left; screenshot) | — | The day buttons ignored their measured width on iOS. Every weekday letter and day now sits in a plain View that is exactly 1/7 of the row (a percentage), with the button filling it. Same fix in the date-picker calendar. | Fixed | BW 320/390 (letter and day centres identical). Phone not re-tested |
| OF-14 | Tasks that repeat every day | — | Repeat: "Just this day" / "Every day" in the task form. Repeating tasks are templates in app_settings (no schema change); each day Plan adds that day's copy as an ordinary task with a predictable id, so it earns its own reward and is never added twice. A deleted copy doesn't come back that day. Editing can stop repeating. | Built | Unit + repository tests, BW |
| OF-15 | Exit buttons on pop-ups | — | A shared "✕ Close" button on the congratulations pop, the trophy celebration, Starty's helper and the date picker | Fixed | BW |
| OF-16 | A real loading screen with Starty | — | Starty waves and says hi in the Plan scene, a pixel bar fills and the step is named; shown at least 1.8 s | Built | BW |
| OF-17 | Social media timer on home | — | Back on Plan (today). Copy still says it only takes points. | Fixed | BW |
| OF-18 | Trophies need emphasis | — | Trophy case: large current trophy, rank, progress to the next, the full shelf (3 + 3) and "See all trophies". Full case near the top of You; compact case on Plan. | Built | BW |
| OF-19 | Emphasise every button; remove ">" | — | Every button has a fill and a wine border with a pressed edge; section actions are pills; text links became buttons; chevrons and "›" removed. Rows that open a page show a round → button; month and week navigation use ← → arrows. | Fixed | BW |
| OF-20 | App header | — | A top bar on every tab: the START mark and your available points (information only) | Built | BW |
| OF-21 | New task page disorganised | — | Four groups in decision order: Task (name, priority), When (day, time, repeat), Points (preset buttons, custom amount), Details (notes). Long explanations moved behind "About repeating" / "About points". | Built | Typecheck, tests. Not yet seen in a browser (another session was changing the web build) |
| OF-22 | Buttons should look like real buttons | — | Choice options are equal-width key buttons in one row with a pressed edge; "Now" and "Clear" are real buttons; segmented controls are taller | Built | Same as OF-21 |
| OF-23 | Remove trophies from home | — | Trophy case removed from Plan; it stays on You | Fixed | Same as OF-21 |
| OF-24 | Starty should react to touch | — | Tap Starty in any tab's scene: it hops, changes expression and says a short line ("Hehe!", "Meow!", "You got this!", "Hi again!"), with a light vibration. "Ask me" is now its own button. Reduce Motion: no hop. | Built | Same as OF-21 |
| OF-25 | Descriptions are good but cards are too big | — | A shared "How it works" button (`MoreInfo`) opens explanations in place: social media timer steps, "How points work", task form notes | Built | Same as OF-21 |
| OF-26 | Plus sign hard to use | — | Quick add: the field gets its own row; below it a Priority button and a full-size "+ Add" button. Tapping Add with nothing typed puts the cursor in the field. | Built | Same as OF-21 |
| OF-27 | Calendar arrows should match the reference picture | — | One shared header (`CalendarNav`) for every calendar (Plan week strip, spending calendar, date picker, budget month): ← button left, month in the pixel font centred, → button right. Arrows are thin, rose on soft rounded squares. | Built | Typecheck, tests |
| OF-28 | Selected options should look like buttons, not check marks | — | Choice buttons, segmented controls and the Priority toggle drop their ✓; the chosen one is a rose button sunk by its pressed edge | Built | Typecheck, tests |
| OF-29 | "I don't want the blue box when typing" | The browser drew its own blue focus box around text fields in the web build | `inputReset` in the theme turns the browser box off; fields keep their own rose focus border and caret | Built | Typecheck, web bundle |
| OF-30 | "I can't see the Save button" (name on You) | Name field and Save shared one row; on the web the field's built-in width pushed Save off-screen | The field takes the full width; Save and Cancel sit on their own row below | Built | Typecheck |
| OF-31 | "I'm not able to add a profile image" | The photo menu used `Alert.alert`, which does nothing in the web build. Delete/remove/"Got it?"/discard questions had the same problem | New in-app `ask()` pop-up (`ChoiceSheet`) replaces every `Alert.alert`; it looks the same on the phone app and the web | Built | Typecheck, tests, all three bundles |
| OF-32 | Task cheer: animation only, no background, gone after 3 s, no exit button | Cheer was a card on a dark backdrop with a Close button | Starty hops with a small speech bubble, no backdrop or card; touches pass through; disappears after 3 s | Built | Typecheck |
| OF-33 | "More options" should be a pop-up, not a new page | It opened `/tasks/new`, which is a full page in the web build | `NewTaskSheet` opens the full form in a sheet over Plan and asks before discarding; `/tasks/new` stays for Ask START's link | Built | Typecheck, tests |
| OF-06 | "Don't use the white font, I can't see them" | White text on wine, ink and rose fills | All text is dark; see `ACCESSIBILITY.md` | Fixed | BW; code search finds no white text |

## Business rules

No business rules changed in this round, nor in the responsive, Pocket Companion or owner-feedback rounds. `git diff 2d752c3` shows no changes in `src/database/`, the points, goal, budget and timer engines, or the idea rules.

Four rule changes still await the product owner's decision (see `BUSINESS_RULES.md`, marked "(changed)"):
1. Timer charges are excluded from the budget.
2. "I got it" deducts points only.
3. An idea bonus is reversed when the idea is deleted.
4. The timer charges once, on stop.

The UI only describes the current behaviour.
