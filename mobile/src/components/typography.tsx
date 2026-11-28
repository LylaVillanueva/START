import type { PropsWithChildren } from "react";
import { Text, type TextProps, type TextStyle, type StyleProp } from "react-native";
import { type as typeScale } from "../theme";

type Variant = keyof typeof typeScale;
type Props = PropsWithChildren<TextProps & { style?: StyleProp<TextStyle> }>;

/**
 * The pixel title caps font scaling so it never breaks layouts; system-font text
 * scales with the phone's text-size setting (with a generous cap on large numbers).
 */
function make(variant: Variant, defaults: Partial<TextProps> = {}) {
  return function StyledText({ style, children, ...rest }: Props) {
    return <Text {...defaults} {...rest} style={[typeScale[variant], style]}>{children}</Text>;
  };
}

export const Title = make("title", { maxFontSizeMultiplier: 1.3, accessibilityRole: "header" });
export const Display = make("display", { maxFontSizeMultiplier: 1.5 });
export const Heading = make("heading", { accessibilityRole: "header" });
export const Subheading = make("subheading");
export const SectionLabel = make("section", { accessibilityRole: "header", maxFontSizeMultiplier: 1.8 });
export const Label = make("label");
export const Overline = make("overline", { maxFontSizeMultiplier: 1.8 });
export const Body = make("body");
export const BodyStrong = make("bodyStrong");
export const Caption = make("caption");
export const NumberText = make("number", { maxFontSizeMultiplier: 1.8 });
