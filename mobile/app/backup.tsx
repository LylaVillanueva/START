import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../src/components/Button";
import { Section, StackScreen } from "../src/components/layout";
import { TextField } from "../src/components/fields";
import { chooseBackupFile, downloadSafetyCopy, restoreFromBackup, saveBackupToFolder, savePlaintextBackupToFolder } from "../src/features/backup/backup-service";
import { decryptBackup, type EncryptedBackupEnvelope } from "../src/features/backup/encrypted-backup";
import type { BackupFile } from "../src/features/backup/backup-format";
import { CURRENT_SCHEMA_VERSION } from "../src/database/migrations/001_initial";
import { ensureTrophiesSynced } from "../src/database/repositories/trophy-repository";
import { errorMessage, feedback } from "../src/lib/feedback";
import { ask } from "../src/lib/choice";
import { haptic } from "../src/lib/haptics";
import { colors, radii, spacing, type as t } from "../src/theme";

/** Backup files hold private records; encrypted export is the primary path. */
export default function BackupScreen() {
  const router = useRouter();
  const [busy, setBusy] = useState<"save" | "plain" | "restore" | null>(null);
  const [exportPassword, setExportPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pendingEncrypted, setPendingEncrypted] = useState<EncryptedBackupEnvelope | null>(null);
  const [restorePassword, setRestorePassword] = useState("");

  function clearExportPassword() { setExportPassword(""); setConfirmPassword(""); }

  async function saveEncrypted() {
    if (exportPassword.normalize("NFC") !== confirmPassword.normalize("NFC")) {
      feedback.show({ title: "Passwords don't match", message: "Enter the same backup password in both fields.", tone: "warning" });
      return;
    }
    setBusy("save");
    try {
      const result = await saveBackupToFolder(exportPassword);
      if (result) { haptic.success(); feedback.show({ title: "Encrypted backup saved", message: `${result.name} · ${result.sizeKb} KB` }); }
    } catch (e) { feedback.show({ title: "Backup wasn't saved", message: errorMessage(e, "Try choosing a different folder."), tone: "warning" }); }
    finally { clearExportPassword(); setBusy(null); }
  }

  async function savePlaintext() {
    ask("Save an unencrypted backup?", "Anyone who can open this file can read your tasks, notes, purchases, ideas, settings, and photos.", [
      { text: "Cancel", style: "cancel" },
      { text: "Save unencrypted file", style: "destructive", onPress: () => { void writePlaintext(); } },
    ]);
  }

  async function writePlaintext() {
    setBusy("plain");
    try {
      const result = await savePlaintextBackupToFolder();
      if (result) { haptic.success(); feedback.show({ title: "Unencrypted backup saved", message: `${result.name} · ${result.sizeKb} KB`, tone: "warning" }); }
    } catch (e) { feedback.show({ title: "Backup wasn't saved", message: errorMessage(e, "Try choosing a different folder."), tone: "warning" }); }
    finally { setBusy(null); }
  }

  async function performRestore(backup: BackupFile) {
    setBusy("restore");
    try {
      await restoreFromBackup(backup);
      await ensureTrophiesSynced();
      haptic.success();
      feedback.show({ title: "Data restored", message: "START now shows the data from your backup." });
      router.replace("/plan");
    } catch (e) { feedback.show({ title: "Restore didn't finish", message: `${errorMessage(e)} Your existing data was not changed.`, tone: "warning" }); }
    finally { setBusy(null); }
  }

  function confirmRestore(backup: BackupFile) {
    const counts = {
      tasks: backup.tables.tasks.length,
      expenses: backup.tables.expenses.length,
      goals: backup.tables.goals.length,
      ideas: backup.tables.ideas.length,
    };
    const detail = `This backup is from ${new Date(backup.exportedAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} and has ${counts.tasks} tasks, ${counts.expenses} purchases, ${counts.goals} goals and ${counts.ideas} ideas.\n\nEverything currently in START will be replaced. A recovery copy will be saved on this device first. That automatic recovery copy is not encrypted.`;
    ask("Replace all current data?", detail, [
      { text: "Cancel", style: "cancel" },
      { text: "Replace my data", style: "destructive", onPress: () => performRestore(backup) },
    ]);
  }

  async function chooseRestore() {
    setBusy("restore");
    try {
      const selection = await chooseBackupFile();
      if (!selection) return;
      if (selection.kind === "invalid") { feedback.show({ title: "Can't use this file", message: selection.reason, tone: "warning" }); return; }
      if (selection.kind === "encrypted") {
        setPendingEncrypted(selection.envelope);
        setRestorePassword("");
        return;
      }
      if (!selection.check.ok) { feedback.show({ title: "Can't use this file", message: selection.check.reason, tone: "warning" }); return; }
      confirmRestore(selection.check.backup);
    } catch (e) { feedback.show({ title: "Couldn't open that file", message: errorMessage(e), tone: "warning" }); }
    finally { setBusy(null); }
  }

  async function unlockAndRestore() {
    if (!pendingEncrypted) return;
    setBusy("restore");
    try {
      const check = await decryptBackup(pendingEncrypted, restorePassword, CURRENT_SCHEMA_VERSION);
      if (!check.ok) { feedback.show({ title: "Couldn't unlock backup", message: check.reason, tone: "warning" }); return; }
      const backup = check.backup;
      setPendingEncrypted(null);
      setRestorePassword("");
      confirmRestore(backup);
    } catch (e) { feedback.show({ title: "Couldn't unlock backup", message: errorMessage(e, "The password may be wrong or this file may be damaged."), tone: "warning" }); }
    finally { setBusy(null); }
  }

  return (
    <StackScreen gap={spacing.lg}>
      <Text style={t.body}>START keeps your data on this device. A backup helps you move or recover it. Save backup files somewhere private; START never uploads them.</Text>

      <Section title="Save an encrypted backup">
        <View style={styles.block}>
          <Text style={t.body}>Password-protected backups are recommended. START encrypts the whole backup before saving it.</Text>
          <TextField label="Backup password" value={exportPassword} onChangeText={setExportPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="new-password" maxLength={128} placeholder="At least 12 characters" />
          <TextField label="Confirm backup password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="new-password" maxLength={128} placeholder="Enter it again" />
          <Text style={styles.warning}>If you forget this password, START cannot recover this backup. Store the password separately from the backup file.</Text>
          <Button title="Save encrypted backup" icon="download" onPress={() => { void saveEncrypted(); }} loading={busy === "save"} disabled={busy !== null || !exportPassword || !confirmPassword} />
          <Button title="Save unencrypted backup" icon="download" variant="secondary" onPress={() => { void savePlaintext(); }} loading={busy === "plain"} disabled={busy !== null} />
          <Text style={t.caption}>Unencrypted export is available for older tools, but anyone with that file can read its contents.</Text>
        </View>
      </Section>

      <Section title="Restore from a backup">
        <View style={styles.block}>
          <Text style={t.body}>START accepts password-protected backups and older unencrypted JSON backups. It checks the file before showing a replacement confirmation.</Text>
          <Button title="Choose backup file" icon="upload" variant="secondary" onPress={() => { void chooseRestore(); }} loading={busy === "restore" && !pendingEncrypted} disabled={busy !== null} />
          {pendingEncrypted ? (
            <View style={styles.unlock}>
              <Text style={t.bodyStrong}>This backup is encrypted.</Text>
              <TextField label="Backup password" value={restorePassword} onChangeText={setRestorePassword} secureTextEntry autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="current-password" maxLength={128} placeholder="Enter the password used to save it" />
              <Button title="Unlock and continue" onPress={() => { void unlockAndRestore(); }} loading={busy === "restore"} disabled={busy !== null || !restorePassword} />
              <Button title="Choose a different file" variant="quiet" onPress={() => { setPendingEncrypted(null); setRestorePassword(""); }} disabled={busy !== null} />
            </View>
          ) : null}
        </View>
      </Section>

      <Section title="Before the last restore">
        <View style={styles.block}>
          <Text style={t.body}>START keeps one automatic recovery copy on this device before a restore. It is not password-encrypted and is stored only in this app's private local storage.</Text>
          <Button title="Download recovery copy" icon="download" variant="secondary" onPress={async () => {
            try { const saved = await downloadSafetyCopy(); if (!saved) feedback.show({ title: "No recovery copy yet", message: "START creates one before the first restore." }); }
            catch (e) { feedback.show({ title: "Couldn't download recovery copy", message: errorMessage(e), tone: "warning" }); }
          }} />
        </View>
      </Section>
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  unlock: { gap: spacing.md, padding: spacing.md, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  warning: { ...t.caption, color: colors.wine, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.amberSoft },
});
