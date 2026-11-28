# UI components

Shared components live in `src/components/`; feature components live in `src/features/*/`. Tokens are in `src/theme/` and are described in `DESIGN_SYSTEM.md`. Responsive rules are in `RESPONSIVE_DESIGN.md`.

START has no separate `ui/` component library. The existing components already cover each role, and a parallel set would duplicate them.

## Screens

### `TabScreen` (`layout.tsx`)
- **Purpose:** the body of each of the five tabs: a header (context line, pixel title, subtitle, optional trailing control) followed by sections.
- **Responsive:** gutter of 16, 20 or 32. Centred column, max 640 (or 1040 for two columns). Respects safe-area insets, including landscape side insets.
- **Accessibility:** the title has the header role. Reading order follows the code order.
- **Don't use it for:** pushed screens (use `StackScreen`) or forms (use `FormScreen`).

### `StackScreen`
- **Purpose:** the scrolling body of pushed screens that aren't forms: Spending, Goals, Trophies, Backup.
- **Variants:** `gap` (default 24).
- **Don't use it for:** long lists that need virtualising. Use `SectionList` or `FlatList` with `layout.listPadding`, as Points history does.

### `FormScreen`
- **Purpose:** any screen where people type: task, purchase, goal, budget, goal detail and the idea editor.
- **Variants:** `footer` (pinned action bar), `gap`, `background` (the idea editor uses `paper`), `scrollRef`.
- **Responsive:** measures its own position on screen to set the keyboard offset. The footer stays above the keyboard. Content and footer share the column width.
- **States:** shows invalid-save feedback when the form scrolls `scrollRef` to the top.
- **Content limits:** keep Save in the footer. Don't add fixed heights.

### `Columns`
- **Purpose:** two groups of sections side by side on expanded windows.
- **Rule:** `main` and `side` must already read correctly one after the other, because that's how phones show them.
- **Don't use it for:** splitting a single section.

## Companion (expressive layer)

### `PocketHero` / `PocketBand` / `PocketWorld` (`PocketHero.tsx`)
- **Purpose:** the top of each tab: a Pocket Life scene with Starty, then the kicker, pixel title and subtitle on a plain surface.
- **Props:** `scene` (plan, money, ideas, ask, you, goals, trophies), `pose`, `compact` (smaller art, for Ask).
- **Responsive:** the art scales with the width, up to 384 pt (300 on compact phones, 190–230 when `compact`). Grass strips extend the ground to the band edges. At ≥ 160 % text the band is replaced by a 44 pt portrait beside the title.
- **Accessibility:** art is hidden from screen readers; the title has the header role; the subtitle is ordinary text.
- **Don't:** put text, buttons or numbers on the band.

### `Starty` / `StartyAvatar` / `StartySays` (`starty/Starty.tsx`)
- **Purpose:** full character (empty states, celebration), head portrait (Ask replies, You), or a portrait with one sentence (goal detail).
- **Sizes:** full 48–96; portrait 32–60.
- **Motion:** a 180 ms fade on a pose change, none under Reduce Motion.
- **Content:** lines come from `features/companion/lines.ts`, never written inline, so the voice rules are tested.

### `PixelProgress` (`progress.tsx`)
- One block per counted item, up to 10; above that, each block is a share. Done blocks are filled with a darker bottom edge; open blocks are outlined (`outline`, ≥ 3:1).
- Has the progress-bar role with a value. The caller must also write the numbers as text.

## Grouping

### `Section` / `Card` / `FormGroup`
- **Purpose:** a small uppercase label (with an optional link action) over a card of related rows.
- **Variants:** `bare` (the children bring their own container), `flush` (rows touch the card edges), `tint` (Card only: the one thing that needs attention on a screen).
- **Don't use it for:** a single button, a caption or a search field.

