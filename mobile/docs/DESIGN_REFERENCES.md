# Design references and how they were used

## Pocket Companion × Pocket Life proposal

The brief refers to an attached visual design proposal. **The image was not received in this session.** Starty and the scenes were designed from the brief's text: a cat-inspired explorer with goggles, backpack, scarf and star; a cottage, garden, path, clouds, stars and flags. An earlier vector take on the same idea is archived in `docs/archive/`. Compare with the proposal and adjust as needed (`CHARACTER_GUIDELINES.md`).

## What was actually consulted

| Reference | Access | How it's used |
|---|---|---|
| Saasfactor, *Responsive Design for Mobile Apps*: https://www.saasfactor.co/blogs/responsive-design-for-mobile-app | **Read** (fetched 2026-11-28) | Layout categories, effective-width rules, aspect-ratio images (`RESPONSIVE_DESIGN.md`). Its case-study figures are the agency's own claims and weren't used. |
| DesignRush, *App Color Schemes and Design Principles*: https://www.designrush.com/best-designs/apps/trends/app-colors | **Read** (fetched 2026-11-28) | Brand consistency, colour roles and semantic states (`VISUAL_IDENTITY.md`). The page gives no contrast ratio, so START uses WCAG's. |
| Figma, *UI Design Best Practices: Seven Principles*: https://www.figma.com/resource-library/ui-design-principles/ | **Read** (fetched 2026-11-28; the page was long and the end was cut off, but all seven principles and the FAQ were in the part read) | The seven principles below; the 60-30-10 balance idea used as a guide |
| ProCreator, *Mobile App Design Best Practices and Examples*: https://procreator.design/blog/mobile-app-design-everything-to-know/ | **Read** (fetched 2026-11-28) | Its 17 practices are mapped to START below |
| ISO 9241-210:2019 (Human-centred design): https://www.iso.org/standard/77520.html | **Not accessible.** ISO's site refused automated access (HTTP 403), and the standard is paid. | The process activities as described in the project brief, in `HUMAN_CENTRED_DESIGN.md` |
| ISO 9241-110:2020 (Interaction principles): https://www.iso.org/standard/75258.html | **Not accessible** (403, paid) | The seven principles as named and described in the brief. They're the "Principle" column in `UX_AUDIT.md`. |
| ISO 9241-11:2018 (Usability definitions): https://www.iso.org/standard/63500.html | **Not accessible** (403, paid) | Effectiveness, efficiency and satisfaction, as described in the brief (`USABILITY_REQUIREMENTS.md`) |
| ISO 9241-112:2025 (Presentation of information): https://www.iso.org/standard/87518.html | **Not accessible** (403, paid) | Only the brief's description |
| ISO 9241-115:2024 (Conceptual, interaction, UI and navigation design): https://www.iso.org/standard/80773.html | **Not accessible** (403, paid) | Only the brief's description |
| Apple Human Interface Guidelines, Material Design 3 | Not fetched this round; general knowledge | 44 pt / 48 dp touch targets, bottom tab bar, edge-swipe back, modal sheets |
| WCAG 2.2 | Not fetched this round; general knowledge of the success criteria | 1.4.3 and 1.4.11 contrast (measured), 1.4.4 resize text, 2.2.1 timing, 2.5.8 target size, 4.1.2 name/role/value |
| Nielsen's 10 usability heuristics | General knowledge | N1 to N10 in `UX_AUDIT.md` |

**Limitation:** none of the ISO standards was read in full or in abstract. START makes **no claim** of ISO conformance, ISO certification or formal WCAG conformance.

The ISO names in the docs mark which principle, as described in the brief, a decision was meant to serve. They don't certify that the standard is met. If the standards become available, re-check the audit against their actual text.

## Responsive and visual references → START

