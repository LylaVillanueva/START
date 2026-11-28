import type { TextStyle } from "react-native";

/**
 * START design tokens. See docs/DESIGN_SYSTEM.md for usage rules.
 * Contrast notes (on `cream`): ink 13:1, wine 9:1, roseText 6.9:1, muted 4.6:1.
 * `rose` and `blush` are decorative fills only — never use them for small text.
 */
export const colors = {
  cream: "#FCF3EC",
  paper: "#FFFAF6",
  line: "#F1D6D3",
  lineStrong: "#E7BDBE",
  blushSoft: "#FBE4E5",
  blush: "#F6C5CA",
  rose: "#EC6B86",
  roseStrong: "#C73E62",
  roseText: "#B8325A",
  wine: "#8A1838",
  ink: "#4A1426",
  muted: "#8C6470",
  white: "#FFFFFF",
  sage: "#2F6B50",
  sageSoft: "#E1EFE6",
  amber: "#8F5400",
  amberSoft: "#FBEBD3",
  scrim: "rgba(74, 20, 38, 0.38)",
} as const;

export const fonts = {
  display: "Silkscreen_700Bold",
  displayRegular: "Silkscreen_400Regular",
  pixel: "PixelifySans_500Medium",
  pixelRegular: "PixelifySans_400Regular",
  pixelBold: "PixelifySans_600SemiBold",
  pixelHeavy: "PixelifySans_700Bold",
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radii = { xs: 4, sm: 6, md: 8, lg: 12 } as const;
export const touch = { min: 44 } as const;
export const motion = { fast: 120, base: 220, slow: 360 } as const;

/** Pixel depth: a hard bottom edge instead of blurred shadows. */
export const pixelEdge = { borderBottomWidth: 3 } as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48, color: colors.wine, textShadowColor: colors.blush, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.roseText, textShadowColor: colors.blush, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
  heading: { fontFamily: fonts.pixelBold, fontSize: 19, lineHeight: 24, color: colors.ink },
  subheading: { fontFamily: fonts.pixelBold, fontSize: 16, lineHeight: 21, color: colors.ink },
  label: { fontFamily: fonts.pixel, fontSize: 15, lineHeight: 20, color: colors.ink },
  overline: { fontFamily: fonts.pixel, fontSize: 12, lineHeight: 16, letterSpacing: 1, color: colors.muted },
  body: { fontSize: 15, lineHeight: 22, color: colors.ink },
  bodyStrong: { fontSize: 15, lineHeight: 22, color: colors.ink, fontWeight: "600" },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
  number: { fontFamily: fonts.pixelBold, fontSize: 17, lineHeight: 22, color: colors.ink },
} satisfies Record<string, TextStyle>;
