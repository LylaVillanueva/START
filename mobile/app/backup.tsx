import { useState } from "react";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../src/components/Button";
import { Section, StackScreen } from "../src/components/layout";
import { chooseBackupFile, downloadSafetyCopy, restoreFromBackup, saveBackupToFolder } from "../src/features/backup/backup-service";
import { ensureTrophiesSynced } from "../src/database/repositories/trophy-repository";
import { errorMessage, feedback } from "../src/lib/feedback";
import { haptic } from "../src/lib/haptics";
import { colors, radii, spacing, type as t } from "../src/theme";

/** Plain language here: this screen can replace data, so clarity beats personality. */
export default function BackupScreen() {
  const router = useRouter();
  const [busy, setBusy] = useState<"save" | "restore" | null>(null);

  async function save() {
    setBusy("save");
    try {
      const result = await saveBackupToFolder();
      if (result) { haptic.success(); feedback.show({ title: "Backup saved", message: `${result.name} · ${result.sizeKb} KB` }); }
    } catch (e) { feedback.show({ title: "Backup wasn't saved", message: errorMessage(e, "Try choosing a different folder."), tone: "warning" }); }
    finally { setBusy(null); }
  }

  async function restore() {
    setBusy("restore");
    try {
      const check = await chooseBackupFile();
      if (!check) return;
      if (!check.ok) { feedback.show({ title: "Can't use this file", message: check.reason, tone: "warning" }); return; }
      const { counts, backup } = check;
      const detail = `This backup is from ${new Date(backup.exportedAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} and has ${counts.tasks} tasks, ${counts.expenses} purchases, ${counts.goals} goals and ${counts.ideas} ideas.\n\nEverything currently in START will be replaced. A safety copy of your current data is saved on this device first.`;
      const performRestore = async () => {
        try {
          await restoreFromBackup(backup);
          await ensureTrophiesSynced();
          haptic.success();
          feedback.show({ title: "Data restored", message: "START now shows the data from your backup." });
          router.replace("/plan");
        } catch (e) { feedback.show({ title: "Restore didn't finish", message: `${errorMessage(e)} Your data was not changed.`, tone: "warning" }); }
      };
      if (Platform.OS === "web") {
        if (window.confirm(`Replace all current data?\n\n${detail}`)) await performRestore();
      } else {
        Alert.alert("Replace all current data?", detail, [
          { text: "Cancel", style: "cancel" },
          { text: "Replace my data", style: "destructive", onPress: () => { void performRestore(); } },
        ]);
      }
    } catch (e) { feedback.show({ title: "Couldn't open that file", message: errorMessage(e), tone: "warning" }); }
    finally { setBusy(null); }
  }

  return (
    <StackScreen gap={spacing.lg}>
      <Text style={t.body}>START keeps your data only on this phone. If you lose the phone or uninstall START, your data goes with it — unless you have a backup.</Text>

      <Section title="Save a backup">
        <View style={styles.block}>
        <Text style={t.body}>Creates one file with your tasks, points, purchases, budgets, goals, ideas (with photos), trophies and settings. You choose the folder — for example Downloads or a cloud drive folder.</Text>
        <Button title="Save backup file" icon="download" onPress={save} loading={busy === "save"} disabled={busy !== null} />
        </View>
      </Section>

      <Section title="Restore from a backup">
        <View style={styles.block}>
        <Text style={t.body}>Replaces everything in START with the contents of a backup file. You'll see what's in the file and confirm before anything changes.</Text>
        <Button title="Choose backup file" icon="upload" variant="secondary" onPress={restore} loading={busy === "restore"} disabled={busy !== null} />
        </View>
      </Section>

      {Platform.OS === "web" ? <Section title="Before the last restore">
        <View style={styles.block}>
          <Text style={t.body}>START keeps one safety copy in this browser before a restore. Download it here if you need to undo that restore.</Text>
          <Button title="Download safety copy" icon="download" variant="secondary" onPress={async () => {
            try { const saved = await downloadSafetyCopy(); if (!saved) feedback.show({ title: "No safety copy yet", message: "START creates one before the first restore." }); }
            catch (e) { feedback.show({ title: "Couldn't download safety copy", message: errorMessage(e), tone: "warning" }); }
          }} />
        </View>
      </Section> : null}

      <View style={styles.note}>
        <Text style={t.caption}>Backup files are not encrypted. Anyone who has the file can read what's in it, so keep it somewhere private.</Text>
      </View>
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  note: { padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.amberSoft },
});