### `Row`
- **Purpose:** a tappable or static list row: title, subtitle, leading and trailing content.
- **Responsive:** the title and subtitle wrap to three lines. The trailing value is at most 45 % of the row, or moves under the title on compact phones and at large text.
- **Accessibility:** button role when tappable; `accessibilityLabel` overrides the title.

### `FigureGroup` / `Figure`
- **Purpose:** two or three labelled numbers that must be told apart, such as points free, set aside and all-time.
- **Responsive:** side-by-side columns, or a list with the label on the left and the value right-aligned (compact phones, large text). Values never shrink below 80 %.
- **Accessibility:** each figure is read as "label: value. caption".
- **Content limits:** short labels of one to three words. The caption explains the number, for example "for goals".

### `EmptyState`
- **Purpose:** explain why a space is empty, what to do, and why it helps.
- **Variants:** `compact`, `starty` (a pose; preferred), `sprite` (older small art), `action`.
- **Responsive:** body text is capped at 420 pt so lines stay readable on tablets.

## Controls

### `Button` / `IconButton` (`Button.tsx`)
- **Variants:** `primary` (one per view), `secondary`, `quiet` (link-like), `danger` (always behind a confirmation). `compact` gives 44 pt height.
- **States:** pressed (loses its edge and moves 3 pt), disabled (45 % opacity plus the disabled state), loading (spinner, busy state, no second submit).
- **Accessibility:** the label is the visible title; `IconButton` requires `label`. Hit slop brings small icons up to 44 pt.

### `TextField`, `AmountField`, `ChoiceGroup`, `Segmented`, `ToggleRow`, `DateField`, `TimeField` (`fields.tsx`)
- **Labels:** above the field; "Optional" is written out.
- **Errors:** ! plus text under the field, announced politely.
- **Focus:** 2 pt `roseStrong` border.
- **Responsive:** chips wrap. Segment labels wrap to two lines instead of truncating ("Pick a date" at 320). Inputs in rows have `minWidth: 0`.
- **Keyboards:** amounts use a decimal pad; quick add uses "done"; Ask uses "send".

### `MonthCalendar`
- **Purpose:** the date picker sheet and the spending calendar.
- **Responsive:** seven equal flex columns. A day shows a short amount when cells are at least 40 pt wide; otherwise a dot, and the screen adds a legend.
- **Accessibility:** each day is labelled, for example "Saturday, November 28, today, 3 purchases, total spending ₱250.00". The month change is announced. The weekday header is hidden from screen readers (each day already says its weekday).

## Feature components

| Component | Where | Responsive behaviour |
|---|---|---|
| `TaskRow` | `features/plan/components.tsx` | 44 pt checkbox. Title wraps to six lines. Reward on the right, or under the title. Time on its own line; the first line of the description up to two lines. |
| `QuickAdd` | same | One field plus Priority and + buttons. "Add with time, details or points ›" reveals the full form (progressive disclosure). |
| `WeekStrip` | same | Seven flex columns. Text capped at 1.2×; the full date is in the accessibility label. |
| `ExpenseRow` | `features/money/components.tsx` | The description and the category line wrap to two lines each. Amount and points are right-aligned tabular, or sit under the title. |
| `BudgetMeter` | same | Category name and status on one line, or status underneath. Bar plus symbol plus words. |
| `SocialTimer` | `features/timer/SocialTimer.tsx` | Words and colour for state ("Timer running · LIVE"). The clock shrinks at most to 75 % for long sessions. |
| `IdeaPhoto` | `features/ideas/IdeaPhoto.tsx` | Fills the width at 4:3 with `cover`. Space is reserved before loading, so nothing jumps. Missing file: a dashed frame reading "Photo not found on this phone". |
| `TrophyArt` | `components/TrophyArt.tsx` | Pixel SVG. A crisp silhouette for locked trophies. Hidden from screen readers; the card says the name and status. |
| `FeedbackHost` | `components/FeedbackHost.tsx` | Toast max width 520, centred, raised above the Ask input bar. Screen-reader timing as in `ACCESSIBILITY.md`. |
