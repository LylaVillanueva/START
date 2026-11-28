# Visual identity

**Plan your day. Make progress. Earn points. Spend consciously. Save ideas. Work toward meaningful goals.**

START combines a planner, a points system, a budget tracker, an idea journal, savings goals and a guide. The identity has to make those feel like one product and show how they connect, while keeping virtual points clearly separate from real pesos.

## Pocket Companion × Pocket Life (current direction)

START now has two layers:
- **Functional layer:** lists, forms, numbers, navigation and settings. Plain surfaces, the system font, measured contrast. Unchanged in principle.
- **Expressive layer:** Starty, the companion (`CHARACTER_GUIDELINES.md`), and small Pocket Life scenes, all in one pixel palette.

**The rule:** whenever art and function conflict, function wins.

Placement:
- Scenes sit in a band *above* each tab title, never behind text.
- The band is capped (about 96–120 pt tall; smaller on Ask and on compact phones) and is replaced by a small portrait at very large text sizes.
- Financial forms, calendars and list rows carry no artwork.

| Scene | Metaphor | Feature |
|---|---|---|
| Path to a flag | Daily progress toward a milestone | Plan |
| Treasure chest | What you keep and spend | Money |
| Garden of sprouts and flowers | Ideas growing | Ideas |
| Signpost and stars | Asking for directions | Ask START |
| Cottage | Your personal space | You |
| Summit flag | Lifetime ranks | Trophies |

Tab icons:
- Plan: a checklist.
- Money: a wallet (pesos are real, so not a coin or a star).
- Ask START: the star.
- Ideas: a light bulb.
- You: Starty's explorer head.

Every tab keeps its text label.

## Three characters, one look

| Character | What it means for the interface | Where it shows |
|---|---|---|
| **Companion:** approachable, personal | Warm cream page instead of white. Greeting by name. Supportive copy that never scolds. Rounded 16 pt cards. | Plan greeting; Ask START welcome; empty states with their own small sprites |
| **Organiser:** structured, dependable | One header pattern on every tab. Small uppercase section labels over cards. One gutter and column edge per screen. System font for everything people read. Tabular figures. | Every list, form and money figure |
| **Progress system:** rewarding, collectible | The pixel layer: tab titles, sprites, trophy art, the progress ring, buttons with a hard "key" edge that press down | Titles, ring, trophies, rewards, toasts |

The pixel style is START's signature, not a theme over everything. It marks identity and achievement (titles, the wordmark, icons, trophies, the pressed-key buttons). It never carries reading text, form labels or money values.

## Visual language audit (this round)

| Element | Keep | Refined |
|---|---|---|
| Silkscreen titles with a blush shadow | Yes. Recognisable at a glance. | — |
| 12×12 pixel icon sprites | Yes. Consistent grid, no icon library. | Tab labels always shown with icons, so icons don't need to be guessed |
| Trophy sprites (sprout → crown) | Yes. Each rank is distinct. | The grid adapts to width; locked ones keep their silhouette and threshold |
| Hard bottom edge on buttons | Yes. The tactile "key" ties actions to the game layer. | The main action on tablets no longer stretches across the window |
| Rose accent | Yes | Used for one primary action, the current selection, progress and rewards. White on a rose fill was replaced with `roseStrong` where it carries meaning (the points-history "+"). |
| Cards around every group | Partly | Cards hold related rows only. Figures, the timer, the search field and captions aren't boxed. Figure lists use a recessed field tone, not another card. |
| Big numbers forced onto one line by shrinking | **No** | Values now wrap the unit or reflow into a list. Numbers aren't shrunk below 75 %, and the points balance never shrinks. |
| Full-width phone layout on tablets | **No** | Content column capped at 640, or two columns at 840 or wider |

## Colour roles

There is one palette (`colors`) and one set of meanings (`semantic`), both in `src/theme/index.ts`. Screens choose colours by meaning:

| Meaning | Token | Rule |
|---|---|---|
| Background / surface / field | `cream` / `paper` / `field` | No stark white. White is only text on filled controls. |
| Primary action, selection, focus | `roseStrong` | One primary button per view |
| Links, rewards (+pts) | `roseText` | Always with "+" and "pts" |
| Most important figure, errors, destructive actions | `wine` | Always with words; destructive actions are confirmed |
| Progress fills, decorative sprites | `rose`, `blush` | Never text, never a control's only edge |
| Budget health | `sage` ● / `amber` ▲ / `wine` ! | Symbol and words as well as colour |
| Locked trophies | `muted` silhouette | Plus a lock icon and the threshold in words |

**Balance.** The page and surfaces dominate. Ink text and pink labels support. `roseStrong` is the accent and appears roughly once per screen, as the primary action or the current selection. This follows the 60-30-10 idea that Figma's FAQ describes, but as a guide, not an enforced ratio. Contrast always takes priority: measured values are in `ACCESSIBILITY.md`.

## Intended feel per area

These are design intentions to evaluate with people, not proven effects of particular colours.

| Area | Intended feel | How the design aims for it |
|---|---|---|
| Plan | Focused, approachable | One *Up next* tinted card; everything else is calm rows. The ring states counts in words. |
| Money | Trustworthy, organised | Remaining budget first. Every number labelled. Pesos and points never share a format. Right-aligned tabular amounts. |
| Ideas | Personal, comfortable | A capture box first. No boxes inside the editor. Photos at their natural 4:3 frame. The daily bonus is a caption, not the headline. |
| Ask START | Welcoming | The star mark, a greeting from saved data, suggested questions. Facts are shown as labelled values, not hidden in prose. |
| Trophies | Rewarding | Distinct art per rank, a celebration modal only for a new rank, history kept |
| You / settings | Dependable | Personal progress first, then a plain "Settings" heading, native switches, grouped by what each setting affects |

## How features connect

Each relationship is stated where the user meets it, instead of in a diagram:

- **Task → points:** "+10 pts" sits on the task row. The toast confirms it; the Plan header shows today's earnings and the available balance.
- **Idea → points:** the bonus line under the capture box says how many bonuses are left today.
- **Purchase → budget and points:** the purchase form previews "Takes 120 pts: 300 → 180" right above Save. Rows show "−120 pts" or "budget only".
- **Points → goals:** "Available = free to use + set aside".
- **Points → trophies:** "Ranks come from points you've earned, so spending never takes one away."
- **Ask START:** answers questions about all of the above, from saved data only.
