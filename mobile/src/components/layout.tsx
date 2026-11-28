import type { PropsWithChildren, ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewProps, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type Sprite, PixelSprite } from "./pixel";
import { Button } from "./Button";
import { Body, Heading, Title } from "./typography";
import { colors, fonts, spacing, touch, type as t } from "../theme";

/** Tab screen: safe area, scrolling content, a pixel title and an optional trailing control. */
export function TabScreen({ title, kicker, trailing, children, scrollProps, contentStyle }: PropsWithChildren<{ title?: string; kicker?: string; trailing?: ReactNode; scrollProps?: ScrollViewProps; contentStyle?: StyleProp<ViewStyle> }>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[{ paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxxl }, styles.content, contentStyle]} showsVerticalScrollIndicator={false} {...scrollProps}>
        {title || kicker || trailing ? (
          <View style={styles.titleRow}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              {kicker ? <Text style={t.overline}>{kicker}</Text> : null}
              {title ? <Title>{title}</Title> : null}
            </View>
            {trailing}
          </View>
        ) : null}
        {children}
      </ScrollView>
    </View>
  );
}

/** Stack screen with a form: keyboard-safe scroll plus a pinned action bar. */
export function FormScreen({ children, footer }: PropsWithChildren<{ footer?: ReactNode }>) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, styles.form]}>{children}</ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

/** Content section: a heading and optional link, no surrounding box. */
export function Section({ title, action, children, style }: PropsWithChildren<{ title: string; action?: { label: string; onPress: () => void; hint?: string }; style?: StyleProp<ViewStyle> }>) {
  return (
    <View style={[{ gap: spacing.md }, style]}>
      <View style={styles.sectionHead}>
        <Heading style={{ flex: 1 }}>{title}</Heading>
        {action ? <LinkButton label={action.label} onPress={action.onPress} hint={action.hint} /> : null}
      </View>
      {children}
    </View>
  );
}

export function LinkButton({ label, onPress, hint }: { label: string; onPress: () => void; hint?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label} accessibilityHint={hint} hitSlop={8} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Text style={styles.linkText}>{label}</Text>
      <Icon name="chevronRight" size={12} color={colors.roseText} />
    </Pressable>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: 1, backgroundColor: colors.line, marginLeft: inset }} />;
}

/** Tappable list row with leading visual, text and trailing value. */
export function Row({ title, subtitle, leading, trailing, onPress, accessibilityLabel, accessibilityHint }: { title: string; subtitle?: string; leading?: ReactNode; trailing?: ReactNode; onPress?: () => void; accessibilityLabel?: string; accessibilityHint?: string }) {
  const content = (
    <>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={t.bodyStrong} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text style={t.caption} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {trailing}
      {onPress ? <Icon name="chevronRight" size={12} color={colors.muted} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row} accessible accessibilityLabel={accessibilityLabel}>{content}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} accessibilityHint={accessibilityHint} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.blushSoft }]}>{content}</Pressable>;
}

/**
 * Empty states explain why the space is empty, what to do, and why it helps.
 * Each feature passes its own sprite so they don't all look the same.
 */
export function EmptyState({ sprite, title, body, action, compact }: { sprite?: Sprite; title: string; body: string; action?: { label: string; onPress: () => void }; compact?: boolean }) {
  return (
    <View style={[styles.empty, compact && { paddingVertical: spacing.lg }]}>
      {sprite ? <PixelSprite sprite={sprite} size={compact ? 40 : 56} palette={{ "#": colors.rose, a: colors.rose, b: colors.blush, w: colors.white, c: colors.roseStrong }} /> : null}
      <Text style={[t.subheading, { textAlign: "center" }]}>{title}</Text>
      <Body style={{ textAlign: "center", color: colors.muted }}>{body}</Body>
      {action ? <Button title={action.label} onPress={action.onPress} variant="secondary" compact style={{ alignSelf: "center", marginTop: spacing.xs }} /> : null}
    </View>
  );
}

/** Small labelled figure used where several numbers must be told apart. */
export function Figure({ label, value, caption, tone = "ink" }: { label: string; value: string; caption?: string; tone?: "ink" | "rose" | "wine" | "sage" | "amber" }) {
  const color = { ink: colors.ink, rose: colors.roseText, wine: colors.wine, sage: colors.sage, amber: colors.amber }[tone];
  return (
    <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${label}: ${value}${caption ? `. ${caption}` : ""}`}>
      <Text style={t.overline} numberOfLines={2}>{label}</Text>
      <Text style={[styles.figure, { color }]} maxFontSizeMultiplier={1.4} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {caption ? <Text style={[t.caption, { fontSize: 12 }]}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { paddingHorizontal: spacing.xl - 4, gap: spacing.xl },
  form: { paddingTop: spacing.lg, paddingBottom: spacing.xxxl },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  footer: { paddingHorizontal: spacing.xl - 4, paddingTop: spacing.md, backgroundColor: colors.cream, borderTopWidth: 1, borderTopColor: colors.line, gap: spacing.sm },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  link: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: touch.min },
  linkText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.roseText },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, paddingVertical: spacing.sm },
  empty: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.lineStrong, borderRadius: 8 },
  figure: { fontFamily: fonts.pixelBold, fontSize: 20, lineHeight: 26 },
});

export { Title };
