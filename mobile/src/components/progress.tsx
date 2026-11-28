import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { colors, motion } from "../theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** The donut from START's original design. Animates on change unless reduced motion is on. */
export function ProgressRing({ pct, size = 112, label, accessibilityLabel, stroke = 0.24 }: { pct: number; size?: number; label?: string; accessibilityLabel: string; stroke?: number }) {
  const reduce = useReducedMotion();
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(pct);
  useEffect(() => { progress.value = reduce ? pct : withTiming(pct, { duration: motion.slow }); }, [pct, reduce, progress]);
  const animatedProps = useAnimatedProps(() => ({ strokeDasharray: [(circumference * progress.value) / 100, circumference] }));
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={radius} stroke={colors.blush} strokeWidth={100 * stroke} fill="none" />
        <AnimatedCircle cx={50} cy={50} r={radius} stroke={colors.rose} strokeWidth={100 * stroke} fill="none" animatedProps={animatedProps} transform="rotate(-90 50 50)" />
      </Svg>
      {label ? <View style={StyleSheet.absoluteFill} pointerEvents="none"><View style={styles.center}><Text style={[styles.label, { fontSize: size * 0.17 }]} maxFontSizeMultiplier={1}>{label}</Text></View></View> : null}
    </View>
  );
}

/** Flat bar with square ends. `tone` communicates state alongside a text label. */
export function ProgressBar({ ratio, tone = "rose", height = 10, accessibilityLabel }: { ratio: number; tone?: "rose" | "amber" | "wine" | "sage"; height?: number; accessibilityLabel?: string }) {
  const reduce = useReducedMotion();
  const width = useSharedValue(Math.max(0, Math.min(1, ratio)));
  useEffect(() => { const target = Math.max(0, Math.min(1, ratio)); width.value = reduce ? target : withTiming(target, { duration: motion.slow }); }, [ratio, reduce, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  const color = tone === "amber" ? colors.amber : tone === "wine" ? colors.wine : tone === "sage" ? colors.sage : colors.rose;
  return (
    <View style={[styles.track, { height }]} accessible={Boolean(accessibilityLabel)} accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel} accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

/** START's four-point star mark. */
export function BrandStar({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Path d="M50 2 L58.5 41.5 L98 50 L58.5 58.5 L50 98 L41.5 58.5 L2 50 L41.5 41.5Z" fill={colors.rose} />
      <Path d="M50 2 L50 50 L41.5 41.5Z M98 50 L50 50 L58.5 41.5Z M50 98 L50 50 L58.5 58.5Z M2 50 L50 50 L41.5 58.5Z" fill={colors.roseStrong} opacity={0.45} />
      <Path d="M50 20 L54.5 45.5 L80 50 L54.5 54.5 L50 80 L45.5 54.5 L20 50 L45.5 45.5Z" fill="none" stroke="#F7B3C0" strokeWidth={1.4} />
      <Path d="M50 43 L56 50 L50 57 L44 50Z" fill={colors.white} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  label: { fontWeight: "800", color: colors.roseText, fontVariant: ["tabular-nums"] },
  track: { width: "100%", backgroundColor: colors.blushSoft, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
});

/**
 * Pixel progress for counted things (tasks done today): one block per item, up to 10.
 * Above 10 items each block stands for a share. Done blocks are filled rose with a dark edge;
 * open blocks are outlined (≥ 3:1), so the state doesn't rely on colour. The numbers are
 * always written next to it by the caller.
 */
export function PixelProgress({ done, total, accessibilityLabel }: { done: number; total: number; accessibilityLabel: string }) {
  const blocks = total <= 10 ? Math.max(total, 1) : 10;
  const filled = total ? (total <= 10 ? done : Math.round((done / total) * 10)) : 0;
  return (
    <View style={pixelStyles.row} accessible accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel} accessibilityValue={{ min: 0, max: total || 1, now: done }}>
      {Array.from({ length: blocks }, (_, index) => (
        <View key={index} style={[pixelStyles.block, index < filled ? pixelStyles.blockDone : pixelStyles.blockOpen]} />
      ))}
    </View>
  );
}

const pixelStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: 4, flexWrap: "nowrap" },
  block: { flex: 1, maxWidth: 34, height: 14, borderRadius: 2 },
  blockDone: { backgroundColor: colors.rose, borderBottomWidth: 3, borderBottomColor: colors.roseStrong },
  blockOpen: { backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.outline },
});
