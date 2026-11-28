# START design system

START's look comes from the original pink pixel design (the START title screen, the SUMMARY dashboard, the S M T W T F S week strip, the donut, and the four-point star). This document explains how that identity scales to the whole app. Tokens live in `src/theme/index.ts`; components live in `src/components/`.

## Layers (Pocket Companion direction)

- **Functional layer:** everything below. It always takes priority.
- **Expressive layer:** Starty and Pocket Life scenes (`src/components/starty/`, `PocketHero.tsx`).
  - Art never sits behind text, inside forms, in calendar cells, in list rows or in the tab bar.
  - Art is decorative and hidden from screen readers.
- **Rules and pose list:** `CHARACTER_GUIDELINES.md`.

## Principles

1. **Pixel is the accent, not the wallpaper.** Pixel type and sprites mark identity (titles, big numbers, icons, trophies). Long reading text uses the system font so it stays legible and scales with the phone's text size.
2. **Group what belongs together, and nothing more.** A card holds one group of related rows (today's tasks, recent purchases, a form section) under a small section label. Single elements (the *Log a purchase* button, the search field, a caption) are not wrapped in cards. The tinted card is reserved for the one thing that needs attention: *Up next*, a fully funded goal, or copying last month's budget. Shared structure keeps screens predictable; each feature still has its own composition (see below), so screens are not identical dashboards.
3. **Points ≠ pesos.** Points are always written `120 pts` and pesos `₱120.00`. They never share a format, and each number on Money carries a label saying what it is.
4. **State is never colour alone.** Completion, priority, budget status and selection each also have a shape, symbol or word.
5. **Supportive, not demanding.** Copy celebrates progress and reports facts neutrally. Nothing scolds, counts down or threatens loss.

## Colour

| Token | Hex | Use |
|---|---|---|
| `cream` | #FCF3EC | App background |
| `paper` | #FFF8F3 | Cards, sheets, the tab bar |
| `field` | #FCF3EC | Inputs inside cards (the page tone, so they read as places to type) |
| `line` / `lineStrong` | #F1D6D3 / #E7BDBE | Card borders, dividers, locked silhouettes. Decorative, so not used for control edges |
| `outline` | #B07A86 | Edges of controls: inputs, checkboxes, unselected chips and segments (3.2:1, WCAG 1.4.11) |
| `blushSoft` / `blush` | #FBE4E5 / #F6C5CA | Tinted highlight blocks, ring track, pixel text shadow |
| `rose` | #EC6B86 | Decorative fills only: rings, bars, sprites. **Never small text** (2.9:1) |
| `roseStrong` | #C73E62 | Primary buttons, selected chips/days (white text 4.9:1) |
| `roseText` | #B8325A | Pink text and links (5.3:1 on cream) |
| `wine` | #8A1838 | Strong emphasis, button edges, user chat bubbles, error text |
| `ink` | #4A1426 | Body text (13.5:1) |
| `muted` | #845C68 | Secondary text (5.2:1 on cream, 4.7:1 on blushSoft) |
| `sage` / `amber` | #2F6B50 / #8F5400 | Budget "on track" / "close to limit" (always with ● / ▲ and words) |

**Semantic roles.** Components choose a colour by meaning through `semantic` in `src/theme/index.ts`:
- background and surface
- text primary, secondary, emphasis and link
- border, control border and focus border
- primary action
- selected
- success, warning and error
- destructive
- reward
- progress
- achievement and locked.

Each role points to a palette colour above. The rules are in `VISUAL_IDENTITY.md`.

## Typography (revised after device feedback)

Two typefaces only:

| Style | Font | Use |
|---|---|---|
| `title` | Silkscreen (pixel) | One screen title per tab (PLAN, MONEY, ASK START, IDEAS, YOU) |
| pixel accents | Silkscreen | The START wordmark, avatar initials, week-strip letters — nothing else |
| everything else | System font (SF Pro on iPhone) | Headings, labels, buttons, chips, numbers, body text |

**Type roles** (`type` in `src/theme/index.ts`):

| Role | Use |
|---|---|
| `title` | Screen title (pixel) |
| `display` | Hero figure (34) |
| `metric` | Primary figure in a section (28, such as money left) |
| `heading`, `subheading` | Headings |
| `section`, `overline` | Small uppercase labels |
| `label` | Field and row labels |
| `body`, `bodyStrong` | Reading text |
| `caption` | Supporting text |
| `number` | Figures |
| `amount` | Peso amounts in rows: right-aligned, tabular |
| `points` | "+10 pts" |
| `button`, `buttonCompact` | Button labels |

Every number uses tabular figures.

Pixel type was hard to read at small sizes, so it no longer appears on labels, buttons, numbers or body text. Pixelify Sans was removed. Numbers use the system font with tabular figures.

## Surfaces (revised)

- **Page:** `cream`.
- **Cards:** `paper` (warm, one step lighter than the page) with a 1px `line` border and 16px corners, like the original design's cards. Every group of content sits in one card, under a small uppercase section label.
- **Inputs inside cards:** `field` (back to the page tone), so they read as places to type.
- **Tinted card (`blushSoft`):** only for the one thing that needs attention (Up next, fully funded goal, copy last month).
- **No stark white** surfaces. White appears only as text or icons on dark wine controls. Pink controls use dark wine text.

## Shape, depth and spacing

- **Focus:** inputs get a 2 px `roseStrong` border when focused, stronger than the resting `outline`.
- **Corners:** cards 16px, inputs and buttons 12px. Choice chips, search and suggestions are rounded pills. Calendar days are 40pt circles.
- **Depth:** a hard bottom edge (`borderBottomWidth` 3–4) instead of blurred shadows. Buttons "press down" by losing the edge and moving 3 px.
- **Spacing:** a 4-point scale (`xs 4 … xxxl 48`).
  - Screen gutters are 16 on compact phones, 20 on other phones and 32 on tablets.
  - Sections are 24 apart. Related rows inside a card are 8–12 apart; a label and its field are 8 apart.
  - The two-column gap is 24.
- **Touch targets:** 44 px minimum. Small icon buttons get `hitSlop` to make up the difference.

## Iconography and illustration

All icons are 12×12 pixel sprites (`src/components/pixel.tsx`), rendered as merged SVG rects, so START needs no icon library. Chevrons are generated by mirroring and transposing one sprite. Empty states each have their own small sprite (`illustrations.ts`): a checklist, receipt, jar, flag, notebook, magnifier and scroll, so no two features share an empty state.

`PocketHero.tsx` adds the proposal's pocket-world scene to the welcome screen and each of the five main tabs: lavender sky, pink blossom tree, cottage and flag, soft green hills, and START's goggle-wearing cat with star backpack and scarf. The artwork is an original scalable SVG drawn in the project, so it stays crisp on small phones and tablets without downloading image assets. The Ask screen uses the same character as its page header.

Trophies (`TrophyArt.tsx`) each have a distinct sprite and palette: a sprout, star, blocks, medal, comet and crown. Locked trophies show the same sprite as a silhouette, with the name and unlock threshold visible to invite curiosity.

## Components

| Component | File | Notes |
|---|---|---|
| `Button` | `Button.tsx` | `primary` (one per view), `secondary`, `quiet` (links), `danger` (destructive, always behind a confirmation) |
| `IconButton` | `Button.tsx` | Requires an accessible label |
| `TextField`, `AmountField`, `ChoiceGroup`, `ToggleRow`, `DateField`, `TimeField` | `fields.tsx` | Labels sit above fields; "Optional" is written out; errors use a ! mark plus text |
| `MonthCalendar`, `DatePickerSheet` | `MonthCalendar.tsx`, `fields.tsx` | Picking another day opens a bottom sheet: month grid with 40pt round days (selected = filled rose, today = rose outline), "Today" shortcut, Cancel / Choose. Also used by the spending calendar |
| `Card`, `Section`, `FormGroup`, `ScreenHeader` | `layout.tsx` | Every tab: same header (context line, pixel title, subtitle). Every group: section label + card |
| `ProgressRing`, `ProgressBar`, `PixelProgress`, `BrandStar` | `progress.tsx` | Plan uses `PixelProgress`: one block per task (up to 10), always with "X of Y tasks done · N%" written beside it |
| `PocketHero`, `PocketBand`, `PocketWorld` | `PocketHero.tsx` | Tab header: a scene band above the title; the band is replaced by a portrait at ≥ 160 % text |
| `Starty`, `StartyAvatar`, `StartySays` | `starty/Starty.tsx` | Character illustration, portrait, and portrait plus one line of text |
| `TabScreen`, `StackScreen`, `FormScreen`, `Columns`, `Section`, `Row`, `FigureGroup`, `EmptyState`, `LinkButton` | `layout.tsx` | Responsive containers and rows; full reference in `UI_COMPONENTS.md` |
| `FeedbackHost` | `FeedbackHost.tsx` | One toast at a time (announced to screen readers) plus the trophy celebration modal |

## Screen compositions

Each tab has its own layout:

- **Plan (actionable):** greeting → week strip → ring with plain-language progress → a single tinted *Up next* block with a direct "Mark done" → quick add → Priority / To do / collapsible Done → Coming up → social timer.
- **Money (organised):** one primary action ("Log a purchase") → budget remaining with one bar and only the categories that need a look → points with three labelled figures → featured goal → recent purchases.
- **Ask START (conversational):** a fixed header, a thread with reply facts and action links, suggestions that adapt to the person's data, and an input pinned to the bottom.
- **Ideas (personal):** a capture box first, then search, then ideas grouped by time. Photo ideas are image-led; text ideas get a journal margin rule. Nothing sits in a uniform card grid.
- **You (a record):** identity (tap the picture to add a profile photo) → journey figures → current rank → Feedback & accessibility → Social media timer settings → Your data → privacy note.

Forms use the pattern that fits the job: quick-add rows for one-field entry (tasks, ideas), modal screens for short structured forms (task, purchase, goal), a full-screen editor for writing (ideas), and inline expansion for settings (category limits).

## Money and points on screen

- Pesos are always written `₱1,234.50`, and points always `1,234.50 pts`. The two never share a format or a figure.
- On Money, the remaining budget comes first: the most common question is "can I afford this?" The point figures follow and are labelled with how they relate: *Available = free to use + set aside*.
- Anything that changes points shows the effect **before** saving, for example "Takes 120 pts: 300 → 180". It is confirmed again afterwards in a toast.
- Points are described as "not real money" wherever a balance appears (Money, task reward, goal detail).
- Budget state is always symbol + words + colour: ● on track, ▲ close to limit, ! over.

## Responsive behaviour

- Full rules: `RESPONSIVE_DESIGN.md`. Layout categories are compact, standard, large, medium and expanded. The decisions come from `layoutFor(width, fontScale)`.
- Checked in the browser at 320, 360, 375, 390, 414, 430, 600, 768 and 1024 px with no horizontal overflow. Native devices are still to be checked.
- Numbers aren't shrunk to force a layout. Figure groups become lists, row values move under titles, and the points balance wraps its unit. Where a figure does shrink to fit (the budget left, the month total, the timer), it stops at 75 %.
- Text inputs in rows get `minWidth: 0` so they never push a button off-screen. This prevents the purchase-form regression from an earlier round.
- Seven-column grids (week strip, calendar) cap text scaling. The calendar offers **List by day**, which is the default at ≥ 135 % text size.
- The app is portrait only.

## Interface states

| State | Treatment |
|---|---|
| Pressed | Buttons lose their bottom edge and move 3 px; rows dim to 60 % |
| Selected | Filled `roseStrong` with a ✓ (chips) or white text (segments, days) |
| Focused | 2 px `roseStrong` border |
| Disabled | 45 % opacity plus the `disabled` accessibility state |
| Loading | Spinner in the button; the button is disabled to prevent a second submit |
| Empty | Sprite, a title saying why it's empty, a body saying what to do, and an optional action |
| Success | Toast saying what happened and what it means for points or budget |
| Error (field) | ! mark + text under the field, polite live region |
| Error (form) | Scroll to top, warning haptic, toast listing each problem ("Not saved yet") |
| Error (operation) | Warning toast with the reason; the user's input is kept |
| Unavailable | "This task isn't here anymore", with a way back |

## Motion and feedback

| Moment | Motion | Haptic |
|---|---|---|
| Task completed | Row slides into Done (`LinearTransition` 220 ms), ring fills, toast | success |
| Purchase / goal / idea saved | Toast with the points effect | success |
| Points set aside crosses 25/50/75/100% | Toast with the milestone | success |
| Trophy unlocked | Zoom-in modal (the only modal celebration) | success |
| Timer start / stop | State block switches colour, toast | tap / firm |
| Tab change, selection | — | tap |

Toasts last 3.2 s (5.2 s with an action). With a screen reader on, they last 10 s, and toasts with an action stay until dismissed.

There are no looping animations and no confetti. All Reanimated animations check `useReducedMotion()` and are skipped when the system setting is on. Haptics can be turned off in You.

## Microcopy

- Say what happened and what it means: *"Saved · ₱120.00 — 120 pts came off your points."*
- Prefer the person's words: *"set aside"* not *"allocate"*, *"take back"* not *"withdraw"*, *"Paid with"* not *"Payment method"*.
- Destructive, financial and privacy copy is plain and complete. It states exactly what changes, including point reversals.
- Empty states explain why the space is empty, what to do, and why it helps.

## Accessibility checklist

- Every pressable has a role and label. Checkboxes, switches, radios, tabs and progress bars expose their state and value.
- Toasts and trophy unlocks are announced (`announceForAccessibility`).
- Budget status uses symbol + words + colour. Priority uses a thicker border plus the "Priority" label. Done uses a check plus strikethrough.
- Inputs show their purpose in a visible label, and errors are linked as accessibility hints.
- Safe areas are respected on every screen, and forms keep their save button above the keyboard.

Still to review on real devices: TalkBack and VoiceOver order on Plan and Ask START, the largest font scale on small screens, and a dark theme (not designed yet).