| Reference principle | START application | Verification |
|---|---|---|
| Fluid layouts, flexible grids (Saasfactor) | Flexbox columns; content capped at 640 and centred; two columns at ≥ 840 | Browser at 9 widths: 0 overflow |
| Breakpoints from real widths (Saasfactor; Android window size classes) | Compact 320, standard 360, large 400, medium 600, expanded 840 (`breakpoints.ts`) | Unit tests |
| Component-level responsiveness (Saasfactor) | `TaskRow`, `ExpenseRow`, `BudgetMeter`, `Row` and `FigureGroup` each reflow on their own | Browser at 320/360; unit tests |
| Spacing scales with the viewport (Saasfactor) | 16 / 20 / 32 gutters | Screenshots |
| Responsive typography; text at 200 % (Saasfactor, WCAG 1.4.4) | System font scales. Effective-width rules stack details at large text. The balance never shrinks. | Unit tests; **device pending** |
| Aspect ratio on every image (Saasfactor) | `IdeaPhoto` at 4:3 with reserved space | Code review; browser |
| Touch targets 44 pt / 48 dp, 8 dp apart (Saasfactor, Figma) | 44 pt minimum with hit slop | Code review; device pending |
| Brand consistency (DesignRush) | One palette and a `semantic` role map; the same header on every tab | Cross-screen review |
| Semantic states, don't swap meanings (DesignRush) | Wine for error and destructive, sage ● / amber ▲ / wine ! for budget, rose for reward and selection | `VISUAL_IDENTITY.md` |
| Accent used sparingly (DesignRush, Figma 60-30-10) | One `roseStrong` primary action per view | Screenshot review |
| Hierarchy (Figma) | Budget left first on Money; *Up next* tinted card on Plan; one pixel title per tab | Screenshots; timed tasks pending |
| Progressive disclosure (Figma) | Quick add → full task form; "Add a note" on purchases; Done list collapsed; Ask suggestions first | Browser walkthrough |
| Consistency (Figma) | Shared `StackScreen` / `FormScreen`; `type.amount` and `type.points` roles; formatters tested | Unit tests; review |
| Contrast (Figma) | Primary filled vs. secondary blush vs. quiet text; destructive actions confirmed | Calculated ratios (`ACCESSIBILITY.md`) |
| Proximity (Figma) | Reward on the task row; points preview right above Save; status next to its category | Screenshots |
| Alignment (Figma) | One column edge per screen; right-aligned tabular amounts | Screenshots |
| Test with real users (all three) | Protocol in `DEVICE_TESTING.md` | **Not done** |

## ProCreator practices → START

| Practice (paraphrased) | Where it shows up in START |
|---|---|
| Use visuals to convey importance | One primary button per view. Hero figures for points and budget. The *Up next* tinted card. |
| Minimise user input | Quick add (one field). Remembered category and payment method. Date and time default to now. Reward presets. |
| Design feedback states | Toasts after every save. Loading buttons. Empty states with a next step. Inline errors and the "Not saved yet" summary (UX-03). |
| Touch target size | 44 pt minimum, with hit slop (UX-12) |
| Readable text | System font for all reading. The pixel font only for titles. Scaling caps limited, with fallbacks (`ACCESSIBILITY.md`). |
| Avoid jargon | "Set aside", "take back", "Paid with", "Free to use" |
| Use white space effectively | Section label over a card, 24 px between sections, 20 px gutters |
| Design for offline | Fully local SQLite; no network code |
| Thumb zone | Bottom tabs; pinned Save; full-width primary actions |
| Accessibility from the start | Roles, labels, states, announcements, reduced motion, contrast tokens |
| Content chunking | Plan: Your day → Up next → Today's tasks → Coming up → Timer. Forms split into labelled groups. |
| Micro-interactions | Pressed buttons move down 3 px. The ring fills. Tasks slide into Done. Haptics (optional). |
| Use animation sparingly | ≤ 360 ms, nothing loops, skipped under Reduce Motion |
| App layout design | A shared header and section structure. Each feature has its own composition (`DESIGN_SYSTEM.md`). |
| Adapt patterns for iOS and Android | Native switches, modal presentation, edge-swipe back, Android back button |
| Optimise content | Photos are saved at 70 % JPEG quality with location data (EXIF) removed. They aren't resized yet, which is a possible improvement. Icons are small SVG sprites instead of an icon library. |
| Devices and orientations | Checked at 320 to 430 px in the browser. Portrait only (`app.json`); landscape isn't supported. |
