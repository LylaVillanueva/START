import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "../src/components/Button";
import { ChoiceGroup, TextField, ToggleRow } from "../src/components/fields";
import { Section, StackScreen } from "../src/components/layout";
import { useAppLockSession } from "../src/features/app-lock/app-lock-session";
import { activateAppLock, changeAppLockPin, createAppLock, disableAppLock, setAppLockPreferences, verifyAppLockPin, type InactivityMinutes, type LockRecord } from "../src/features/app-lock/lock-service";
import { readLockRecord } from "../src/features/app-lock/lock-storage";
import { INACTIVITY_OPTIONS } from "../src/features/app-lock/lock-types";
import { feedback } from "../src/lib/feedback";
import { ask } from "../src/lib/choice";
import { colors, spacing, type as t } from "../src/theme";

export default function AppLockScreen() {
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState("");
  const [existing, setExisting] = useState<LockRecord | null>(null);
  const [preparedLock, setPreparedLock] = useState<LockRecord | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [recoveryToSave, setRecoveryToSave] = useState("");
  const [busy, setBusy] = useState(false);
  const updateSession = useAppLockSession((state) => state.update);

  useEffect(() => {
    readLockRecord().then((record) => { setExisting(record); setAuthenticated(!record); })
      .catch((error: unknown) => setStorageError(error instanceof Error ? error.message : "START couldn't read the lock settings."))
      .finally(() => setLoading(false));
  }, []);

  async function verifySettings() {
    setBusy(true);
    try {
      const result = await verifyAppLockPin(currentPin);
      if (!result.ok) { feedback.show({ title: result.waitSeconds ? "Please wait" : "PIN didn't match", message: result.waitSeconds ? `Try again in ${result.waitSeconds} seconds.` : "Try again.", tone: "warning" }); return; }
      setExisting(result.record); setAuthenticated(true); setCurrentPin("");
    } catch (error) { feedback.show({ title: "Couldn't verify PIN", message: error instanceof Error ? error.message : "Try again.", tone: "warning" }); }
    finally { setBusy(false); }
  }

  async function createLock() {
    if (newPin !== confirmPin) { feedback.show({ title: "PINs don't match", message: "Enter the same PIN in both fields.", tone: "warning" }); return; }
    setBusy(true);
    try {
      const result = await createAppLock(newPin);
      setPreparedLock(result.record); setNewPin(""); setConfirmPin("");
      setRecoveryToSave(result.recoveryCode);
    } catch (error) { feedback.show({ title: "Couldn't set up app lock", message: error instanceof Error ? error.message : "Try again.", tone: "warning" }); }
    finally { setBusy(false); }
  }

  async function savePreferences(inactivity: InactivityMinutes, background: boolean) {
    try {
      const record = await setAppLockPreferences(inactivity, background);
      setExisting(record); updateSession(record, false);
    } catch (error) { feedback.show({ title: "Couldn't save lock settings", message: error instanceof Error ? error.message : "Try again.", tone: "warning" }); }
  }

  async function updatePin() {
    if (newPin !== confirmPin) { feedback.show({ title: "PINs don't match", message: "Enter the same new PIN in both fields.", tone: "warning" }); return; }
    if (!currentPin) { feedback.show({ title: "Confirm your current PIN", message: "Enter your current PIN before changing it.", tone: "warning" }); return; }
    setBusy(true);
    try {
      const epoch = useAppLockSession.getState().captureAuthEpoch();
      const result = await changeAppLockPin(currentPin, newPin);
      setExisting(result); updateSession(result, false, epoch);
      setCurrentPin(""); setNewPin(""); setConfirmPin("");
    } catch (error) { feedback.show({ title: "Couldn't change PIN", message: error instanceof Error ? error.message : "Try again.", tone: "warning" }); }
    finally { setBusy(false); }
  }

  async function removeLock() {
    if (!currentPin) { feedback.show({ title: "Confirm your current PIN", message: "Enter your current PIN before turning off the lock.", tone: "warning" }); return; }
    setBusy(true);
    try {
      await disableAppLock(currentPin);
      setExisting(null); setAuthenticated(true); setCurrentPin(""); updateSession(null, false);
      feedback.show({ title: "App lock turned off", message: "Your tasks, photos and other saved records were not changed." });
    } catch (error) { feedback.show({ title: "Couldn't turn off app lock", message: error instanceof Error ? error.message : "Try again.", tone: "warning" }); }
    finally { setBusy(false); }
  }

  if (loading) return <StackScreen><Text style={t.body}>Checking app lock settings…</Text></StackScreen>;
  if (storageError) return <StackScreen><Text style={t.body}>{storageError} Your saved records have not been changed.</Text></StackScreen>;

  if (recoveryToSave) return (
    <StackScreen gap={spacing.lg}>
      <Section title="Save your recovery code now">
        <View style={styles.block}>
          <Text style={t.body}>START shows this code once. It resets your PIN if you forget it. START stores only a verifier, not the code. Keep it somewhere private and separate from your phone.</Text>
          <Text selectable style={styles.recovery}>{recoveryToSave}</Text>
          <Button title="I've saved my recovery code" loading={busy} onPress={() => {
            if (!preparedLock) { setRecoveryToSave(""); return; }
            setBusy(true);
            void activateAppLock(preparedLock).then(() => {
              setExisting(preparedLock); setAuthenticated(true); setPreparedLock(null); setRecoveryToSave("");
              updateSession(preparedLock, false);
            }).catch((error: unknown) => feedback.show({ title: "App lock wasn't enabled", message: error instanceof Error ? error.message : "Your PIN and records haven't changed. Keep this recovery code until setup succeeds.", tone: "warning" })).finally(() => setBusy(false));
          }} disabled={busy} />
        </View>
      </Section>
      <Text style={t.caption}>START enables the lock after you confirm that you've saved this code. Until then, your app stays unlocked and your records are unchanged. This PIN is an app access lock only; it does not encrypt your database or photos.</Text>
    </StackScreen>
  );

  if (!existing) return (
    <StackScreen gap={spacing.lg}>
      <Section title="Set up an optional PIN">
        <View style={styles.block}>
          <Text style={t.body}>A PIN adds a privacy screen when START is idle or returns from the background. It is an app access lock, not database encryption.</Text>
          <TextField label="New PIN" value={newPin} onChangeText={(value) => setNewPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="new-password" maxLength={12} placeholder="6 to 12 numbers" />
          <TextField label="Confirm PIN" value={confirmPin} onChangeText={(value) => setConfirmPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="new-password" maxLength={12} placeholder="Enter it again" />
          <Button title="Create app lock" onPress={() => { void createLock(); }} loading={busy} disabled={busy || !newPin || !confirmPin} />
        </View>
      </Section>
      <Text style={t.caption}>A 6 to 12 number PIN is verified with PBKDF2. Save the one-time recovery code shown after setup. If setup is interrupted before you confirm that you saved it, the lock is not activated and START remains available. Forgetting both the PIN and recovery code means the lock cannot be reset inside START; START will not erase your records.</Text>
    </StackScreen>
  );

  if (!authenticated) return (
    <StackScreen gap={spacing.lg}>
      <Section title="Verify your PIN">
        <View style={styles.block}>
          <Text style={t.body}>Enter your current PIN before changing app lock settings.</Text>
          <TextField label="Current PIN" value={currentPin} onChangeText={(value) => setCurrentPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="current-password" maxLength={12} />
          <Button title="Unlock lock settings" onPress={() => { void verifySettings(); }} loading={busy} disabled={busy || !currentPin} />
        </View>
      </Section>
      <Text style={t.caption}>If you forgot the PIN, use the recovery code on the lock screen. Resetting a PIN does not change or delete your saved records.</Text>
    </StackScreen>
  );

  return (
    <StackScreen gap={spacing.lg}>
      <Section title="When to lock">
        <View style={styles.block}>
          <ChoiceGroup label="Lock after inactivity" value={String(existing.inactivityMinutes)} onChange={(value) => { void savePreferences(Number(value) as InactivityMinutes, existing.lockWhenBackgrounded); }} options={INACTIVITY_OPTIONS.map((minutes) => ({ value: String(minutes), label: `${minutes} min` }))} />
          <ToggleRow title="Lock when START returns from background" description="Ask for your PIN after switching away from START and coming back." value={existing.lockWhenBackgrounded} onValueChange={(value) => { void savePreferences(existing.inactivityMinutes, value); }} />
        </View>
      </Section>

      <Section title="Change PIN">
        <View style={styles.block}>
      <Text style={t.caption}>Changing your PIN keeps your existing recovery code, so an interrupted update cannot invalidate the code you already saved.</Text>
          <TextField label="Current PIN" value={currentPin} onChangeText={(value) => setCurrentPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="current-password" maxLength={12} />
          <TextField label="New PIN" value={newPin} onChangeText={(value) => setNewPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="new-password" maxLength={12} />
          <TextField label="Confirm new PIN" value={confirmPin} onChangeText={(value) => setConfirmPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="new-password" maxLength={12} />
          <Button title="Change PIN" variant="secondary" onPress={() => { void updatePin(); }} loading={busy} disabled={busy || !currentPin || !newPin || !confirmPin} />
        </View>
      </Section>

      <Section title="Turn off app lock">
        <View style={styles.block}>
          <TextField label="Current PIN to turn off lock" value={currentPin} onChangeText={(value) => setCurrentPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="current-password" maxLength={12} />
          <Button title="Turn off app lock" variant="quiet" onPress={() => ask("Turn off the app lock?", "This removes the PIN gate only. Your records and photos stay on this device.", [{ text: "Cancel", style: "cancel" }, { text: "Turn off lock", style: "destructive", onPress: removeLock }])} loading={busy} disabled={busy || !currentPin} />
        </View>
      </Section>

      <Text style={t.caption}>This lock protects access through START's normal interface. It does not encrypt the SQLite database, browser storage, or photos. No biometric unlock is enabled because this installation has not been verified on your target device.</Text>
    </StackScreen>
  );
}

const styles = StyleSheet.create({ block: { gap: spacing.md }, recovery: { color: colors.wine, fontSize: 19, fontWeight: "800", letterSpacing: 1.5, padding: spacing.lg, borderRadius: 12, backgroundColor: colors.paper, textAlign: "center" } });
