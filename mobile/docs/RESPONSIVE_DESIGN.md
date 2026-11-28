# Responsive design

START uses one React Native codebase with no responsive-layout library. Layouts are built mobile-first with Flexbox, content-sized components, safe-area insets and `useWindowDimensions()`.

Layout decisions sit in one pure function, `layoutFor(width, fontScale)` in `src/theme/breakpoints.ts`. Components read it through `useResponsiveLayout()` in `src/lib/useResponsiveLayout.ts`, which updates whenever the window or the text size changes. Nothing is measured once and kept, nothing checks the device model, and nothing scales the whole interface. The function is unit-tested in `tests/responsive.test.ts`.

## Layout categories

These categories are based on logical width (pt or dp), not on physical resolution. They are START's own categories, not a universal standard.

| Category | Width | Gutter | Content width | Typical devices |
|---|---:|---:|---|---|
| Compact | 320–359 | 16 | Full | iPhone SE (1st gen), small Android |
| Standard | 360–399 | 20 | Full | iPhone 13 mini to 16, most Android |
| Large | 400–599 | 20 | Full | Plus and Pro Max, large Android |
| Medium | 600–839 | 32 | One column, max 640 | iPad portrait, unfolded foldables, split view |
| Expanded | 840+ | 32 | Two columns, max 1040 | iPad 12.9" portrait, desktop web |

`app.json` locks START to portrait, and `supportsTablet` is on. So the medium and expanded layouts are used on iPads in portrait and on the web. Landscape isn't supported; see the decision RD-24 in `UX_AUDIT.md`.

### Text size counts as width

At 130 % text, a 390-pt phone has the room of a 300-pt one. Several decisions therefore use an "effective width", which is the content width divided by `fontScale`:

| Decision | Rule | Where it applies |
|---|---|---|
| `stackRowDetails` | effective width < 330 | Points, amounts and budget status move under the title, instead of squeezing it from the right |
| `stackFigures` | effective width < 330 | A group of 2–3 numbers becomes a list with right-aligned values, instead of side-by-side columns |
| `calendarDotsOnly` | cells narrower than 40 pt, or text ≥ 130 % | Calendar days show a dot. The amount is in the day's details and the spoken label. |
| List by day default | text ≥ 135 % | Spending opens as a list, not a grid |
| `trophyColumns` | content width ÷ (130 pt × text scale) | 1 to 5 columns, rounded down so rows are even (6 trophies show as 3 + 3) |
| Short tab label | compact, or effective window < 360 | "Ask" is shown on the tab; screen readers still hear "Ask START" |

Resulting widths at default text size:

| Width | Content | Row details | Figures | Calendar | Trophy columns |
|---:|---:|---|---|---|---:|
| 320 | 288 | Stacked | List | Dots | 2 |
| 360 | 320 | Stacked | List | Amounts | 2 |
| 375 | 335 | Inline | Columns | Amounts | 2 |
| 390 | 350 | Inline | Columns | Amounts | 2 |
| 414 | 374 | Inline | Columns | Amounts | 2 |
| 430 | 390 | Inline | Columns | Amounts | 3 |
| 600 | 536 | Inline | Columns | Amounts | 3 (4 fit; 3 keeps rows even) |
| 768 | 640 | Inline | Columns | Amounts | 3 |
| 1024 | 960 (2 columns) | Inline | Columns | Amounts | 3 (5 fit; 3 keeps rows even) |

## Shared layout primitives (`src/components/layout.tsx`)

- **`TabScreen`, `StackScreen`, `FormScreen`:** these give every screen the same gutter, safe-area padding and maximum content width. Content is centred, so phones look exactly as before and tablets don't stretch. `StackScreen` replaced six hand-made scroll views, each with its own padding.
- **`Columns`:** on expanded windows, places two groups of sections side by side (3 : 2). On phones the groups simply follow each other in the original order, so reading order and screen-reader order don't change.
- **`FigureGroup`:** shows labelled numbers as columns or as a list (see `stackFigures`).
- **`Row`:** titles and subtitles wrap to three lines. A trailing value is capped at 45 % of the row, or moves under the title.
- **Virtualised lists** (Points history) can't sit in a centred column. They use `listPadding = max(gutter, (width − max) / 2)` to centre themselves instead.
- **Keyboard:** `FormScreen` measures where it starts on screen and uses that as `keyboardVerticalOffset`. This replaced a fixed 90 pt in four places, so pushed screens and modal sheets get the right offset (UX-22). It also lets you dismiss the keyboard by dragging.

## Per-screen behaviour

| Screen | Compact | Phone | Medium | Expanded |
|---|---|---|---|---|
| Plan | 68 pt ring; reward under task titles | 84 pt ring | One column, max 640 | Day, Up next and tasks on the left; Coming up and the timer on the right |
| Money | Points as a list; amounts under purchase titles; balance unit wraps instead of shrinking | Three figures side by side | "Log a purchase" is left-aligned (min 320) instead of full width | Budget and points on the left; goal, recent purchases and settings on the right |
| Log a purchase | Footer Save pinned above keyboard | Same | Form and footer capped at 640 | Same |
| Spending | Calendar dots with a legend | Short amounts in cells | Max 640 | Calendar and month total on the left; selected day on the right |
| Goals, goal detail | Figures as a list; 80 pt ring | 100 pt ring | Max 640 | Max 1040 |
| Ideas | Photos fill the width at 4:3 | Same | Max 640 (journal reading width) | Max 1040 |
| Ask START | Suggestions stacked; 30 pt star | Suggestions wrap in rows | Conversation in a 680 pt column | Same |
| Trophies | 2 columns; 1 wide column at large text | 2–3 | 3 | 3 |
| You | Figures as a list | Columns | Max 640 | Profile and progress on the left; settings on the right |
| Tab bar | "Ask" label | "Ask START" | Items within 640 | Items within 1040 |
| Toast | Full width minus 16 | Same | Max 520, centred | Same; raised above the Ask input bar on every size |

## Artwork (Pocket Companion round)

| Condition | Scene band | Starty elsewhere |
|---|---|---|
| Compact (< 360) | Art max 300 pt wide (≈ 94 pt tall); Ask 190 pt | Empty-state Starty 56 pt |
| Standard / large | Art max 384 pt (≈ 120 pt tall); Ask 230 pt | 56–72 pt |
| Medium / expanded | Same cap, centred; grass extends to the edges | Same |
| Text ≥ 160 % | Band hidden; 44 pt portrait beside the title | Unchanged |
| Ask START after the first question | Band replaced by a 40 pt portrait header | 32 pt portrait beside replies |

## What isn't done

- Landscape and foldable postures (decision RD-24).
- A dedicated tablet list-and-detail navigation. Wider windows get two columns of the same sections, not a new navigation model.
- Large text can't be tested in the browser, because React Native Web always reports `fontScale` = 1. Every text-size rule above is checked by unit tests only, until it is tried on a phone (`DEVICE_TESTING.md`).
