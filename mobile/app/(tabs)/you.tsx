import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { Card, Columns, TabScreen, Section, Divider, FigureGroup, Row } from "../../src/components/layout";
import { ChoiceGroup, ToggleRow } from "../../src/components/fields";
import { Icon } from "../../src/components/pixel";
import { TrophyShowcase } from "../../src/features/trophies/TrophyShowcase";
import { StartyAvatar } from "../../src/components/starty/Starty";
import { getBooleanSetting, getProfile, getSetting, setBooleanSetting, setDisplayName, setSetting, SETTINGS } from "../../src/database/repositories/settings-repository";
import { listTrophies } from "../../src/database/repositories/trophy-repository";
import { taskStats } from "../../src/database/repositories/task-repository";
import { ideaCount } from "../../src/database/repositories/idea-repository";
import { rankProgress } from "../../src/features/trophies/trophy-engine";
import { DEFAULT_SOCIAL_RATE_MINOR, SOCIAL_RATE_OPTIONS_MINOR } from "../../src/features/timer/timer-engine";
import { formatPts } from "../../src/features/points/points-engine";
import { getProfilePhotoUri, removeProfilePhoto, saveProfilePhoto } from "../../src/features/profile/profile-photo";
import { WebStoragePanel } from "../../src/features/backup/WebStoragePanel";
import { pickPhoto } from "../../src/features/ideas/photo-storage";
import { useFocusData } from "../../src/lib/hooks";
import { useHapticsPreference } from "../../src/lib/haptics";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { ask } from "../../src/lib/choice";
import { colors, spacing, type as t, inputReset } from "../../src/theme";
import { Button } from "../../src/components/Button";
import { useAppLockSession } from "../../src/features/app-lock/app-lock-session";

