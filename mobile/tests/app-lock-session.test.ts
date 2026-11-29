import { subscribeToAppLockSignals, useAppLockSession } from "../src/features/app-lock/app-lock-session";

describe("app-lock session races and peer signals", () => {
  beforeEach(() => {
    useAppLockSession.setState({ ready: true, enabled: true, locked: true, inactivityMinutes: 5, lockWhenBackgrounded: true, authEpoch: 0, error: null });
  });

  it("does not let an in-flight PIN check unlock after a newer lock event", () => {
    const requestEpoch = useAppLockSession.getState().captureAuthEpoch();
    useAppLockSession.getState().lock(false);
    expect(useAppLockSession.getState().unlockIfCurrent(requestEpoch)).toBe(false);
    expect(useAppLockSession.getState().locked).toBe(true);
  });

  it("unlocks only when the authentication attempt is still current", () => {
    const requestEpoch = useAppLockSession.getState().captureAuthEpoch();
    expect(useAppLockSession.getState().unlockIfCurrent(requestEpoch)).toBe(true);
    expect(useAppLockSession.getState().locked).toBe(false);
  });

  it("broadcasts a lock signal for other same-origin tabs", async () => {
    if (typeof BroadcastChannel === "undefined") return;
    const unsubscribe = subscribeToAppLockSignals(() => undefined, () => undefined);
    const peer = new BroadcastChannel("start.app-lock.session.v1");
    const received = new Promise<void>((resolve) => peer.addEventListener("message", (event) => { if (event.data === "lock") resolve(); }, { once: true }));
    useAppLockSession.getState().lock();
    try { await Promise.race([received, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("lock broadcast timed out")), 250))]); }
    finally { peer.close(); unsubscribe(); }
  });
});
