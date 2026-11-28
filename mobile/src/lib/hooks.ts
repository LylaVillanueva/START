import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect, usePreventRemove } from "expo-router";
import { errorMessage } from "./feedback";

/** Loads data whenever the screen gains focus. Errors are kept for inline display, not alerts. */
export function useFocusData<T>(load: () => Promise<T>, deps: unknown[] = []): { data: T | null; error: string | null; loading: boolean; reload: () => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;
  const reload = useCallback(async () => {
    try { setData(await loadRef.current()); setError(null); }
    catch (e) { setError(errorMessage(e, "START couldn't read your saved data.")); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { data, error, loading, reload };
}

/**
 * Asks before leaving a form with unsaved edits. Call `allowLeave()` right
 * before navigating away after a successful save.
 *
 * SDK 58: the `beforeRemove` event was removed from Expo Router. This uses
 * `usePreventRemove`; after "Discard", prevention is lifted and the blocked
 * action is repeated, as the SDK 57→58 router migration guide describes.
 */
export function useDiscardGuard(dirty: boolean, message = "You have changes that haven't been saved.") {
  const [released, setReleased] = useState(false);
  const disablePrevention = usePreventRemove(dirty && !released, ({ repeat }) => {
    Alert.alert("Discard changes?", message, [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => { setReleased(true); repeat(); } },
    ]);
  });
  return { allowLeave: () => { setReleased(true); disablePrevention(); } };
}

/** Ticks every second while `active` (used by the live social timer). */
export function useNow(active: boolean, intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [active, intervalMs]);
  return now;
}
