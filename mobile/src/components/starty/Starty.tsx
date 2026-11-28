import { memo } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { PixelSprite } from "../pixel";
import { colors, radii, spacing, type as t } from "../../theme";
import { PIXEL_PALETTE, startyHead, startySprite, type StartyPose } from "./art";

/**
 * Starty as an illustration. Always decorative: hidden from screen readers, never the only
 * carrier of information, never interactive. Sizes are multiples of the 24-px grid where possible
 * (48, 72, 96) so pixels stay crisp.
 */
export const Starty = memo(function Starty({ pose = "neutral", size = 72, style }: { pose?: StartyPose; size?: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion();
  return (
    <Animated.View key={pose} entering={reduce ? undefined : FadeIn.duration(180)} style={style} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <PixelSprite sprite={startySprite(pose)} size={size} palette={PIXEL_PALETTE} />
    </Animated.View>
  );
});

/** Head-and-scarf portrait in a soft circle, for chat replies and compact headers. */
export const StartyAvatar = memo(function StartyAvatar({ pose = "neutral", size = 40 }: { pose?: StartyPose; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <PixelSprite sprite={startyHead(pose)} size={Math.round(size * 0.82)} palette={PIXEL_PALETTE} />
    </View>
  );
});

/**
 * One short line from Starty next to a small portrait. The text is ordinary, readable body text;
 * Starty's line must be accurate (numbers come from saved data) and never scolds.
 */
export function StartySays({ text, pose = "neutral", style }: { text: string; pose?: StartyPose; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.says, style]}>
      <StartyAvatar pose={pose} size={36} />
      <Text style={[t.body, styles.saysText]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.blushSoft, borderWidth: 1, borderColor: colors.blush, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" },
  says: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.xs },
  saysText: { flex: 1, fontSize: 15, lineHeight: 21, borderRadius: radii.md },
});
