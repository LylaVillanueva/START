import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../src/components/Button";
import { Divider } from "../src/components/layout";
import { chooseBackupFile, restoreFromBackup, saveBackupToFolder } from "../src/features/backup/backup-service";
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
      if (!check.ok) { Alert.alert("Can't use this file", check.reason); return; }
      const { counts, backup } = check;
      Alert.alert(
        "Replace all current data?",
        `This backup is from ${new Date(backup.exportedAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} and has ${counts.tasks} tasks, ${counts.expenses} purchases, ${counts.goals} goals and ${counts.ideas} ideas.\n\nEverything currently in START will be replaced. A safety copy of your current data is kept on this phone first.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Replace my data", style: "destructive", onPress: async () => {
            try {
              await restoreFromBackup(backup);
              await ensureTrophiesSynced();
              haptic.success();
              feedback.show({ title: "Data restored", message: "START now shows the data from your backup." });
              router.replace("/plan");
            } catch (e) { Alert.alert("Restore didn't finish", `${errorMessage(e)}\n\nYour data was not changed.`); }
          } },
        ],
      );
    } catch (e) { feedback.show({ title: "Couldn't open that file", message: errorMessage(e), tone: "warning" }); }
    finally { setBusy(null); }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.cream }} contentContainerStyle={styles.content}>
      <Text style={t.body}>START keeps your data only on this phone. If you lose the phone or uninstall START, your data goes with it — unless you have a backup.</Text>

      <View style={styles.block}>
        <Text style={t.heading} accessibilityRole="header">Save a backup</Text>
        <Text style={t.body}>Creates one file with your tasks, points, purchases, budgets, goals, ideas (with photos), trophies and settings. You choose the folder — for example Downloads or a cloud drive folder.</Text>
        <Button title="Save backup file" icon="download" onPress={save} loading={busy === "save"} disabled={busy !== null} />
      </View>

      <Divider />

      <View style={styles.block}>
        <Text style={t.heading} accessibilityRole="header">Restore from a backup</Text>
        <Text style={t.body}>Replaces everything in START with the contents of a backup file. You'll see what's in the file and confirm before anything changes.</Text>
        <Button title="Choose backup file" icon="upload" variant="secondary" onPress={restore} loading={busy === "restore"} disabled={busy !== null} />
      </View>

      <View style={styles.note}>
        <Text style={t.caption}>Backup files are not encrypted. Anyone who has the file can read what's in it, so keep it somewhere private.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  block: { gap: spacing.md },
  note: { padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.amberSoft },
});
