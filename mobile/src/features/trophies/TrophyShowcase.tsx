import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../../components/Button";
import { TrophyArt } from "../../components/TrophyArt";
import { ProgressBar } from "../../components/progress";
import type { TrophyRecord } from "../../database/repositories/trophy-repository";
import { rankProgress } from "./trophy-engine";
import { formatPts } from "../points/points-engine";
import { colors, radii, spacing, type as t } from "../../theme";

/**
 * The trophy case, given pride of place: the current rank's trophy large, how far the next
 * one is, and the whole shelf (locked ones in silhouette). Read-only; it opens the Trophies page.
 */
export function TrophyShowcase({ trophies, lifetimeMinor }: { trophies: TrophyRecord[]; lifetimeMinor: number }) {
  const router = useRouter();
  const rank = rankProgress(trophies, lifetimeMinor);
  const unlocked = trophies.filter((trophy) => trophy.qualified_at).length;
  const summary = `${rank.current?.name ?? "No rank yet"}. ${unlocked} of ${trophies.length} trophies. ${rank.next ? `${formatPts(rank.remainingMinor)} to ${rank.next.name}` : "Every rank unlocked"}.`;

  return (
    <View style={styles.case}>
      <View style={styles.top} accessible accessibilityLabel={summary}>
        <View style={styles.spotlight}><TrophyArt id={rank.current?.id ?? "beginner"} size={72} locked={!rank.current} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={t.overline}>My trophies · {unlocked} of {trophies.length}</Text>
          <Text style={styles.rank}>{rank.current?.name ?? "Your first trophy awaits"}</Text>
          <Text style={styles.total}>{formatPts(lifetimeMinor)} earned all-time</Text>
        </View>
      </View>

      {rank.next ? (
        <View style={{ gap: spacing.xs }}>
          <View style={styles.track}><ProgressBar ratio={rank.pct / 100} height={12} tone="rose" accessibilityLabel={`${rank.pct} percent of the way to ${rank.next.name}`} /></View>
          <Text style={styles.next}>{formatPts(rank.remainingMinor)} more to unlock <Text style={styles.nextName}>{rank.next.name}</Text></Text>
        </View>
      ) : <Text style={styles.next}>You've unlocked every rank.</Text>}

      <View style={styles.shelf} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {trophies.map((trophy) => (
            <View key={trophy.id} style={styles.slotColumn}>
              <View style={[styles.slot, trophy.qualified_at ? styles.slotOn : null]}>
                <TrophyArt id={trophy.id} size={36} locked={!trophy.qualified_at} />
              </View>
            </View>
          ))}
      </View>

      <Button title="See all trophies" icon="star" variant="secondary" compact onPress={() => router.push("/trophies")} />
    </View>
  );
}

const styles = StyleSheet.create({
  case: { gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.blushSoft, borderWidth: 2, borderColor: colors.wine, borderBottomWidth: 5 },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  spotlight: { padding: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.blush },
  rank: { fontSize: 24, lineHeight: 30, fontWeight: "800", color: colors.wine },
  total: { fontSize: 15, fontWeight: "700", color: colors.ink },
  next: { fontSize: 15, lineHeight: 21, color: colors.ink },
  nextName: { fontWeight: "800", color: colors.wine },
  track: { padding: 2, borderRadius: radii.pill, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.wine },
  // Three per row, so six trophies sit as an even 3 + 3 on every phone.
  shelf: { flexDirection: "row", flexWrap: "wrap", rowGap: spacing.sm },
  slotColumn: { width: `${100 / 3}%`, alignItems: "center" },
  slot: { padding: 6, borderRadius: radii.md, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, opacity: 0.75 },
  slotOn: { borderColor: colors.wine, borderWidth: 1.5, opacity: 1 },
});
