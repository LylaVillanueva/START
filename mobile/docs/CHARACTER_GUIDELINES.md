# Starty: character guidelines

**START: small steps, meaningful progress.** Starty is the companion who walks along with you, not a pet to look after.

> **Source.** The brief refers to an attached visual proposal. That image was not received in this session, so Starty was designed from the brief's written description. Compare it with the proposal and adjust the sprite rows in `src/components/starty/art.ts` if needed.
>
> **Status.** These are developer-drawn 24×24 pixel sprites: consistent and usable, but not a professional illustration set. "Asset production list" below says what an illustrator should replace.

## Identity

A small, round, cat-inspired explorer. Every pose has the same:

| Element | Pixels | Meaning |
|---|---|---|
| Rounded head with pointed ears and pink inner ears | Rows 1–12 | Approachable; small stature means small steps |
| Explorer goggles on the forehead, aqua lenses | Rows 5–7 | Curiosity; exploring possibilities |
| Rose scarf with a darker lower band and a tail | Rows 13–16 | Warmth and companionship |
| Gold star emblem on the chest | Rows 15–17 | Achievement and progress; it links to START's star |
| Tan backpack with straps | Sides, rows 15–20 | Carrying plans, ideas and goals |
| Friendly face (dot eyes with a highlight, small mouth, pink cheeks) | Rows 8–12 | Support without judgment |

**Palette:** `PIXEL_PALETTE` in `art.ts`. It reuses START's ink, rose, roseStrong, wine and blush, adding fur cream, goggle brown, lens aqua, backpack tan and star gold. These colours are decorative only and are never used for text.

## Expression library

All poses are composed from one base body plus small layers for the face, arms and prop (`startySprite(pose)`). A unit test checks that every pose:
- is 24×24
- uses only palette colours
- is different from every other pose
- shares the same feet, backpack base, ears and head outline.

| Pose | Changes from the base | Use |
|---|---|---|
| `neutral` | Open eyes, paws down | General presence; Points history empty state |
| `welcome` | Smile, right paw raised | Onboarding, the Ask START welcome, boot screen |
| `waving` | Happy ^ ^ eyes, paw raised | Title screen; the "Hi!" greeting (alternates with `welcome`); welcome back after 3+ days; You identity card |
| `happy` | Happy eyes and smile | All tasks done; a goal fully funded; Ask added a task |
| `celebrating` | Both paws up, open smile, sparkles | A task checked off ("Congratulations!" pop); a new trophy |
| `thinking` | Eyes glancing up, thought dots | Ask START replies and header |
| `reading` | Open book | Ideas when the capture box is empty; no search results |
| `writing` | Notebook and pencil | Ideas while typing; no tasks; no ideas |
| `organizing` | Clipboard with ticks | Plan |
| `wallet` | Wallet | Money; no purchases |
| `map` | Map with an X | Savings goals |
| `resting` | Closed eyes, "z" | Reserved for quiet states (not used yet) |
| `reassuring` | Soft eyes, gentle smile | Budget over plan; difficult moments |
| `explorer` | Goggles pulled down, paw raised, spark | You and Trophies |

## Where Starty appears

| Place | Size | Component |
|---|---|---|
| Top of Plan, Money, Ideas, You and Ask (welcome state) | In the scene, about 70–90 pt | `PocketHero` → `PocketBand` |
| Ask START once a conversation starts | 40 pt head portrait in the header, 32 pt beside each reply | `StartyAvatar` |
| Empty states (tasks, purchases, goals, ideas, search, day with no purchases, points) | 56–72 pt | `EmptyState starty=…` |
| Goal detail | 36 pt portrait plus one line | `StartySays` |
| Task done ("Congratulations!") | 96 pt, hops in a pop-up card with a Close button | `FeedbackHost` → `CheerPop` |
| Loading screen | In the Plan scene, waving with "Hi!" | `LoadingScreen` |
| Trophy celebration | 72 pt, beside the trophy | `FeedbackHost` |
| Trophies page, title screen, boot screen | In a scene | `PocketBand` |
| You identity card | 60 pt portrait | `StartyAvatar` |

