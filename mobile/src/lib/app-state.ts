import { create } from "zustand";

/** Transient app-level flags mirrored from SQLite at startup. SQLite remains the source of truth. */
export const useAppState = create<{ onboarded: boolean; setOnboarded: (value: boolean) => void }>((set) => ({
  onboarded: true,
  setOnboarded: (onboarded) => set({ onboarded }),
}));
