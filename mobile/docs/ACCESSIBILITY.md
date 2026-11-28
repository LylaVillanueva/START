# Accessibility

WCAG 2.2 Level AA and Apple and Android platform guidance are used as **benchmarks** for this native app. This is **not** a claim of formal WCAG conformance.

Nothing below has been checked with VoiceOver, TalkBack or Dynamic Type on a real device yet. Items say how they were checked.

## No white text (owner feedback, 2026-11-28)

White text was hard for the owner to see, so none is used:
- **Primary buttons:** rose fill with ink text (4.9:1).
- **Selected chips, segments, days and tabs:** blush fill with wine text (6.1:1) and a 2 pt wine border, so the selection doesn't rely on colour alone.
- **Toasts:** a paper card with ink text and a wine border.
- **Running timer:** a light pink card with a wine border.
- **Your messages in Ask START:** blush bubbles with ink text.

The only white left is non-text: the iOS switch knob and the centre of the star logo.

## Artwork (Pocket Companion round)

- **No text on art.** Titles and Starty's lines sit on `paper` below the scene, so their contrast is the measured values below whatever the artwork is.
- **Hidden from screen readers.** Starty, scenes and portraits are all hidden. What Starty "says" is ordinary text inside the screen subtitle, read in order after the title.
- **Text size.** At ≥ 160 % text the scene band disappears and a small portrait sits beside the title, so the content starts higher.
- **Not colour alone.** Pixel progress has a filled block with a dark edge versus an outlined block, plus the numbers written out.
- **Motion.** Pose changes fade in for 180 ms. Under Reduce Motion there is no animation. Nothing loops.

## Colour contrast (measured with the WCAG relative-luminance formula)

| Foreground | On cream #FCF3EC | On paper #FFF8F3 | On blushSoft #FBE4E5 | Use |
|---|---|---|---|---|
| `ink` #4A1426 | 13.5 | 14.1 | 12.2 | Body text |
| `wine` #8A1838 | 8.5 | 8.8 | 7.6 | Emphasis, errors |
| `roseText` #B8325A | 5.3 | 5.5 | 4.8 | Links, pink text |
| `muted` #845C68 | 5.2 | 5.4 | 4.7 | Secondary text (darkened this round: UX-28) |
| `sage` #2F6B50 / `amber` #8F5400 | 5.7 / 5.6 | 6.0 / 5.8 | 5.2 / 5.0 | Budget states (always with ● ▲ ! and words) |
| `outline` #B07A86 | 3.2 | 3.3 | — | Control edges: inputs, checkboxes, chips (non-text, needs 3:1; UX-29) |
| `rose` #EC6B86 | 2.7 | 2.8 | — | **Decorative fills only** (rings, bars, sprites). Never text or a control's only edge. |

Text on filled controls:
- White on `roseStrong`: 4.9:1.
- White on `wine`: 9.3:1.
- Toast text on `ink`: 14.8 (white) and 11.4 (#F6DCE0).

Card borders (`line`) are decorative. A card is not a control, so it doesn't need 3:1.

## Text size

The system font scales with the phone's text size everywhere unless it's listed below. Caps exist only where fixed geometry would break, and each one has a readable fallback.

| Where | Cap | Why | Fallback |
|---|---|---|---|
| START wordmark (welcome), progress-ring % | 1.0× | Art sized to its graphic | Same information in text next to it or in the accessibility label |
| Week strip letters and day numbers | 1.2× | Seven fixed columns | The accessibility label gives the full date and task count. The task list below scales. |
| Calendar day numbers / notes | 1.3× / 1.2× | Seven fixed columns | **List by day** view, the default at ≥ 135 % text (UX-05) |
| Timer clock | 1.2× | Large figure already 28 pt | The text and accessibility label next to it scale |
| Tab labels | 1.3×, shrink to fit (min 75 %) | Five tabs share the width | "Ask" instead of "Ask START" on compact widths or at large text; the full name is in the accessibility label |
| Money point balance | 1.3×, **no shrinking** | Already 34 pt | The "pts" unit wraps under the number |
| Amount input / task reward | 1.4× | Already 34 pt / 14 pt figures | — |
| Figures | 1.5× | Fit columns | Become a list with right-aligned values on compact phones or at large text; at most an 80 % shrink |
| Segmented control | 1.5× | Fit columns | Labels wrap to two lines |
| Buttons, chips | 1.6× | Keeps buttons on one or two lines | — |
| Field labels | 1.8× | — | — |

Font scaling is never turned off (`allowFontScaling={false}` isn't used).

**Reflow at large text** (responsive round):
- Task rewards, purchase amounts and budget statuses move under their titles.
- Money figures become lists.
- The calendar shows dots and opens as a list.
- Trophies drop to one wide column.

These rules use the text size as well as the width (`RESPONSIVE_DESIGN.md`). They are unit-tested only; the browser can't simulate Dynamic Type.

## Touch targets

The minimum is 44 × 44 pt (`touch.min`).

Small visual elements get `hitSlop` to reach the minimum:
- 36 pt icon buttons
- the 32 pt priority chip
- links.

Raised this round (UX-12):
- the Done toggle
- name Save
- choice chips
- Ask START actions and suggestions
- the date sheet's "Today".

Android's 48 dp is reached by most, but not all, controls. Check this on a device.

## Screen readers (implemented in code; not yet tested with VoiceOver or TalkBack)

- **Roles and states.** Every `Pressable` has a role and label:
  - checkbox (task), with checked state
  - switch (toggles and the Priority chip)
  - radio and radiogroup (chips, segmented controls)
  - tab, with selected state
  - progressbar, with value
  - header for section titles.
- **Announcements.** Toasts and trophy unlocks are announced (`announceForAccessibility`). Ask START replies are announced (UX-18). Field errors use a polite live region.
- **Time to read.** With a screen reader on, toasts stay 10 s. Toasts with an action stay until dismissed (UX-04).
- **Modals.** The date sheet and the trophy celebration use `accessibilityViewIsModal`. The date sheet's scrim is a labelled "Close date picker" button.
- **Decorative art.** Sprites, the brand star and the calendar weekday row are hidden from screen readers. Photos in ideas have a label. A missing photo is announced as "The photo file couldn't be found on this phone".
- **Calendar days** with purchases read as "Saturday, November 28, today, 3 purchases, total spending ₱250.00".

## Motion

- All Reanimated animations check `useReducedMotion()` and are skipped when Reduce Motion is on: entering, layout, and progress ring and bar.
- The trophy modal uses no animation under Reduce Motion.
- Nothing loops.

## Not colour alone

| State | Cues besides colour |
|---|---|
| Budget | ● on track, ▲ close to limit, ! over, plus words |
| Priority | Thicker checkbox border, a "Priority" group heading, and "priority" in the label |
| Done | Check mark, strikethrough, and a "Done" group |
| Selected tab | Filled icon square and a top cap |
| Timer | "Timer running · LIVE" versus "Timer off · READY" |

## Known gaps

- VoiceOver and TalkBack reading order on Plan and Ask START: not tested.
- The largest accessibility text sizes on a 320-pt-wide phone: not tested.
- Android 48 dp targets: not all controls.
- Voice Control names: these match the visible labels in most places. Not tested.
- Dark mode: not designed.
