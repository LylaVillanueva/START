import { ScrollView, StyleSheet, Text, View } from "react-native";
import { TrophyArt } from "../src/components/TrophyArt";
import { ProgressBar } from "../src/components/progress";
import { Icon } from "../src/components/pixel";
import { listTrophies } from "../src/database/repositories/trophy-repository";
import { rankProgress, trophyBlurb } from "../src/features/trophies/trophy-engine";
import { formatPts } from "../src/features/points/points-engine";
import { useFocusData } from "../src/lib/hooks";
import { colors, fonts, radii, spacing, type as t } from "../src/theme";

/**
 * A collection shelf. Locked trophies show their name and what unlocks them
 * (curiosity), with the art in silhouette — never framed as a failure.
 */
export default function TrophiesScreen() {
  const { data } = useFocusData(() => listTrophies());
  const rank = data ? rankProgress(data.trophies, data.lifetimeMinor) : null;
  const unlocked = data?.trophies.filter((trophy) => trophy.qualified_at) ?? [];

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={styles.content}>
      <View style={{ gap: spacing.sm }} accessible accessibilityLabel={`${formatPts(data?.lifetimeMinor ?? 0)} earned all-time. ${rank?.next ? `${formatPts(rank.remainingMinor)} to ${rank.next.name}` : "Every rank unlocked."}`}>
        <Text style={t.overline}>EARNED ALL-TIME</Text>
        <Text style={styles.total}>{formatPts(data?.lifetimeMinor ?? 0)}</Text>
        {rank?.next ? <><ProgressBar ratio={rank.pct / 100} height={10} /><Text style={t.caption}>{formatPts(rank.remainingMinor)} more to unlock {rank.next.name}</Text></> : <Text style={t.caption}>You've unlocked every rank.</Text>}
        <Text style={t.caption}>Ranks come from points you've earned, so spending never takes one away.</Text>
      </View>

      <View style={styles.grid}>
        {data?.trophies.map((trophy) => {
          const isUnlocked = Boolean(trophy.qualified_at);
          const isNext = rank?.next?.id === trophy.id;
          return (
            <View key={trophy.id} style={[styles.card, isNext && styles.cardNext]} accessible accessibilityLabel={`${trophy.name}. ${isUnlocked ? `Unlocked ${new Date(trophy.qualified_at!).toLocaleDateString("en-PH")}` : `Locked. Unlocks at ${formatPts(trophy.threshold_minor)} earned`}`}>
              <TrophyArt id={trophy.id} size={52} locked={!isUnlocked} />
              <Text style={[styles.name, !isUnlocked && { color: colors.muted }]}>{trophy.name}</Text>
              {isUnlocked ? (
                <>
                  <Text style={styles.state}>✓ {new Date(trophy.qualified_at!).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</Text>
                  <Text style={[t.caption, { textAlign: "center" }]}>{trophyBlurb(trophy.id)}</Text>
                </>
              ) : (
                <View style={styles.lockRow}><Icon name="lock" size={12} color={colors.muted} /><Text style={t.caption}>{isNext ? `Next · ${formatPts(trophy.threshold_minor)}` : `At ${formatPts(trophy.threshold_minor)}`}</Text></View>
              )}
            </View>
          );
        })}
      </View>

      {unlocked.length ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={t.heading} accessibilityRole="header">Unlock history</Text>
          {[...unlocked].sort((a, b) => (b.qualified_at ?? "").localeCompare(a.qualified_at ?? "")).map((trophy) => (
            <View key={trophy.id} style={styles.historyRow}>
              <Text style={[t.body, { flex: 1 }]}>{trophy.name}</Text>
              <Text style={t.caption}>{new Date(trophy.qualified_at!).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  total: { fontFamily: fonts.display, fontSize: 32, color: colors.wine, textShadowColor: colors.blush, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  card: { width: "47.5%", alignItems: "center", gap: spacing.xs, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.line },
  cardNext: { borderColor: colors.rose, borderStyle: "dashed" },
  name: { fontFamily: fonts.pixelBold, fontSize: 15, color: colors.ink, textAlign: "center", marginTop: spacing.xs },
  state: { fontFamily: fonts.pixel, fontSize: 12, color: colors.sage },
  lockRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  historyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 40, borderBottomWidth: 1, borderBottomColor: colors.line },
});
