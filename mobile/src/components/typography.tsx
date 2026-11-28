import type { PropsWithChildren } from "react";
import { Text, type TextProps, type TextStyle, type StyleProp } from "react-native";
import { type as typeScale } from "../theme";

type Variant = keyof typeof typeScale;
type Props = PropsWithChildren<TextProps & { style?: StyleProp<TextStyle> }>;

/**
 * Pixel display/title text caps font scaling so layouts survive large text settings;
 * body copy scales freely with the system setting.
 */
function make(variant: Variant, defaults: Partial<TextProps> = {}) {
  return function StyledText({ style, children, ...rest }: Props) {
    return <Text {...defaults} {...rest} style={[typeScale[variant], style]}>{children}</Text>;
  };
}

export const Display = make("display", { maxFontSizeMultiplier: 1.3, accessibilityRole: "text" });
export const Title = make("title", { maxFontSizeMultiplier: 1.4, accessibilityRole: "header" });
export const Heading = make("heading", { maxFontSizeMultiplier: 1.6, accessibilityRole: "header" });
export const Subheading = make("subheading", { maxFontSizeMultiplier: 1.8 });
export const Label = make("label", { maxFontSizeMultiplier: 1.8 });
export const Overline = make("overline", { maxFontSizeMultiplier: 1.6 });
export const Body = make("body");
export const BodyStrong = make("bodyStrong");
export const Caption = make("caption");
export const NumberText = make("number", { maxFontSizeMultiplier: 1.6 });
