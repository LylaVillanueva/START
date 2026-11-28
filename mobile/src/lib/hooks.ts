import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect, useNavigation } from "expo-router";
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
 */
export function useDiscardGuard(dirty: boolean, message = "You have changes that haven't been saved.") {
  const navigation = useNavigation();
  const allow = useRef(false);
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (event: { preventDefault: () => void; data: { action: unknown } }) => {
      if (!dirty || allow.current) return;
      event.preventDefault();
      Alert.alert("Discard changes?", message, [
        { text: "Keep editing", style: "cancel" },
        { text: "Discard", style: "destructive", onPress: () => navigation.dispatch(event.data.action as never) },
      ]);
    });
    return unsubscribe;
  }, [navigation, dirty, message]);
  return { allowLeave: () => { allow.current = true; } };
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