Starty is never inside a form, a calendar cell, a list row or the tab bar (the You tab icon is a monochrome explorer head, `ICONS.explorer`).

## Voice

Starty's lines live in `src/features/companion/lines.ts` and are unit-tested.

- **Facts first.** Money lines state saved amounts in START's exact formats, for example "You have ₱350.00 left in your food budget this month." Encouragement never replaces a number.
- **No judgment.** After three or more days away: "Welcome back. Ready for a fresh start?" Nothing mentions missed days, streaks or unfinished tasks. A test checks this.
- **No pressure.** Starty never encourages buying, earning more or hurrying. A test checks for such phrases.
- **Errors are precise, not cute.** Failure messages come from the app, not from Starty. A failed purchase says "Your purchase wasn't saved. Your records haven't changed, and what you typed is still here." That is true because the save runs in a single database transaction.
- **Short.** One sentence, added to the screen's subtitle so it is read in order with the title.

## Rules

1. **Functionality wins.** Art never covers text or controls. Titles sit on a plain surface *below* the scene.
2. **Tap Starty to play; tap "Ask me" to ask.** Tapping Starty in a scene makes it hop, change expression and say a short friendly line (it never changes data). The "Ask me" button beside it, or the portrait at large text sizes, opens the Starty helper:
   - three questions about that screen, answered by the existing offline assistant from saved data
   - links to act on each answer, plus "Ask something else in Ask START"
   - it never changes data.

   The questions are in `features/companion/helper-questions.ts`, and a test checks that every one is understood. Apart from that button, Starty art is hidden from screen readers.
3. **Short, one-off motion.** Nothing loops. The movements are:
   - When a tab first opens, Starty waves and hops twice beside a "Hi!" bubble (2.6 s), then the "Ask me" tag returns. Starty is a separate layer over the scene (`sceneBackdrop` plus the sprite at `STARTY_AT`), and a test checks that the two together match the still scene.
   - When a task is checked, a "Congratulations!" card zooms in and Starty hops three times. It closes on tap or after 2.4 s (6 s with a screen reader). A new trophy shows its own celebration instead, so pop-ups never stack.
   - A 180 ms fade when a pose changes.

   Under Reduce Motion there is no hop, zoom or fade: Starty still waves and the text still appears.
4. **No new mechanics.** Scenes are metaphors (path = progress, chest = goals, garden = ideas, cottage = you, summit = ranks). Nothing can be bought, fed or collected.
5. **Scale in whole pixels where possible.** Prefer 48, 72 or 96 pt for the full sprite. Scenes scale with the width, up to 384 pt.

## Asset production list (to replace the developer sprites)

| Asset | Size | Notes |
|---|---|---|
| Starty, 14 poses | 24×24 grid, exported @1x/@2x/@3x or kept as code grids | Keep the silhouette, accessories and palette above |
| Starty head portrait | 20×15 crop | Used at 32–60 pt |
| Scenes: plan, money, ideas, ask, you, goals, trophies | 96×30 grid | Ground starts at row 23; leave columns 0–28 clear for Starty |
| Tab icons: wallet, star, explorer | 12×12, monochrome | Must read at 20 pt |
| Trophy art, 6 ranks | 12×12 (existing) | Could move toward explorer gear (compass, map, flag, crown) without changing ranks |

If you deliver PNGs, place them under `mobile/assets/characters/starty/` and `mobile/assets/environments/`, and swap `PixelSprite` for `Image` in `Starty.tsx` and `PocketHero.tsx`.

## Earlier vector version

An earlier, uncommitted vector illustration of the cat and world (`PocketHero.tsx`) was replaced, because the brief asks for pixel art and a consistent expression library. It is kept as `docs/archive/PocketHero-vector.tsx.txt` in case parts of it are wanted.
