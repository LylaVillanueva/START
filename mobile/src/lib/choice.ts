import { AccessibilityInfo } from "react-native";
import { create } from "zustand";

/**
 * In-app questions ("Delete this task?", "Profile picture") shown as START's own pop-up.
 * React Native's `Alert.alert` does nothing in the web build, so every question goes through
 * here instead: it looks and behaves the same on the phone app and on the web.
 */
export type ChoiceButton = { text: string; style?: "default" | "cancel" | "destructive"; onPress?: () => void | Promise<void> };
export type Choice = { id: number; title: string; message?: string; buttons: ChoiceButton[] };

type ChoiceState = { choice: Choice | null; open: (choice: Omit<Choice, "id">) => void; close: () => void };

let counter = 0;

export const useChoice = create<ChoiceState>((set) => ({
  choice: null,
  open: (choice) => {
    counter += 1;
    set({ choice: { ...choice, id: counter } });
    AccessibilityInfo.announceForAccessibility([choice.title, choice.message].filter(Boolean).join(". "));
  },
  close: () => set({ choice: null }),
}));

/** Same shape as `Alert.alert(title, message, buttons)`. With no buttons it shows a single OK. */
export function ask(title: string, message?: string, buttons: ChoiceButton[] = [{ text: "OK", style: "cancel" }]) {
  useChoice.getState().open({ title, message, buttons });
}
