import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeOut, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { StartyHelper } from "./starty/StartyHelper";
import { HELPER_QUESTIONS } from "../features/companion/helper-questions";
import { PixelSprite } from "./pixel";
import { PIXEL_PALETTE, startySprite, type StartyPose } from "./starty/art";
import { SCENE_POSE, SCENE_SIZE, STARTY_AT, sceneBackdrop, type PocketScene } from "./starty/world";
import { StartyAvatar } from "./starty/Starty";
import { colors, radii, spacing, type as t } from "../theme";
import { useResponsiveLayout } from "../lib/useResponsiveLayout";
import { haptic } from "../lib/haptics";

export type { PocketScene };

/** The sky behind every Pocket Life scene. Text never sits on it. */
export const SKY = colors.blushSoft;

const GREETING_MS = 2600;
const REACTION_MS = 1500;
const WAVE_FRAME_MS = 260;

/** What Starty says when tapped, in turn. Friendly, short, never about money or pressure. */
const REACTIONS: { text: string; pose: StartyPose }[] = [
  { text: "Hehe!", pose: "happy" },
  { text: "Meow!", pose: "waving" },
  { text: "You got this!", pose: "celebrating" },
  { text: "Hi again!", pose: "welcome" },
];

/**
 * Starty's movement in a scene, all short and one-off:
 *  - greet: when the scene first appears, Starty waves, hops twice and says "Hi!" (once per mount);
 *  - react(): when tapped, Starty hops, changes expression and says a line from REACTIONS.
 * With Reduce Motion on there is no hop; the pose and words still change.
 */
function useStartyMotion(greet: boolean, hopHeight: number) {
  const reduce = useReducedMotion();
  const [bubble, setBubble] = useState<{ text: string; pose: StartyPose | "wave" } | null>(greet ? { text: "Hi!", pose: "wave" } : null);
  const [frame, setFrame] = useState(0);
  const [taps, setTaps] = useState(0);
  const hop = useSharedValue(0);
  const jump = (times: number) => { if (!reduce) hop.value = withRepeat(withSequence(withTiming(-hopHeight, { duration: 170 }), withTiming(0, { duration: 170 })), times); };

  useEffect(() => {
    if (!greet) return;
    const end = setTimeout(() => setBubble(null), GREETING_MS);
    if (reduce) return () => clearTimeout(end);
    const wave = setInterval(() => setFrame((value) => value + 1), WAVE_FRAME_MS);
    hop.value = withDelay(200, withRepeat(withSequence(withTiming(-hopHeight, { duration: 170 }), withTiming(0, { duration: 170 })), 2));
    return () => { clearTimeout(end); clearInterval(wave); };
    // Runs once: the greeting is a hello on arrival, not a reaction to later changes.
  }, []);

  // A reaction replaces whatever bubble is showing and clears itself.
  useEffect(() => {
    if (!taps) return;
    const end = setTimeout(() => setBubble(null), REACTION_MS);
    return () => clearTimeout(end);
  }, [taps]);

  const react = () => {
    const reaction = REACTIONS[taps % REACTIONS.length];
    setBubble(reaction);
    setTaps((value) => value + 1);
    jump(1);
  };

  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  const pose: StartyPose | null = !bubble ? null : bubble.pose === "wave" ? (frame % 2 ? "welcome" : "waving") : bubble.pose;
  return { bubble: bubble?.text ?? null, bubbleKey: taps, pose, hopStyle, reduce, react };
}

/** Speech bubble and the "Ask me" button share one spot above Starty's raised paw. */
function bubblePosition(cell: number) { return { left: cell * 26, top: cell * 3 }; }

/**
 * A full-width sky band with a Pocket Life scene centred on it. Starty is drawn as a separate
 * layer over the scene, so it can greet you and react when tapped. The grass continues past
 * the artwork's edges, so a scene capped at 384 pt still reads as one landscape on a wide screen.
 * Two touch targets: Starty itself (a playful reaction) and, when `onAsk` is set, the "Ask me" button.
 */
