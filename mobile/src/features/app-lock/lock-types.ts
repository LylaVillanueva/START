export const INACTIVITY_OPTIONS = [1, 5, 15, 30, 60] as const;
export const APP_LOCK_STORAGE_KEY = "start.app-lock.v1";
export type InactivityMinutes = (typeof INACTIVITY_OPTIONS)[number];

export type LockRecord = {
  version: 1;
  pinSalt: string;
  pinVerifier: string;
  recoverySalt: string;
  recoveryVerifier: string;
  failedAttempts: number;
  blockedUntil: number;
  inactivityMinutes: InactivityMinutes;
  lockWhenBackgrounded: boolean;
};

export function isLockRecord(value: unknown): value is LockRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<LockRecord>;
  return record.version === 1
    && typeof record.pinSalt === "string" && typeof record.pinVerifier === "string"
    && typeof record.recoverySalt === "string" && typeof record.recoveryVerifier === "string"
    && Number.isSafeInteger(record.failedAttempts) && Number(record.failedAttempts) >= 0 && Number(record.failedAttempts) <= 10_000
    && Number.isSafeInteger(record.blockedUntil) && Number(record.blockedUntil) >= 0
    && INACTIVITY_OPTIONS.includes(record.inactivityMinutes as InactivityMinutes)
    && typeof record.lockWhenBackgrounded === "boolean";
}
