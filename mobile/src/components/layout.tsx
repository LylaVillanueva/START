import { Fragment, useCallback, type ComponentRef, useRef, useState, type PropsWithChildren, type ReactNode, type RefObject } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance, type ScrollViewProps, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type Sprite, PixelSprite } from "./pixel";
import { Button } from "./Button";
import { Title } from "./typography";
import { PocketHero, type PocketScene } from "./PocketHero";
import { AppHeader } from "./AppHeader";
import { Starty } from "./starty/Starty";
import type { StartyPose } from "./starty/art";
import { colors, radii, spacing, type as t } from "../theme";
import { useResponsiveLayout } from "../lib/useResponsiveLayout";

/**
 * Every tab uses the same header: small context line, pixel title, optional
 * one-line subtitle, optional trailing control. Content below is a stack of cards.
 */
export function TabScreen({ title, kicker, subtitle, trailing, scene, pose, children, scrollProps, contentStyle }: PropsWithChildren<{ title: string; kicker?: string; subtitle?: string; trailing?: ReactNode; scene?: PocketScene; pose?: StartyPose; scrollProps?: ScrollViewProps; contentStyle?: StyleProp<ViewStyle> }>) {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, { paddingTop: spacing.lg, paddingBottom: spacing.xxxl, paddingHorizontal: layout.gutter, paddingLeft: Math.max(layout.gutter, insets.left), paddingRight: Math.max(layout.gutter, insets.right) }]} showsVerticalScrollIndicator={false} {...scrollProps}>
        <View style={[styles.column, { maxWidth: layout.maxContentWidth }, contentStyle]}>
          {scene ? <PocketHero scene={scene} pose={pose} title={title} kicker={kicker} subtitle={subtitle} trailing={trailing} /> : <ScreenHeader title={title} kicker={kicker} subtitle={subtitle} trailing={trailing} />}
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Scrolling body for pushed (stack) screens that aren't forms: the same gutters,
 * maximum width and section rhythm as the tabs, below the navigation header.
 */
export function StackScreen({ children, scrollRef, gap = spacing.xl }: PropsWithChildren<{ scrollRef?: RefObject<ScrollViewInstance | null>; gap?: number }>) {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  return (
    <ScrollView ref={scrollRef} style={styles.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, { paddingTop: spacing.lg, paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.xxl, paddingHorizontal: layout.gutter }]}>
      <View style={[styles.column, { maxWidth: layout.maxContentWidth, gap }]}>{children}</View>
    </ScrollView>
  );
}

/**
 * Two columns of sections on expanded windows (tablet landscape, desktop web);
 * on phones the same sections simply follow each other, main first.
 */
export function Columns({ main, side }: { main: ReactNode; side: ReactNode }) {
  const layout = useResponsiveLayout();
  if (!layout.twoColumn) return <>{main}{side}</>;
  return (
    <View style={styles.columns}>
      <View style={[styles.columnPart, { flex: 3 }]}>{main}</View>
      <View style={[styles.columnPart, { flex: 2 }]}>{side}</View>
    </View>
  );
}

export function ScreenHeader({ title, kicker, subtitle, trailing }: { title: string; kicker?: string; subtitle?: string; trailing?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1, gap: spacing.xs }}>
        {kicker ? <Text style={t.overline}>{kicker}</Text> : null}
        <Title>{title}</Title>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

/** Stack screen with a form: keyboard-safe scroll plus a pinned action bar. */
export function FormScreen({ children, footer, scrollRef, gap = spacing.xl, background = colors.cream }: PropsWithChildren<{ footer?: ReactNode; scrollRef?: RefObject<ScrollViewInstance | null>; gap?: number; background?: string }>) {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const offset = useWindowTop();
  return (
    <View ref={offset.ref} onLayout={offset.measure} style={[styles.screen, { backgroundColor: background }]} collapsable={false}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? offset.top : 0}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={[styles.scroll, styles.form, { paddingHorizontal: layout.gutter }]}>
        <View style={[styles.column, { maxWidth: layout.maxContentWidth, gap }]}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md), paddingHorizontal: layout.gutter }]}>
          <View style={[styles.column, styles.footerInner, { maxWidth: layout.maxContentWidth }]}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
    </View>
  );
}

