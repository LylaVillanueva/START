/**
 * START layout categories, chosen by the window's logical width (points / dp), not by device model.
 * See docs/RESPONSIVE_DESIGN.md for what changes in each one and why.
 *
 *   compact   320–359   small phones (iPhone SE 1st gen, small Android)
 *   standard  360–399   most phones (iPhone 13 mini–16, Pixel)
 *   large     400–599   Plus / Pro Max phones, large Android
 *   medium    600–839   small tablets, unfolded foldables, split view
 *   expanded  840+      tablets in landscape, desktop web
 *
 * The phone's text size counts too: at large text a "standard" phone has the room of a compact one,
 * so components that reflow (task rows, money figures, calendar notes) also look at `fontScale`.
 */
export type LayoutCategory = "compact" | "standard" | "large" | "medium" | "expanded";

export const breakpoints = { standard: 360, large: 400, medium: 600, expanded: 840 } as const;

export type ResponsiveLayout = {
  category: LayoutCategory;
  width: number;
  fontScale: number;
  /** Side padding of a screen. Tighter on compact phones; controls keep their full size. */
  gutter: number;
  /** Widest a column of content gets, so lines and controls don't stretch across a tablet. */
  maxContentWidth: number;
  /** Width a single column of content actually has (window minus gutters, capped). */
  contentWidth: number;
  /** Side padding for virtualised lists, which can't wrap rows in a centred column: centres them at maxContentWidth. */
  listPadding: number;
  /** Two columns of sections side by side (expanded windows only). */
  twoColumn: boolean;
  /** Put secondary row details (points, amounts, status) on their own line instead of the right edge. */
  stackRowDetails: boolean;
  /** Show a group of numbers as a vertical list instead of side-by-side columns. */
  stackFigures: boolean;
  /** Calendar cells are too narrow for amounts: show a dot and give amounts in the day details. */
  calendarDotsOnly: boolean;
  /** Columns in the trophy collection. */
  trophyColumns: number;
};

/** Pure, so it can be unit-tested without a device. */
export function layoutFor(width: number, fontScale = 1): ResponsiveLayout {
  const category: LayoutCategory =
    width >= breakpoints.expanded ? "expanded" : width >= breakpoints.medium ? "medium" : width >= breakpoints.large ? "large" : width >= breakpoints.standard ? "standard" : "compact";
  const gutter = category === "compact" ? 16 : category === "standard" || category === "large" ? 20 : 32;
  const twoColumn = category === "expanded";
  const maxContentWidth = twoColumn ? 1040 : 640;
  const contentWidth = Math.min(width, maxContentWidth + gutter * 2) - gutter * 2;
  // "Effective" width: what the content would be at default text size. 390 pt at 130 % text ≈ 300 pt.
  const effective = contentWidth / Math.max(1, fontScale);
  return {
    category,
    width,
    fontScale,
    gutter,
    maxContentWidth,
    contentWidth,
    listPadding: Math.max(gutter, (width - maxContentWidth) / 2),
    twoColumn,
    stackRowDetails: effective < 330,
    stackFigures: effective < 330,
    calendarDotsOnly: contentWidth - 32 < 7 * 40 || fontScale >= 1.3,
    trophyColumns: Math.max(1, Math.min(5, Math.floor(contentWidth / (130 * Math.min(Math.max(fontScale, 1), 1.6))))),
  };
}
