import { Platform, type TextStyle } from "react-native";

/**
 * START design tokens. See docs/DESIGN_SYSTEM.md for usage rules.
 *
 * Surfaces (one rule, no stark white):
 *   cream  = the page
 *   paper  = cards, sheets, tab bar (warm, a step lighter than the page, always with a `line` border)
 *   field  = text inputs that sit inside a card (back to the page tone, so they read as "fill me in")
 * NO WHITE TEXT (owner feedback, 2026-11-28: white text is hard to see). Filled controls use dark text:
 *   primary button = rose fill + ink text (4.9:1); selected chip/segment/day/tab = blush fill + wine text and a wine border (6.1:1).
 *
 * Contrast (measured, on cream / paper / blushSoft): ink 13.5 / 14.1 / 12.2, wine 8.5 / 8.8 / 7.6,
 * roseText 5.3 / 5.5 / 4.8, muted 5.2 / 5.4 / 4.7, outline 3.2 / 3.3 (non-text), white on wine 8.5.
 * `rose` and `blush` are decorative fills only — never use them for small text.
 */
export const colors = {
  cream: "#FCF3EC",
  paper: "#FFF8F3",
  field: "#FCF3EC",
  line: "#F1D6D3",
  lineStrong: "#E7BDBE",
  blushSoft: "#FBE4E5",
  blush: "#F6C5CA",
  rose: "#EC6B86",
  roseStrong: "#C73E62",
  roseText: "#B8325A",
  wine: "#8A1838",
  ink: "#4A1426",
  muted: "#845C68",
  /** Edges of controls people type in or tick (inputs, checkboxes, unselected chips): ≥ 3:1 (WCAG 1.4.11). */
  outline: "#B07A86",
  white: "#FFFFFF",
  sage: "#2F6B50",
  sageSoft: "#E1EFE6",
  amber: "#8F5400",
  amberSoft: "#FBEBD3",
  scrim: "rgba(74, 20, 38, 0.38)",
} as const;

/**
 * Semantic roles: components pick a colour by what it means, not by its name.
 * Every role maps to a palette colour above, so there is still one source of truth.
 * Rules (docs/VISUAL_IDENTITY.md):
 *  - Rose is START's accent: primary action, current selection, progress, rewards. Use it sparingly.
 *  - Wine is for figures that matter most and for errors/destructive text (always with words).
 *  - Sage / amber are only for budget health, always with ● ▲ ! and words.
 */
export const semantic = {
  background: colors.cream,
  surface: colors.paper,
  surfaceAccent: colors.blushSoft,
  fieldBackground: colors.field,
  textPrimary: colors.ink,
  textSecondary: colors.muted,
  textEmphasis: colors.wine,
  textLink: colors.roseText,
  border: colors.line,
  borderControl: colors.outline,
  borderFocus: colors.roseStrong,
  actionPrimary: colors.wine,
  actionPrimaryEdge: colors.wine,
  actionOnPrimary: colors.white,
  actionSecondary: colors.blushSoft,
  selected: colors.wine,
  disabledOpacity: 0.45,
  success: colors.sage,
  successSurface: colors.sageSoft,
  warning: colors.amber,
  warningSurface: colors.amberSoft,
  error: colors.wine,
  destructive: colors.wine,
  /** Points earned (+). Points taken (−) use textSecondary or error with a "−" sign, never colour alone. */
  reward: colors.roseText,
  progressFill: colors.rose,
  progressTrack: colors.blushSoft,
  achievement: colors.roseStrong,
  locked: colors.muted,
} as const;

/**
 * Two typefaces only:
 *  - `display` (Silkscreen, pixel) for the identity moments from the original design:
 *    the START wordmark, screen titles, week-strip letters and the progress-ring percentage.
 *  - The phone's system font (SF Pro on iPhone) for everything people read or tap.
 */
export const fonts = {
  display: "Silkscreen_700Bold",
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radii = { xs: 4, sm: 8, md: 12, lg: 16, pill: 999 } as const;
export const touch = { min: 44 } as const;
/**
 * Browsers draw their own blue focus box around text fields (owner feedback, 2026-11-29: unwanted).
 * START's fields already show focus with their own rose border and the text caret, so the browser
 * box is turned off. No effect on iOS or Android.
 */
export const inputReset: TextStyle = Platform.OS === "web" ? { outlineWidth: 0 } : {};
export const motion = { fast: 120, base: 220, slow: 360 } as const;

const tabular = { fontVariant: ["tabular-nums"] } as const;

export const type = {
  /** Pixel screen title (PLAN, MONEY…). One per tab. */
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: colors.roseText, textShadowColor: colors.blush, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
  /** Hero numbers: system font, heavy, tabular so digits line up. */
  display: { fontSize: 34, lineHeight: 40, fontWeight: "800", color: colors.wine, letterSpacing: -0.5, ...tabular },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: "700", color: colors.ink },
  subheading: { fontSize: 17, lineHeight: 22, fontWeight: "600", color: colors.ink },
  /** Small uppercase label above each card. */
  section: { fontSize: 13, lineHeight: 18, fontWeight: "700", letterSpacing: 0.6, color: colors.muted, textTransform: "uppercase" },
  label: { fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.ink },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: "600", letterSpacing: 0.6, color: colors.muted, textTransform: "uppercase" },
  body: { fontSize: 16, lineHeight: 22, color: colors.ink },
  bodyStrong: { fontSize: 16, lineHeight: 22, color: colors.ink, fontWeight: "600" },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
  number: { fontSize: 17, lineHeight: 22, fontWeight: "700", color: colors.ink, ...tabular },
  /** Primary metric in a section (money left this month). Smaller than `display`, still the loudest thing in its card. */
  metric: { fontSize: 28, lineHeight: 36, fontWeight: "800", color: colors.ink, ...tabular },
  /** Peso amount at the end of a list row; right-aligned and tabular so a column of amounts lines up. */
  amount: { fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.ink, textAlign: "right", ...tabular },
  /** Points next to a task or purchase ("+10 pts", "−120 pts"). */
  points: { fontSize: 14, lineHeight: 19, fontWeight: "600", color: colors.roseText, ...tabular },
  button: { fontSize: 17, lineHeight: 22, fontWeight: "700" },
  buttonCompact: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
} satisfies Record<string, TextStyle>;

export { breakpoints, layoutFor, type LayoutCategory, type ResponsiveLayout } from "./breakpoints";
