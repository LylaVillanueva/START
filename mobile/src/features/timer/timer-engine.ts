/** Social media timer: charged per full minute when the session stops. */
export const SOCIAL_RATE_OPTIONS_MINOR = [100, 200, 500, 1000] as const;
export const DEFAULT_SOCIAL_RATE_MINOR = 100;

export function chargeableMinutes(elapsedSeconds: number): number {
  return Math.max(0, Math.floor(elapsedSeconds / 60));
}

export function sessionChargeMinor(elapsedSeconds: number, rateMinorPerMinute: number): number {
  return chargeableMinutes(elapsedSeconds) * rateMinorPerMinute;
}

export function elapsedSecondsBetween(startIso: string, now = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(startIso).getTime()) / 1000));
}

/** Live clock: 04:09 or 1:04:09. */
export function formatClock(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Summary duration: "0m", "12m", "1h 05m". */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${String(minutes % 60).padStart(2, "0")}m` : `${minutes}m`;
}