export function PocketBand({ scene, pose, artWidth, style, onAsk, greet = false, interactive = true }: { scene: PocketScene; pose?: StartyPose; artWidth: number; style?: object; onAsk?: () => void; greet?: boolean; interactive?: boolean }) {
  const cell = artWidth / SCENE_SIZE.width;
  const groundRows = SCENE_SIZE.height - SCENE_SIZE.groundRow;
  const motion = useStartyMotion(greet, cell * 2);
  const shownPose = motion.pose ?? pose ?? SCENE_POSE[scene];
  const pet = () => { haptic.tap(); motion.react(); };
  return (
    <View style={[styles.sky, style]}>
      <View style={[styles.groundDark, { height: (groundRows - 1) * cell }]} />
      <View style={[styles.groundLight, { height: cell, bottom: (groundRows - 1) * cell }]} />
      <View style={{ width: artWidth, height: cell * SCENE_SIZE.height }}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PixelSprite sprite={sceneBackdrop(scene)} size={artWidth} palette={PIXEL_PALETTE} />
          <Animated.View style={[styles.layer, { left: STARTY_AT.x * cell, top: STARTY_AT.y * cell }, motion.hopStyle]}>
            <PixelSprite sprite={startySprite(shownPose)} size={STARTY_AT.size * cell} palette={PIXEL_PALETTE} />
          </Animated.View>
          {motion.bubble ? (
            <Animated.View key={motion.bubbleKey} entering={motion.reduce ? undefined : ZoomIn.springify().damping(12)} exiting={motion.reduce ? undefined : FadeOut.duration(160)} style={[styles.bubble, bubblePosition(cell)]}>
              <Text style={styles.bubbleText} numberOfLines={1} maxFontSizeMultiplier={1.3}>{motion.bubble}</Text>
            </Animated.View>
          ) : null}
        </View>
        {interactive ? (
          // Starty stands in columns 4–27 of the 96-column scene.
          <Pressable onPress={pet} accessibilityRole="button" accessibilityLabel="Starty" accessibilityHint="Starty hops and says something" hitSlop={6}
            style={[styles.startyHit, { left: STARTY_AT.x * cell, width: STARTY_AT.size * cell }]} />
        ) : null}
        {onAsk && !motion.bubble ? (
          <Pressable onPress={onAsk} accessibilityRole="button" accessibilityLabel="Ask Starty" accessibilityHint="Opens quick questions about this screen" hitSlop={8}
            style={({ pressed }) => [styles.askTag, bubblePosition(cell), pressed && { opacity: 0.75 }]}>
            <Text style={styles.askTagText} numberOfLines={1} maxFontSizeMultiplier={1.3}>Ask me</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * The top of each tab: a modest Pocket Life band, then the title and one line of context
 * on a plain surface. Art and text never overlap, so contrast doesn't depend on the artwork.
 *
 * Responsive: the band is capped (≈ 96–120 pt tall) so it never pushes content down on small
 * phones; at very large text the band is replaced by a small Starty portrait beside the title.
 */
export function PocketHero({ scene, pose, title, kicker, subtitle, trailing, compact = false }: { scene: PocketScene; pose?: StartyPose; title: string; kicker?: string; subtitle?: string; trailing?: ReactNode; compact?: boolean }) {
  const layout = useResponsiveLayout();
  const showArt = layout.fontScale < 1.6;
  const [helper, setHelper] = useState(false);
  const canHelp = HELPER_QUESTIONS[scene].length > 0;
  const openHelper = canHelp ? () => setHelper(true) : undefined;
  const maxArt = compact ? (layout.category === "compact" ? 190 : 230) : layout.category === "compact" ? 300 : 384;
  const artWidth = Math.min(layout.contentWidth - 2, maxArt);
  return (
    <View style={styles.hero}>
      {showArt ? (
        <PocketBand scene={scene} pose={pose} artWidth={artWidth} style={styles.bandEdge} onAsk={openHelper} greet />
      ) : null}
      <View style={[styles.copy, compact && styles.copyCompact]}>
        {showArt ? null : openHelper ? (
          <Pressable onPress={openHelper} accessibilityRole="button" accessibilityLabel="Ask Starty" accessibilityHint="Opens quick questions about this screen"><StartyAvatar pose={pose ?? SCENE_POSE[scene]} size={44} /></Pressable>
        ) : <StartyAvatar pose={pose ?? SCENE_POSE[scene]} size={44} />}
        <View style={{ flex: 1, gap: 2 }}>
          {kicker ? <Text style={t.overline}>{kicker}</Text> : null}
          <Text style={t.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {trailing}
      </View>
      {canHelp ? <StartyHelper scene={scene} visible={helper} onClose={() => setHelper(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radii.lg, overflow: "hidden", backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  sky: { backgroundColor: SKY, alignItems: "center", paddingTop: spacing.sm, overflow: "hidden" },
  bandEdge: { borderBottomWidth: 1, borderBottomColor: colors.line },
  groundDark: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: PIXEL_PALETTE.G },
  groundLight: { position: "absolute", left: 0, right: 0, backgroundColor: PIXEL_PALETTE.h },
  layer: { position: "absolute" },
  startyHit: { position: "absolute", top: 0, bottom: 0 },
  bubble: { position: "absolute", minWidth: 64, alignItems: "center", paddingHorizontal: 10, paddingVertical: 3, borderRadius: radii.pill, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.wine },
  bubbleText: { fontSize: 15, fontWeight: "800", color: colors.ink },
  askTag: { position: "absolute", flexShrink: 0, minWidth: 64, minHeight: 28, justifyContent: "center", alignItems: "center", paddingHorizontal: 10, paddingVertical: 3, borderBottomWidth: 3, borderRadius: radii.pill, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.wine },
  askTagText: { fontSize: 12, fontWeight: "800", color: colors.wine },
  copy: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  copyCompact: { paddingVertical: spacing.sm },
  subtitle: { ...t.body, fontSize: 16, lineHeight: 22 },
});
