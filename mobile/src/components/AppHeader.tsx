import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandStar } from "./progress";
import { Icon } from "./pixel";
import { getPointBreakdown } from "../database/repositories/goal-repository";
import { formatPts } from "../features/points/points-engine";
import { useFeedback } from "../lib/feedback";
import { useResponsiveLayout } from "../lib/useResponsiveLayout";
import { colors, fonts, radii, spacing } from "../theme";

/**
 * The app's top bar on every tab: the START mark on the left and your available points on the right.
 * Information only (no buttons), so it never duplicates a tab. The points refresh when the tab
 * comes into view and after any change START reports (task done, purchase saved, timer stopped…).
 */
export function AppHeader() {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const [available, setAvailable] = useState<number | null>(null);

  const refresh = useCallback(() => { getPointBreakdown().then((points) => setAvailable(points.availableMinor)).catch(() => undefined); }, []);
  useFocusEffect(refresh);
  useEffect(() => useFeedback.subscribe(refresh), [refresh]);

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm, paddingLeft: Math.max(layout.gutter, insets.left), paddingRight: Math.max(layout.gutter, insets.right) }]}>
      <View style={[styles.inner, { maxWidth: layout.maxContentWidth }]}>
        <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="START">
          <BrandStar size={26} />
          <Text style={styles.word} maxFontSizeMultiplier={1.2}>START</Text>
        </View>
        {available === null ? null : (
          <View style={styles.points} accessible accessibilityLabel={`${formatPts(available)} available`}>
            <Icon name="star" size={13} color={colors.wine} />
            <Text style={styles.pointsText} maxFontSizeMultiplier={1.3}>{formatPts(available)}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.cream, borderBottomWidth: 2, borderBottomColor: colors.blush, paddingBottom: spacing.sm, alignItems: "center" },
  inner: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  word: { fontFamily: fonts.display, fontSize: 22, color: colors.wine, letterSpacing: 1 },
  points: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, minHeight: 32, borderRadius: radii.pill, backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine },
  pointsText: { fontSize: 15, fontWeight: "800", color: colors.ink, fontVariant: ["tabular-nums"] },
});
