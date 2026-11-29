import { shouldLockForInactivity, transitionVisibility } from "../src/features/app-lock/app-lock-policy";

describe("app-lock lifecycle policy", () => {
  it("locks after the configured idle interval, but not while already locked", () => {
    expect(shouldLockForInactivity(1_000, 301_000, 5, false)).toBe(true);
    expect(shouldLockForInactivity(1_000, 300_999, 5, false)).toBe(false);
    expect(shouldLockForInactivity(1_000, 900_000, 5, true)).toBe(false);
  });

  it("locks only on a background-to-foreground transition when that preference is enabled", () => {
    expect(transitionVisibility(false, "background", true)).toEqual({ backgrounded: true, shouldLock: false });
    expect(transitionVisibility(true, "active", true)).toEqual({ backgrounded: false, shouldLock: true });
    expect(transitionVisibility(true, "visible", false)).toEqual({ backgrounded: false, shouldLock: false });
    expect(transitionVisibility(false, "active", true)).toEqual({ backgrounded: false, shouldLock: false });
  });
});
