import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "../../components/Button";
import { Section } from "../../components/layout";
import { getSetting, SETTINGS } from "../../database/repositories/settings-repository";
import { colors, radii, spacing, type as t } from "../../theme";

type Usage = { used: number; quota: number; persistent: boolean | null; persistRequested: boolean; cachedFiles: number | null; update: ServiceWorker | null; offline: boolean };
const EMPTY: Usage = { used: 0, quota: 0, persistent: null, persistRequested: false, cachedFiles: null, update: null, offline: false };
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes > 10 * 1024 * 1024 ? 0 : 1)} MB`;
const canRequestPersistentStorage = () => typeof (navigator.storage as unknown as { persist?: unknown } | undefined)?.persist === "function";

export function WebStoragePanel() {
  const [usage, setUsage] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [lastBackup, setLastBackup] = useState<string>("");
  async function refresh() {
    if (Platform.OS !== "web" || typeof navigator === "undefined") return;
    const storage = navigator.storage;
    const estimate = storage?.estimate ? await storage.estimate().catch(() => undefined) : undefined;
    const persistent = storage?.persisted ? await storage.persisted().catch(() => null) : null;
    setUsage((old) => ({ ...old, used: estimate?.usage ?? 0, quota: estimate?.quota ?? 0, persistent, offline: !navigator.onLine }));
    setLastBackup(await getSetting(SETTINGS.lastBackupAt, ""));
  }
  useEffect(() => {
    void refresh();
    if (Platform.OS !== "web" || !("serviceWorker" in navigator)) return;
    let mounted = true;
    const status = async () => {
      const registration = await navigator.serviceWorker.ready.catch(() => null);
      if (!mounted || !registration) return;
      setUsage((old) => ({ ...old, update: registration.waiting }));
      const worker = registration.active;
      if (!worker) return;
      const channel = new MessageChannel();
      channel.port1.onmessage = (event: MessageEvent<{ cachedFiles?: number }>) => {
        if (mounted) setUsage((old) => ({ ...old, cachedFiles: event.data.cachedFiles ?? null }));
      };
      worker.postMessage("START_CACHE_STATUS", [channel.port2]);
    };
    void status();
    const online = () => setUsage((old) => ({ ...old, offline: !navigator.onLine }));
    const onUpdate = () => setUsage((old) => ({ ...old, update: navigator.serviceWorker.controller ? null : old.update }));
    window.addEventListener("online", online); window.addEventListener("offline", online);
    navigator.serviceWorker.addEventListener("controllerchange", onUpdate);
    const registrationTimer = window.setInterval(() => void status(), 10_000);
    return () => { mounted = false; clearInterval(registrationTimer); window.removeEventListener("online", online); window.removeEventListener("offline", online); navigator.serviceWorker.removeEventListener("controllerchange", onUpdate); };
  }, []);
  if (Platform.OS !== "web") return null;

  async function protectStorage() {
    setBusy(true);
    try {
      const ok = canRequestPersistentStorage() ? await navigator.storage.persist() : false;
      setUsage((old) => ({ ...old, persistent: ok, persistRequested: true }));
    } finally { setBusy(false); }
  }
  function applyUpdate() {
    usage.update?.postMessage("START_SKIP_WAITING");
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
  }

  return (
    <Section title="Storage & offline use">
      <View style={styles.body}>
        <Text style={t.bodyStrong}>{usage.offline ? "You're offline" : usage.cachedFiles ? "Offline app files are ready" : "Preparing offline access"}</Text>
        <Text style={t.caption}>{usage.used ? `${mb(usage.used)} used of about ${mb(usage.quota)} browser storage.` : "Your tasks and points are stored on this device. Browser storage limits vary by device."}{usage.cachedFiles ? ` ${usage.cachedFiles} app files are cached.` : " Open START online once to cache the app."}</Text>
        {usage.persistent === true ? <Text style={styles.ok}>This browser has marked START data for persistent storage.</Text> : <Button title="Protect this device's storage" variant="secondary" compact loading={busy} onPress={protectStorage} />}
        {usage.persistRequested && usage.persistent !== true ? <Text style={t.caption}>{canRequestPersistentStorage() ? "This browser didn't grant persistent storage. START still works; keep a backup outside this browser." : "This browser can't request persistent storage. It may clear site data when device storage is low, so keep a backup outside this browser."}</Text> : null}
        {lastBackup ? <Text style={t.caption}>Last backup: {new Date(lastBackup).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</Text> : <Text style={t.caption}>No backup saved yet.</Text>}
        {usage.update ? <Pressable onPress={applyUpdate} accessibilityRole="button" style={styles.update}><Text style={styles.updateText}>Update START</Text></Pressable> : null}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({ body: { gap: spacing.sm }, ok: { ...t.caption, color: colors.wine }, update: { alignSelf: "flex-start", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md, backgroundColor: colors.rose }, updateText: { ...t.bodyStrong, color: colors.wine } });
