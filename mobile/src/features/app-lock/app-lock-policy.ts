export type AppVisibilityState = "active" | "inactive" | "background" | "hidden" | "visible" | "unknown" | "extension";

export function shouldLockForInactivity(lastActivity: number, now: number, inactivityMinutes: number, locked: boolean): boolean {
  return !locked && now - lastActivity >= inactivityMinutes * 60_000;
}

export function transitionVisibility(previouslyBackgrounded: boolean, next: AppVisibilityState, lockWhenBackgrounded: boolean): { backgrounded: boolean; shouldLock: boolean } {
  if (next === "background" || next === "inactive" || next === "hidden") return { backgrounded: true, shouldLock: false };
  if ((next === "active" || next === "visible") && previouslyBackgrounded) return { backgrounded: false, shouldLock: lockWhenBackgrounded };
  return { backgrounded: previouslyBackgrounded, shouldLock: false };
}