/**
 * Where this view starts on screen. KeyboardAvoidingView needs that distance (header, status bar,
 * modal sheet offset) to know how much of the keyboard overlaps it. Measured, not guessed, so it is
 * right for pushed screens and modal sheets alike (replaces a fixed 90 pt; UX-22).
 */
function useWindowTop() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  const measure = useCallback(() => {
    ref.current?.measureInWindow((_x: number, y: number) => { if (Number.isFinite(y)) setTop((current) => (Math.abs(current - y) > 0.5 ? y : current)); });
  }, []);
  return { ref, top, measure };
}

/** The one container: warm paper, pink hairline border, rounded like the original design's cards. */
export function Card({ children, style, tint = false, flush = false }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; tint?: boolean; flush?: boolean }>) {
  return <View style={[styles.card, tint && styles.cardTint, flush && { paddingVertical: spacing.xs }, style]}>{children}</View>;
}

/**
 * A labelled group: uppercase label (and optional link) above a card.
 * Pass `bare` when the children bring their own containers.
 */
export function Section({ title, action, children, style, bare = false, flush = false }: PropsWithChildren<{ title: string; action?: { label: string; onPress: () => void; hint?: string }; style?: StyleProp<ViewStyle>; bare?: boolean; flush?: boolean }>) {
  return (
    <View style={[{ gap: spacing.sm }, style]}>
      <View style={styles.sectionHead}>
        <Text style={[t.section, { flex: 1 }]} accessibilityRole="header">{title}</Text>
        {action ? <LinkButton label={action.label} onPress={action.onPress} hint={action.hint} /> : null}
      </View>
      {bare ? children : <Card flush={flush}>{children}</Card>}
    </View>
  );
}

/** A group of form fields inside a card, with an optional section label. */
export function FormGroup({ title, children }: PropsWithChildren<{ title?: string }>) {
  const body = <View style={{ gap: spacing.lg }}>{children}</View>;
  return title ? <Section title={title}>{body}</Section> : <Card>{body}</Card>;
}

export function LinkButton({ label, onPress, hint }: { label: string; onPress: () => void; hint?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} hitSlop={8} style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}>
      <Text style={styles.linkText} maxFontSizeMultiplier={1.4}>{label}</Text>
    </Pressable>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.line, marginLeft: inset }} />;
}

/** List row for use inside a card. */
export function Row({ title, subtitle, leading, trailing, onPress, accessibilityLabel, accessibilityHint }: { title: string; subtitle?: string; leading?: ReactNode; trailing?: ReactNode; onPress?: () => void; accessibilityLabel?: string; accessibilityHint?: string }) {
  // On narrow windows or with large text the trailing value moves under the title instead of squeezing it.
  const { stackRowDetails } = useResponsiveLayout();
  const content = (
    <>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={t.bodyStrong} numberOfLines={3}>{title}</Text>
        {subtitle ? <Text style={t.caption} numberOfLines={3}>{subtitle}</Text> : null}
        {trailing && stackRowDetails ? <View style={{ alignSelf: "flex-start" }}>{trailing}</View> : null}
      </View>
      {trailing && !stackRowDetails ? <View style={{ flexShrink: 0, maxWidth: "45%" }}>{trailing}</View> : null}
      {onPress ? <View style={styles.rowGo}><Icon name="arrowRight" size={12} color={colors.wine} /></View> : null}
    </>
  );
  if (!onPress) return <View style={styles.row} accessible accessibilityLabel={accessibilityLabel}>{content}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} accessibilityHint={accessibilityHint} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>{content}</Pressable>;
}

/**
 * Empty states explain why the space is empty, what to do, and why it helps.
 * They sit inside a card, so they have no border of their own.
 */
export function EmptyState({ sprite, starty, title, body, action, compact }: { sprite?: Sprite; starty?: StartyPose; title: string; body: string; action?: { label: string; onPress: () => void }; compact?: boolean }) {
  return (
    <View style={[styles.empty, compact && { paddingVertical: spacing.sm }]}>
      {starty ? <Starty pose={starty} size={compact ? 56 : 72} /> : sprite ? <PixelSprite sprite={sprite} size={compact ? 36 : 48} palette={{ "#": colors.rose, a: colors.rose, b: colors.blush, w: colors.paper, c: colors.roseStrong }} /> : null}
      <Text style={[t.subheading, { textAlign: "center" }]}>{title}</Text>
      <Text style={[t.body, { textAlign: "center", color: colors.muted, fontSize: 15, maxWidth: 420 }]}>{body}</Text>
      {action ? <Button title={action.label} onPress={action.onPress} variant="secondary" compact style={{ alignSelf: "center", marginTop: spacing.xs }} /> : null}
    </View>
  );
}

