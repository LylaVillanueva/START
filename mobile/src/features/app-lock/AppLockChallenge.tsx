import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "../../components/Button";
import { TextField } from "../../components/fields";
import { feedback } from "../../lib/feedback";
import { colors, spacing, type as t } from "../../theme";
import { useAppLockSession } from "./app-lock-session";
import { resetAppLockWithRecoveryCode, verifyAppLockPin } from "./lock-service";

export function AppLockChallenge() {
  const [pin, setPin] = useState("");
  const [recovering, setRecovering] = useState(false);
  const [code, setCode] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [resetComplete, setResetComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const requestInFlight = useRef(false);
  const unlock = useAppLockSession((state) => state.unlock);
  const update = useAppLockSession((state) => state.update);
  const captureAuthEpoch = useAppLockSession((state) => state.captureAuthEpoch);
  const unlockIfCurrent = useAppLockSession((state) => state.unlockIfCurrent);

  async function enterPin() {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setBusy(true);
    const authEpoch = captureAuthEpoch();
    try {
      const result = await verifyAppLockPin(pin);
      if (!result.ok) {
        setPin("");
        feedback.show({ title: result.waitSeconds ? "Please wait" : "PIN didn't match", message: result.waitSeconds ? `Try again in ${result.waitSeconds} seconds.` : "Your records haven't changed. Try again.", tone: "warning" });
        return;
      }
      setPin("");
      unlockIfCurrent(authEpoch);
    } catch (error) { feedback.show({ title: "Couldn't unlock START", message: error instanceof Error ? error.message : "Try again.", tone: "warning" }); }
    finally { requestInFlight.current = false; setBusy(false); }
  }

  async function resetPin() {
    if (requestInFlight.current) return;
    if (newPin !== confirmPin) { feedback.show({ title: "PINs don't match", message: "Enter the same new PIN in both fields.", tone: "warning" }); return; }
    requestInFlight.current = true;
    setBusy(true);
    const authEpoch = captureAuthEpoch();
    try {
      const result = await resetAppLockWithRecoveryCode(code, newPin);
      update(result, true, authEpoch);
      setCode(""); setNewPin(""); setConfirmPin("");
      setResetComplete(true);
      feedback.show({ title: "PIN reset", message: "Your existing recovery code remains valid. Your records are unchanged." });
    } catch (error) { feedback.show({ title: "Couldn't reset PIN", message: error instanceof Error ? error.message : "Your records haven't changed.", tone: "warning" }); }
    finally { requestInFlight.current = false; setBusy(false); }
  }

  if (resetComplete) return (
    <View style={styles.screen}>
      <Text style={t.title}>PIN reset</Text>
      <Text style={t.body}>Your existing recovery code still works. Your tasks, photos and other records have not changed.</Text>
      <Button title="Continue to START" onPress={unlock} />
    </View>
  );

  return (
    <View style={styles.screen}>
      <Text style={t.title}>START is locked</Text>
      <Text style={t.body}>Enter your PIN to continue. This is an app access lock, not database encryption.</Text>
      {recovering ? (
        <View style={styles.form}>
          <TextField label="Recovery code" value={code} onChangeText={setCode} secureTextEntry autoCapitalize="characters" autoCorrect={false} spellCheck={false} maxLength={49} placeholder="XXXX-XXXX-…" />
          <TextField label="New PIN" value={newPin} onChangeText={(value) => setNewPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" maxLength={12} placeholder="6 to 12 numbers" />
          <TextField label="Confirm new PIN" value={confirmPin} onChangeText={(value) => setConfirmPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" maxLength={12} placeholder="Enter it again" />
          <Button title="Reset PIN" onPress={() => { void resetPin(); }} loading={busy} disabled={busy || !code || !newPin || !confirmPin} />
          <Button title="Back to PIN" variant="quiet" onPress={() => { setRecovering(false); setCode(""); setNewPin(""); setConfirmPin(""); }} disabled={busy} />
        </View>
      ) : (
        <View style={styles.form}>
          <TextField label="PIN" value={pin} onChangeText={(value) => setPin(value.replace(/\D/g, ""))} secureTextEntry keyboardType="number-pad" autoComplete="off" maxLength={12} placeholder="Enter your PIN" />
          <Button title="Unlock START" onPress={() => { void enterPin(); }} loading={busy} disabled={busy || !pin} />
          <Button title="Forgot PIN? Use recovery code" variant="quiet" onPress={() => setRecovering(true)} disabled={busy} />
        </View>
      )}
      <Text style={t.caption}>Your saved data remains on this device if you enter the wrong PIN. Repeated failed attempts add a delay.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", gap: spacing.lg, padding: spacing.xl, backgroundColor: colors.cream },
  form: { gap: spacing.md, width: "100%", maxWidth: 420, alignSelf: "center" },
  code: { padding: spacing.lg, borderRadius: 12, backgroundColor: colors.paper, color: colors.wine, fontWeight: "800", fontSize: 20, letterSpacing: 2, textAlign: "center" },
});
