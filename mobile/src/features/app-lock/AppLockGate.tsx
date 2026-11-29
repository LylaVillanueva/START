import { useEffect, useRef } from "react";
import { AppState, StyleSheet, Text, View, type AppStateStatus } from "react-native";
import { LoadingScreen } from "../../components/LoadingScreen";
import { colors, spacing, type as t } from "../../theme";
import { readLockRecord } from "./lock-storage";
import { useAppLockSession } from "./app-lock-session";
import { AppLockChallenge } from "./AppLockChallenge";

export function AppLockGate({ children }: { children: React.ReactNode }) {
  const ready = useAppLockSession((state) => state.ready);
  const enabled = useAppLockSession((state) => state.enabled);
  const locked = useAppLockSession((state) => state.locked);
  const error = useAppLockSession((state) => state.error);
  const inactivityMinutes = useAppLockSession((state) => state.inactivityMinutes);
  const lockWhenBackgrounded = useAppLockSession((state) => state.lockWhenBackgrounded);
  const load = useAppLockSession((state) => state.load);
  const fail = useAppLockSession((state) => state.fail);
  const lock = useAppLockSession((state) => state.lock);
  const lastActivity = useRef(Date.now());
  const leftForBackground = useRef(false);

  useEffect(() => {
    readLockRecord().then(load).catch((reason: unknown) => fail(reason instanceof Error ? reason.message : "START can't read the app lock settings. Your saved records are still on this device."));
  }, [load, fail]);

  useEffect(() => {
    if (!ready || !enabled) return;
    const activity = () => { lastActivity.current = Date.now(); };
    const onAppState = (state: AppStateStatus) => {
      if (state === "background" || state === "inactive") leftForBackground.current = true;
      if (state === "active" && leftForBackground.current) {
        leftForBackground.current = false;
        if (lockWhenBackgrounded) lock();
        lastActivity.current = Date.now();
      }
    };
    const appSub = AppState.addEventListener("change", onAppState);
    const visibility = () => {
      if (document.visibilityState === "hidden") leftForBackground.current = true;
      if (document.visibilityState === "visible" && leftForBackground.current) {
        leftForBackground.current = false;
        if (lockWhenBackgrounded) lock();
        lastActivity.current = Date.now();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", visibility);
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    for (const event of events) if (typeof document !== "undefined") document.addEventListener(event, activity, { passive: true });
    const timer = setInterval(() => {
      if (Date.now() - lastActivity.current >= inactivityMinutes * 60_000) lock();
    }, 1_000);
    return () => {
      appSub.remove();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", visibility);
        for (const event of events) document.removeEventListener(event, activity);
      }
      clearInterval(timer);
    };
  }, [ready, enabled, lockWhenBackgrounded, inactivityMinutes, lock]);

  if (!ready) return <LoadingScreen />;
  if (error) return <View style={styles.error}><Text style={t.bodyStrong}>App lock settings unavailable</Text><Text style={t.body}>{error}</Text><Text style={t.caption}>START has not changed or deleted your records.</Text></View>;
  if (enabled && locked) return <AppLockChallenge />;
  return <>{children}</>;
}

const styles = StyleSheet.create({ error: { flex: 1, justifyContent: "center", gap: spacing.md, padding: spacing.xl, backgroundColor: colors.cream } });
