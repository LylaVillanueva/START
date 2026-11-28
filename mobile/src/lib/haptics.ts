import * as Haptics from "expo-haptics";
import { create } from "zustand";

/** Haptics preference is mirrored here from app_settings so taps don't wait on SQLite. */
export const useHapticsPreference = create<{ enabled: boolean; setEnabled: (enabled: boolean) => void }>((set) => ({
  enabled: true,
  setEnabled: (enabled) => set({ enabled }),
}));

const run = (fn: () => Promise<void>) => {
  if (!useHapticsPreference.getState().enabled) return;
  fn().catch(() => undefined);
};

/** Used sparingly: completion, saved records, unlocks, and errors. */
export const haptic = {
  tap: () => run(() => Haptics.selectionAsync()),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  firm: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
};
