import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { TabScreen, Section, Divider, Figure, Row } from "../../src/components/layout";
import { ChoiceGroup, ToggleRow } from "../../src/components/fields";
import { Icon } from "../../src/components/pixel";
import { ProgressBar } from "../../src/components/progress";
import { TrophyArt } from "../../src/components/TrophyArt";
import { getBooleanSetting, getProfile, getSetting, setBooleanSetting, setDisplayName, setSetting, SETTINGS } from "../../src/database/repositories/settings-repository";
import { listTrophies } from "../../src/database/repositories/trophy-repository";
import { taskStats } from "../../src/database/repositories/task-repository";
import { ideaCount } from "../../src/database/repositories/idea-repository";
import { rankProgress } from "../../src/features/trophies/trophy-engine";
import { DEFAULT_SOCIAL_RATE_MINOR, SOCIAL_RATE_OPTIONS_MINOR } from "../../src/features/timer/timer-engine";
import { formatPts } from "../../src/features/points/points-engine";
import { useFocusData } from "../../src/lib/hooks";
import { useHapticsPreference } from "../../src/lib/haptics";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { colors, fonts, radii, spacing, type as t } from "../../src/theme";

/** A personal record of the journey, then preferences grouped by what they affect. */
export default function YouScreen() {
  const router = useRouter();
  const haptics = useHapticsPreference();
  const { data, reload } = useFocusData(async () => {
    const [profile, trophies, stats, ideas, rate, deduct] = await Promise.all([getProfile(), listTrophies(), taskStats(), ideaCount(), getSetting(SETTINGS.socialRateMinor, String(DEFAULT_SOCIAL_RATE_MINOR)), getBooleanSetting(SETTINGS.socialDeductPoints, true)]);
    return { profile, trophies, stats, ideas, rate, deduct };
  });
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState("");
  useEffect(() => { if (data) setName(data.profile.displayName); }, [data]);

  const rank = data ? rankProgress(data.trophies.trophies, data.trophies.lifetimeMinor) : null;
  const unlockedCount = data?.trophies.trophies.filter((trophy) => trophy.qualified_at).length ?? 0;
  const since = data ? new Date(data.profile.createdAt).toLocaleDateString("en-PH", { month: "long", year: "numeric" }) : "";

  async function saveName() {
    try { await setDisplayName(name); setEditingName(false); feedback.show({ title: name.trim() ? `Hi, ${name.trim()}!` : "Name cleared" }); reload(); }
    catch (e) { feedback.show({ title: "Couldn't save your name", message: errorMessage(e), tone: "warning" }); }
  }

  return (
    <TabScreen title="YOU">
      <View style={styles.identity}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{data?.profile.displayName ? data.profile.displayName[0].toUpperCase() : "★"}</Text></View>
        <View style={{ flex: 1, gap: 2 }}>
          {editingName ? (
            <View style={styles.nameEdit}>
              <TextInput value={name} onChangeText={setName} autoFocus maxLength={40} placeholder="Your name" placeholderTextColor={colors.muted} returnKeyType="done" onSubmitEditing={saveName} accessibilityLabel="Your name" style={styles.nameInput} />
              <Pressable onPress={saveName} accessibilityRole="button" style={styles.nameSave}><Text style={styles.nameSaveText}>Save</Text></Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setEditingName(true)} accessibilityRole="button" accessibilityLabel={`Name: ${data?.profile.displayName || "not set"}. Edit`} style={styles.nameRow}>
              <Text style={styles.name}>{data?.profile.displayName || "Add your name"}</Text>
              <Icon name="edit" size={14} color={colors.roseText} />
            </Pressable>
          )}
          <Text style={t.caption}>With START since {since}</Text>
        </View>
      </View>

      <Section title="Your journey">
        <View style={styles.figures}>
          <Figure label="EARNED ALL-TIME" value={formatPts(data?.trophies.lifetimeMinor ?? 0)} tone="rose" />
          <Figure label="TASKS DONE" value={String(data?.stats.completedTasks ?? 0)} />
        </View>
        <View style={styles.figures}>
          <Figure label="DAYS WITH A WIN" value={String(data?.stats.activeDays ?? 0)} />
          <Figure label="IDEAS SAVED" value={String(data?.ideas ?? 0)} />
        </View>
      </Section>

      <Pressable onPress={() => router.push("/trophies")} accessibilityRole="button" accessibilityLabel={`Trophies: ${unlockedCount} unlocked. ${rank?.next ? `${formatPts(rank.remainingMinor)} to ${rank.next.name}` : "All ranks unlocked"}`} style={({ pressed }) => [styles.trophy, pressed && { opacity: 0.8 }]}>
        <TrophyArt id={rank?.current?.id ?? "beginner"} size={44} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={t.overline}>CURRENT RANK · {unlockedCount} OF {data?.trophies.trophies.length ?? 0}</Text>
          <Text style={t.subheading}>{rank?.current?.name ?? "—"}</Text>
          {rank?.next ? <><ProgressBar ratio={rank.pct / 100} height={8} /><Text style={t.caption}>{formatPts(rank.remainingMinor)} to {rank.next.name}</Text></> : <Text style={t.caption}>Every rank unlocked.</Text>}
        </View>
        <Icon name="chevronRight" size={12} color={colors.muted} />
      </Pressable>

      <Section title="Preferences">
        <ToggleRow title="Vibration feedback" description="A small buzz when you finish something or save a record." value={haptics.enabled} onValueChange={async (value) => { haptics.setEnabled(value); await setBooleanSetting(SETTINGS.hapticsEnabled, value); }} />
        <Divider />
        <ToggleRow title="Social time reduces points" description="When on, each full minute on the social media timer comes off your points. When off, time is only tracked." value={data?.deduct ?? true} onValueChange={async (value) => { await setBooleanSetting(SETTINGS.socialDeductPoints, value); reload(); }} />
        {data?.deduct ? (
          <ChoiceGroup label="Points per minute of social time" value={data.rate} onChange={async (value) => { await setSetting(SETTINGS.socialRateMinor, value); reload(); }} options={SOCIAL_RATE_OPTIONS_MINOR.map((minor) => ({ value: String(minor), label: formatPts(minor) }))} />
        ) : null}
        <Text style={t.caption}>Timer changes apply to the next session you start.</Text>
        <Divider />
        <Row title="Budget & point rules" subtitle="Monthly budget, category limits, which purchases reduce points" onPress={() => router.push("/budget")} />
      </Section>

      <Section title="Your data">
        <Text style={t.body}>Everything you add stays on this phone. START has no account and sends nothing to the internet.</Text>
        <View>
          <Row title="Backup & restore" subtitle="Save a copy of your data, or bring one back" onPress={() => router.push("/backup")} />
          <Divider />
          <Row title="Points history" subtitle="Every point earned and spent" onPress={() => router.push("/points")} />
          <Divider />
          <Row title="Savings goals" subtitle="Everything you're saving for" onPress={() => router.push("/goals")} />
        </View>
      </Section>

      <Text style={[t.caption, { textAlign: "center" }]}>START {Constants.expoConfig?.version ?? ""} · made for your everyday</Text>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.lg, marginTop: -spacing.sm },
  avatar: { width: 64, height: 64, borderRadius: radii.md, backgroundColor: colors.blushSoft, borderWidth: 2, borderColor: colors.blush, borderBottomWidth: 4, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.display, fontSize: 28, color: colors.roseText },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 36 },
  name: { fontFamily: fonts.pixelBold, fontSize: 22, color: colors.ink },
  nameEdit: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  nameInput: { flex: 1, fontFamily: fonts.pixelBold, fontSize: 20, color: colors.ink, borderBottomWidth: 2, borderBottomColor: colors.rose, paddingVertical: 4 },
  nameSave: { paddingHorizontal: spacing.md, minHeight: 36, justifyContent: "center", backgroundColor: colors.roseStrong, borderRadius: radii.sm },
  nameSaveText: { fontFamily: fonts.pixelBold, color: colors.white },
  figures: { flexDirection: "row", gap: spacing.lg },
  trophy: { flexDirection: "row", alignItems: "center", gap: spacing.lg, padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.line, borderBottomWidth: 4, borderBottomColor: colors.blush },
});
