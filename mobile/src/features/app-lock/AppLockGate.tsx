import { useEffect, useRef } from "react";
import { AppState, StyleSheet, Text, View, type AppStateStatus } from "react-native";
import { LoadingScreen } from "../../components/LoadingScreen";
import { colors, spacing, type as t } from "../../theme";
import { readLockRecord } from "./lock-storage";
import { subscribeToAppLockSignals, useAppLockSession } from "./app-lock-session";
import { AppLockChallenge } from "./AppLockChallenge";
import { shouldLockForInactivity, transitionVisibility } from "./app-lock-policy";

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

  useEffect(() => subscribeToAppLockSignals(
    () => lock(false),
    () => {
      const beforeRead = useAppLockSession.getState();
      const expectedEpoch = beforeRead.captureAuthEpoch();
      const wasEnabled = beforeRead.enabled;
      readLockRecord().then((record) => {
        useAppLockSession.getState().update(record, record ? (!wasEnabled ? true : undefined) : false, expectedEpoch);
      }).catch(() => lock(false));
    },
  ), [lock]);

  useEffect(() => {
    if (!ready) return;
    lastActivity.current = Date.now();
    const activity = () => { lastActivity.current = Date.now(); };
    const onAppState = (state: AppStateStatus) => {
      const transition = transitionVisibility(leftForBackground.current, state, lockWhenBackgrounded);
      leftForBackground.current = transition.backgrounded;
      if (transition.shouldLock && enabled) lock();
      if (state === "active") lastActivity.current = Date.now();
    };
    const appSub = AppState.addEventListener("change", onAppState);
    const visibility = () => {
      const state = document.visibilityState === "hidden" ? "hidden" : "visible";
      const transition = transitionVisibility(leftForBackground.current, state, lockWhenBackgrounded);
      leftForBackground.current = transition.backgrounded;
      if (transition.shouldLock && enabled) lock();
      if (state === "visible") lastActivity.current = Date.now();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", visibility);
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    for (const event of events) if (typeof document !== "undefined") document.addEventListener(event, activity, { passive: true });
    const timer = enabled ? setInterval(() => {
      if (shouldLockForInactivity(lastActivity.current, Date.now(), inactivityMinutes, locked)) lock();
    }, 1_000) : undefined;
    return () => {
      appSub.remove();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", visibility);
        for (const event of events) document.removeEventListener(event, activity);
      }
      if (timer) clearInterval(timer);
    };
  }, [ready, enabled, locked, lockWhenBackgrounded, inactivityMinutes, lock]);

  if (!ready) return <LoadingScreen />;
  if (error) return <View style={styles.error}><Text style={t.bodyStrong}>App lock settings unavailable</Text><Text style={t.body}>{error}</Text><Text style={t.caption}>START has not changed or deleted your records.</Text></View>;
  if (enabled && locked) return <AppLockChallenge />;
  return <>{children}</>;
}

const styles = StyleSheet.create({ error: { flex: 1, justifyContent: "center", gap: spacing.md, padding: spacing.xl, backgroundColor: colors.cream } });
