import { StyleSheet, Text, View } from "react-native";
import { TrophyArt } from "../src/components/TrophyArt";
import { Divider, Section, StackScreen } from "../src/components/layout";
import { useResponsiveLayout } from "../src/lib/useResponsiveLayout";
import { PocketBand } from "../src/components/PocketHero";
import { ProgressBar } from "../src/components/progress";
import { Icon } from "../src/components/pixel";
import { listTrophies } from "../src/database/repositories/trophy-repository";
import { rankProgress, trophyBlurb } from "../src/features/trophies/trophy-engine";
import { formatPts } from "../src/features/points/points-engine";
import { useFocusData } from "../src/lib/hooks";
import { colors, radii, spacing, type as t } from "../src/theme";

/** The most columns that fit and leave no half-empty last row (6 trophies: 3 + 3, not 4 + 2). */
function evenColumns(count: number, max: number) {
  if (count <= max) return Math.max(1, count);
  for (let columns = max; columns > 1; columns--) if (count % columns === 0) return columns;
  return max;
}

/**
 * A collection shelf. Locked trophies show their name and what unlocks them
 * (curiosity), with the art in silhouette — never framed as a failure.
 */
export default function TrophiesScreen() {
  const { data } = useFocusData(() => listTrophies());
  const rank = data ? rankProgress(data.trophies, data.lifetimeMinor) : null;
  const unlocked = data?.trophies.filter((trophy) => trophy.qualified_at) ?? [];
  // Columns follow the width actually available (and the text size), not the device model.
  const { trophyColumns: maxColumns, contentWidth } = useResponsiveLayout();
  const trophyColumns = evenColumns(data?.trophies.length ?? 0, maxColumns);
  const cardWidth = Math.floor((contentWidth - spacing.md * (trophyColumns - 1)) / trophyColumns);

  return (
    <StackScreen gap={spacing.lg}>
      <View style={styles.band}><PocketBand scene="trophies" pose="explorer" artWidth={Math.min(contentWidth - 2, 384)} /></View>
      <View style={styles.summary} accessible accessibilityLabel={`${formatPts(data?.lifetimeMinor ?? 0)} earned all-time. ${rank?.next ? `${formatPts(rank.remainingMinor)} to ${rank.next.name}` : "Every rank unlocked."}`}>
        <Text style={t.overline}>Earned all-time</Text>
        <Text style={styles.total}>{formatPts(data?.lifetimeMinor ?? 0)}</Text>
        {rank?.next ? <><ProgressBar ratio={rank.pct / 100} height={10} /><Text style={t.caption}>{formatPts(rank.remainingMinor)} more to unlock {rank.next.name}</Text></> : <Text style={t.caption}>You've unlocked every rank.</Text>}
        <Text style={t.caption}>Ranks come from points you've earned, so spending never takes one away.</Text>
      </View>

      <View style={styles.grid}>
        {data?.trophies.map((trophy) => {
          const isUnlocked = Boolean(trophy.qualified_at);
          const isNext = rank?.next?.id === trophy.id;
          return (
            <View key={trophy.id} style={[styles.card, { width: cardWidth }, trophyColumns === 1 && styles.cardWide, isNext && styles.cardNext]} accessible accessibilityLabel={`${trophy.name}. ${isUnlocked ? `Unlocked ${new Date(trophy.qualified_at!).toLocaleDateString("en-PH")}` : `Locked. Unlocks at ${formatPts(trophy.threshold_minor)} earned`}`}>
              <TrophyArt id={trophy.id} size={trophyColumns === 1 ? 44 : 52} locked={!isUnlocked} />
              <View style={trophyColumns === 1 ? styles.wideText : styles.tallText}>
              <Text style={[styles.name, trophyColumns === 1 && { textAlign: "left", marginTop: 0 }, !isUnlocked && { color: colors.muted }]}>{trophy.name}</Text>
              {isUnlocked ? (
                <>
                  <Text style={styles.state}>✓ {new Date(trophy.qualified_at!).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</Text>
                  <Text style={[t.caption, { textAlign: trophyColumns === 1 ? "left" : "center" }]}>{trophyBlurb(trophy.id)}</Text>
                </>
              ) : (
                <View style={styles.lockRow}><Icon name="lock" size={12} color={colors.muted} /><Text style={t.caption}>{isNext ? `Next · ${formatPts(trophy.threshold_minor)}` : `At ${formatPts(trophy.threshold_minor)}`}</Text></View>
              )}
              </View>
            </View>
          );
        })}
      </View>

      {unlocked.length ? (
        <Section title="Unlock history">
          {[...unlocked].sort((a, b) => (b.qualified_at ?? "").localeCompare(a.qualified_at ?? "")).map((trophy, index) => (
            <View key={trophy.id}>
              {index ? <Divider /> : null}
              <View style={styles.historyRow}>
                <Text style={[t.body, { flex: 1 }]}>{trophy.name}</Text>
                <Text style={t.caption}>{new Date(trophy.qualified_at!).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</Text>
              </View>
            </View>
          ))}
        </Section>
      ) : null}
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  band: { borderRadius: radii.lg, overflow: "hidden", borderWidth: 1, borderColor: colors.line, marginBottom: -spacing.sm },
  summary: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  total: { fontWeight: "800", fontVariant: ["tabular-nums"], fontSize: 32, color: colors.wine },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  card: { alignItems: "center", gap: spacing.xs, padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  cardWide: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  tallText: { alignItems: "center", gap: spacing.xs },
  wideText: { flex: 1, alignItems: "flex-start", gap: 2 },
  cardNext: { borderColor: colors.rose, borderStyle: "dashed" },
  name: { fontWeight: "700", fontSize: 15, color: colors.ink, textAlign: "center", marginTop: spacing.xs },
  state: { fontWeight: "600", fontSize: 12, color: colors.sage },
  lockRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  historyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48 },
});
