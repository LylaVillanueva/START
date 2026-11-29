import { create } from "zustand";
import type { InactivityMinutes, LockRecord } from "./lock-types";

type SessionState = {
  ready: boolean;
  enabled: boolean;
  locked: boolean;
  inactivityMinutes: InactivityMinutes;
  lockWhenBackgrounded: boolean;
  error: string | null;
  load: (record: LockRecord | null) => void;
  fail: (message: string) => void;
  update: (record: LockRecord | null, locked?: boolean) => void;
  lock: () => void;
  unlock: () => void;
};

export const useAppLockSession = create<SessionState>((set) => ({
  ready: false,
  enabled: false,
  locked: false,
  inactivityMinutes: 5,
  lockWhenBackgrounded: true,
  error: null,
  load: (record) => set({ ready: true, enabled: !!record, locked: !!record, inactivityMinutes: record?.inactivityMinutes ?? 5, lockWhenBackgrounded: record?.lockWhenBackgrounded ?? true, error: null }),
  fail: (message) => set({ ready: true, error: message }),
  update: (record, locked) => set((state) => ({ enabled: !!record, inactivityMinutes: record?.inactivityMinutes ?? 5, lockWhenBackgrounded: record?.lockWhenBackgrounded ?? true, locked: locked ?? (record ? state.locked : false), ready: true, error: null })),
  lock: () => set((state) => state.enabled ? { locked: true } : {}),
  unlock: () => set({ locked: false }),
}));
