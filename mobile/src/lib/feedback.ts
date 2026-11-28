import { AccessibilityInfo } from "react-native";
import { create } from "zustand";
import type { TrophyDefinition } from "../features/trophies/trophy-engine";

export type Toast = { id: number; title: string; message?: string; tone?: "success" | "info" | "warning"; action?: { label: string; href: string } };

type FeedbackState = {
  toast: Toast | null;
  trophy: TrophyDefinition | null;
  show: (toast: Omit<Toast, "id">) => void;
  dismiss: () => void;
  celebrate: (trophy: TrophyDefinition) => void;
  closeCelebration: () => void;
};

let counter = 0;

/** One toast at a time; newer feedback replaces older. Screen readers get the same message. */
export const useFeedback = create<FeedbackState>((set) => ({
  toast: null,
  trophy: null,
  show: (toast) => {
    counter += 1;
    set({ toast: { ...toast, id: counter } });
    AccessibilityInfo.announceForAccessibility([toast.title, toast.message].filter(Boolean).join(". "));
  },
  dismiss: () => set({ toast: null }),
  celebrate: (trophy) => {
    set({ trophy });
    AccessibilityInfo.announceForAccessibility(`Trophy unlocked: ${trophy.name}`);
  },
  closeCelebration: () => set({ trophy: null }),
}));

export const feedback = {
  show: (toast: Omit<Toast, "id">) => useFeedback.getState().show(toast),
  celebrate: (trophies: readonly TrophyDefinition[]) => {
    const highest = [...trophies].sort((a, b) => b.threshold_minor - a.threshold_minor)[0];
    if (highest) useFeedback.getState().celebrate(highest);
  },
};

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