/** A personal record of the journey, then preferences grouped by what they affect. */
export default function YouScreen() {
  const router = useRouter();
  const haptics = useHapticsPreference();
  const appLockEnabled = useAppLockSession((state) => state.enabled);
  const { data, reload } = useFocusData(async () => {
    const [profile, trophies, stats, ideas, rate, deduct, photo] = await Promise.all([getProfile(), listTrophies(), taskStats(), ideaCount(), getSetting(SETTINGS.socialRateMinor, String(DEFAULT_SOCIAL_RATE_MINOR)), getBooleanSetting(SETTINGS.socialDeductPoints, true), getProfilePhotoUri()]);
    return { profile, trophies, stats, ideas, rate, deduct, photo };
  });
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState("");
  useEffect(() => { if (data) setName(data.profile.displayName); }, [data]);

  const rank = data ? rankProgress(data.trophies.trophies, data.trophies.lifetimeMinor) : null;
  const since = data ? new Date(data.profile.createdAt).toLocaleDateString("en-PH", { month: "long", year: "numeric" }) : "";

  /** Settings save immediately; if one fails, say so instead of silently showing the wrong state. */
  async function saveSetting(write: () => Promise<void>) {
    try { await write(); await reload(); }
    catch (e) { feedback.show({ title: "Couldn't change that setting", message: errorMessage(e), tone: "warning" }); await reload(); }
  }

  async function saveName() {
    try { await setDisplayName(name); setEditingName(false); feedback.show({ title: name.trim() ? `Hi, ${name.trim()}!` : "Name cleared" }); reload(); }
    catch (e) { feedback.show({ title: "Couldn't save your name", message: errorMessage(e), tone: "warning" }); }
  }

  async function changePhoto(source: "library" | "camera") {
    try {
      const picked = await pickPhoto(source, { square: true });
      if (!picked) return;
      await saveProfilePhoto(picked);
      feedback.show({ title: "Profile picture saved" });
      reload();
    } catch (e) { feedback.show({ title: "Profile picture not changed", message: errorMessage(e), tone: "warning" }); }
  }

  async function deletePhoto() {
    try { await removeProfilePhoto(); feedback.show({ title: "Profile picture removed" }); reload(); }
    catch (e) { feedback.show({ title: "Couldn't remove the picture", message: errorMessage(e), tone: "warning" }); }
  }

  function photoOptions() {
    ask("Profile picture", "It stays on this phone and is included in your backups.", [
      { text: "Choose from photos", onPress: () => changePhoto("library") },
      { text: "Take a photo", onPress: () => changePhoto("camera") },
      ...(data?.photo ? [{ text: "Remove picture", style: "destructive" as const, onPress: deletePhoto }] : []),
      { text: "Cancel", style: "cancel" as const },
    ]);
  }

  return (
    <TabScreen scene="you" pose="explorer" kicker="Your adventure" title="YOU" subtitle={rank?.current ? `${rank.current.name} · ${formatPts(data?.trophies.lifetimeMinor ?? 0)} earned all-time` : undefined}>
      <Columns main={<>
      <Card style={styles.identity}>
        <Pressable onPress={photoOptions} accessibilityRole="button" accessibilityLabel={data?.photo ? "Profile picture. Change" : "Add a profile picture"} hitSlop={6} style={({ pressed }) => pressed && { opacity: 0.8 }}>
          {data?.photo ? <Image source={{ uri: data.photo }} style={styles.photo} /> : <StartyAvatar pose="waving" size={64} />}
          <View style={styles.photoBadge}><Icon name={data?.photo ? "edit" : "plus"} size={12} color={colors.wine} /></View>
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          {editingName ? (
            <View style={styles.nameEdit}>
              <TextInput value={name} onChangeText={setName} autoFocus maxLength={40} placeholder="Your name" placeholderTextColor={colors.muted} returnKeyType="done" onSubmitEditing={saveName} accessibilityLabel="Your name" style={styles.nameInput} />
              {/* The buttons get their own row so a long name or a narrow phone can't push Save off-screen. */}
              <View style={styles.nameActions}>
                <Button title="Save" compact onPress={saveName} style={{ flex: 1 }} />
                <Button title="Cancel" variant="quiet" compact onPress={() => { setName(data?.profile.displayName ?? ""); setEditingName(false); }} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <Pressable onPress={() => setEditingName(true)} accessibilityRole="button" accessibilityLabel={`Name: ${data?.profile.displayName || "not set"}. Edit`} style={styles.nameRow}>
              <Text style={styles.name}>{data?.profile.displayName || "Add your name"}</Text>
              <Icon name="edit" size={14} color={colors.roseText} />
            </Pressable>
          )}
          <Text style={t.caption}>With START since {since}</Text>
        </View>
      </Card>

      {data ? <TrophyShowcase trophies={data.trophies.trophies} lifetimeMinor={data.trophies.lifetimeMinor} /> : null}

      <Section title="Your journey">
        <FigureGroup figures={[
          { label: "Earned all-time", value: formatPts(data?.trophies.lifetimeMinor ?? 0), tone: "rose" },
          { label: "Tasks done", value: (data?.stats.completedTasks ?? 0).toLocaleString("en-PH") },
        ]} />
        <FigureGroup style={{ marginTop: spacing.sm }} figures={[
          { label: "Days with a win", value: (data?.stats.activeDays ?? 0).toLocaleString("en-PH") },
          { label: "Ideas saved", value: (data?.ideas ?? 0).toLocaleString("en-PH") },
        ]} />
      </Section>

      </>} side={<>
      {/* Personal progress above, settings below: a heading marks where one ends and the other begins. */}
      <Text style={[t.heading, styles.settingsHeading]} accessibilityRole="header">Settings</Text>
      <Section title="Feedback & accessibility">
        <ToggleRow title="Vibration feedback" description="A small buzz when you finish something or save a record." value={haptics.enabled} onValueChange={(value) => saveSetting(async () => { await setBooleanSetting(SETTINGS.hapticsEnabled, value); haptics.setEnabled(value); })} />
        <Divider />
        <Text style={[t.caption, { paddingVertical: spacing.sm }]}>Text size, Bold Text, Reduce Motion and VoiceOver follow your phone's Accessibility settings. START adjusts to them; there's nothing to turn on here.</Text>
      </Section>

      <Section title="Social media timer">
        <ToggleRow title="Social time reduces points" description="When on, each full minute on the social media timer comes off your points. When off, time is only tracked." value={data?.deduct ?? true} onValueChange={(value) => saveSetting(() => setBooleanSetting(SETTINGS.socialDeductPoints, value))} />
        {data?.deduct ? (
          <View style={{ gap: spacing.sm, paddingTop: spacing.sm }}>
            <ChoiceGroup label="Points per minute of social time" value={data.rate} onChange={(value) => saveSetting(() => setSetting(SETTINGS.socialRateMinor, value))} options={SOCIAL_RATE_OPTIONS_MINOR.map((minor) => ({ value: String(minor), label: formatPts(minor) }))} />
            <Text style={t.caption}>Changes apply to the next session you start.</Text>
          </View>
        ) : null}
      </Section>

      {/* Budget, goals and points history live on Money; here only what's about your data. */}
      <Section title="Your data">
        <Row title="Backup & restore" subtitle="Save a copy of your data, or bring one back" onPress={() => router.push("/backup")} />
        <Divider />
        <Row title="Optional app lock" subtitle={appLockEnabled ? "PIN and recovery settings" : "Add a PIN for casual privacy"} onPress={() => router.push("/app-lock")} />
      </Section>
      <WebStoragePanel />
      <Text style={[t.caption, { paddingHorizontal: spacing.xs, marginTop: -spacing.md }]}>Everything you add stays on this phone. START has no account and sends nothing to the internet.</Text>

      <Text style={[t.caption, { textAlign: "center" }]}>START {Constants.expoConfig?.version ?? ""} · made for your everyday</Text>
      </>} />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  settingsHeading: { marginBottom: -spacing.md, paddingHorizontal: spacing.xs },
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  photo: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: colors.blush, backgroundColor: colors.blushSoft },
  photoBadge: { position: "absolute", right: -4, bottom: -4, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.wine },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44 },
  name: { fontWeight: "700", fontSize: 22, color: colors.ink },
  nameEdit: { gap: spacing.sm },
  nameInput: { ...inputReset, width: "100%", minWidth: 0, fontWeight: "700", fontSize: 20, color: colors.ink, borderBottomWidth: 2, borderBottomColor: colors.rose, paddingVertical: 4 },
  nameActions: { flexDirection: "row", gap: spacing.sm },
});
