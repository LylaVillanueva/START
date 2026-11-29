import { create } from "zustand";
import { APP_LOCK_STORAGE_KEY, type InactivityMinutes, type LockRecord } from "./lock-types";

type SessionState = {
  ready: boolean;
  enabled: boolean;
  locked: boolean;
  inactivityMinutes: InactivityMinutes;
  lockWhenBackgrounded: boolean;
  authEpoch: number;
  error: string | null;
  load: (record: LockRecord | null) => void;
  fail: (message: string) => void;
  update: (record: LockRecord | null, locked?: boolean, expectedEpoch?: number) => void;
  lock: (broadcast?: boolean) => void;
  captureAuthEpoch: () => number;
  unlockIfCurrent: (epoch: number) => boolean;
  unlock: () => void;
};

const LOCK_SIGNAL_KEY = "start.app-lock.session-lock.v1";
const LOCK_CHANNEL_NAME = "start.app-lock.session.v1";
const lockSignalListeners = new Set<() => void>();
let lockChannel: BroadcastChannel | null = null;

function ensureLockChannel(): BroadcastChannel | null {
  if (lockChannel) return lockChannel;
  if (typeof BroadcastChannel === "undefined") return null;
  try {
    lockChannel = new BroadcastChannel(LOCK_CHANNEL_NAME);
    lockChannel.addEventListener("message", (event) => {
      if (event.data === "lock") lockSignalListeners.forEach((listener) => listener());
    });
    return lockChannel;
  } catch { return null; }
}

function broadcastLock(): void {
  try { ensureLockChannel()?.postMessage("lock"); } catch { /* Storage events below are the fallback. */ }
  try {
    globalThis.localStorage?.setItem(LOCK_SIGNAL_KEY, `${Date.now()}:${Math.random()}`);
  } catch { /* Private browsing may deny storage; this tab remains locked. */ }
}

export function subscribeToAppLockSignals(onLock: () => void, onRecordChange: () => void): () => void {
  lockSignalListeners.add(onLock);
  ensureLockChannel();
  const onStorage = (event: StorageEvent) => {
    if (event.key === LOCK_SIGNAL_KEY) onLock();
    if (event.key === APP_LOCK_STORAGE_KEY) onRecordChange();
  };
  if (typeof globalThis.addEventListener === "function") globalThis.addEventListener("storage", onStorage as EventListener);
  return () => {
    lockSignalListeners.delete(onLock);
    if (typeof globalThis.removeEventListener === "function") globalThis.removeEventListener("storage", onStorage as EventListener);
    if (lockSignalListeners.size === 0) {
      lockChannel?.close();
      lockChannel = null;
    }
  };
}

export const useAppLockSession = create<SessionState>((set, get) => ({
  ready: false,
  enabled: false,
  locked: false,
  inactivityMinutes: 5,
  lockWhenBackgrounded: true,
  authEpoch: 0,
  error: null,
  load: (record) => set({ ready: true, enabled: !!record, locked: !!record, inactivityMinutes: record?.inactivityMinutes ?? 5, lockWhenBackgrounded: record?.lockWhenBackgrounded ?? true, error: null }),
  fail: (message) => set({ ready: true, error: message }),
  update: (record, locked, expectedEpoch) => set((state) => {
    const stale = expectedEpoch !== undefined && expectedEpoch !== state.authEpoch;
    return { enabled: !!record, inactivityMinutes: record?.inactivityMinutes ?? 5, lockWhenBackgrounded: record?.lockWhenBackgrounded ?? true, locked: stale && record ? true : locked ?? (record ? state.locked : false), ready: true, error: null };
  }),
  lock: (broadcast = true) => {
    const state = get();
    set({ authEpoch: state.authEpoch + 1, locked: state.enabled ? true : state.locked });
    if (broadcast) broadcastLock();
  },
  captureAuthEpoch: () => get().authEpoch,
  unlockIfCurrent: (epoch) => {
    if (get().authEpoch !== epoch || !get().enabled) return false;
    set({ locked: false });
    return true;
  },
  unlock: () => set({ locked: false }),
}));