type FigureSpec = { label: string; value: string; caption?: string; tone?: "ink" | "rose" | "wine" | "sage" | "amber" };
const figureTone = { ink: colors.ink, rose: colors.roseText, wine: colors.wine, sage: colors.sage, amber: colors.amber };

/**
 * Several labelled numbers that must be told apart. Side by side when there's room;
 * on compact phones or with large text they become a list with the values right-aligned,
 * so numbers are never shrunk to force them onto one line.
 */
export function FigureGroup({ figures, style }: { figures: FigureSpec[]; style?: StyleProp<ViewStyle> }) {
  const { stackFigures } = useResponsiveLayout();
  if (stackFigures) {
    return (
      <View style={[styles.figureList, style]}>
        {figures.map((figure, index) => (
          <Fragment key={figure.label}>
            {index ? <Divider /> : null}
            <View style={styles.figureListRow} accessible accessibilityLabel={`${figure.label}: ${figure.value}${figure.caption ? `. ${figure.caption}` : ""}`}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={t.label}>{figure.label}</Text>
                {figure.caption ? <Text style={[t.caption, { fontSize: 12 }]}>{figure.caption}</Text> : null}
              </View>
              <Text style={[t.number, { color: figureTone[figure.tone ?? "ink"], textAlign: "right", flexShrink: 1 }]}>{figure.value}</Text>
            </View>
          </Fragment>
        ))}
      </View>
    );
  }
  return (
    <View style={[styles.figureRow, style]}>
      {figures.map((figure, index) => (
        <Fragment key={figure.label}>
          {index ? <View style={styles.vr} /> : null}
          <Figure {...figure} />
        </Fragment>
      ))}
    </View>
  );
}

/** Labelled number, used wherever several numbers must be told apart. */
export function Figure({ label, value, caption, tone = "ink" }: { label: string; value: string; caption?: string; tone?: "ink" | "rose" | "wine" | "sage" | "amber" }) {
  const color = figureTone[tone];
  return (
    <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${label}: ${value}${caption ? `. ${caption}` : ""}`}>
      <Text style={t.overline} numberOfLines={2}>{label}</Text>
      <Text style={[t.number, { color, fontSize: 19, lineHeight: 25 }]} maxFontSizeMultiplier={1.5} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{value}</Text>
      {caption ? <Text style={[t.caption, { fontSize: 12 }]}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  /** Scroll content is centred; `column` caps its width so phones are unchanged and tablets don't stretch. */
  scroll: { flexGrow: 1, alignItems: "center" },
  column: { width: "100%", gap: spacing.xl },
  columns: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xl },
  columnPart: { gap: spacing.xl, minWidth: 0 },
  form: { paddingTop: spacing.lg, paddingBottom: spacing.xxxl },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, marginBottom: -spacing.xs },
  subtitle: { fontSize: 17, lineHeight: 23, color: colors.ink, marginTop: 2 },
  footer: { paddingTop: spacing.md, backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line, alignItems: "center" },
  footerInner: { gap: spacing.sm },
  figureRow: { flexDirection: "row", gap: spacing.md, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.field },
  figureList: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.md, backgroundColor: colors.field },
  figureListRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48, paddingVertical: spacing.sm },
  vr: { width: 1, backgroundColor: colors.line },
  card: { backgroundColor: colors.paper, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, padding: spacing.lg },
  cardTint: { backgroundColor: colors.blushSoft, borderColor: colors.blush },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xs, minHeight: 28 },
  link: { minHeight: 34, justifyContent: "center", paddingHorizontal: 14, borderRadius: radii.pill, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine },
  linkText: { fontSize: 14, fontWeight: "800", color: colors.wine },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52, paddingVertical: spacing.sm },
  rowGo: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine },
  empty: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg, paddingHorizontal: spacing.sm },
});

export { Title };
