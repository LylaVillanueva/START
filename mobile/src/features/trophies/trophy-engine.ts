/** Trophy ranks unlock from lifetime earned points and stay unlocked after spending. */

export type TrophyDefinition = { id: string; name: string; threshold_minor: number; sort_order: number };

export type RankProgress = {
  current: TrophyDefinition | null;
  next: TrophyDefinition | null;
  /** 0–100 progress from the current rank threshold to the next. */
  pct: number;
  remainingMinor: number;
};

export function rankProgress(definitions: readonly TrophyDefinition[], lifetimeMinor: number): RankProgress {
  const sorted = [...definitions].sort((a, b) => a.threshold_minor - b.threshold_minor);
  const reached = sorted.filter((item) => lifetimeMinor >= item.threshold_minor);
  const current = reached.length ? reached[reached.length - 1] : null;
  const next = sorted.find((item) => lifetimeMinor < item.threshold_minor) ?? null;
  if (!next) return { current, next: null, pct: 100, remainingMinor: 0 };
  const floor = current?.threshold_minor ?? 0;
  const span = next.threshold_minor - floor;
  return { current, next, pct: span > 0 ? Math.max(0, Math.min(100, Math.floor(((lifetimeMinor - floor) / span) * 100))) : 0, remainingMinor: next.threshold_minor - lifetimeMinor };
}

/** Definitions whose threshold is met but which are not yet recorded as earned. */
export function newlyQualified(definitions: readonly TrophyDefinition[], lifetimeMinor: number, earnedIds: ReadonlySet<string>): TrophyDefinition[] {
  return definitions.filter((item) => lifetimeMinor >= item.threshold_minor && !earnedIds.has(item.id)).sort((a, b) => a.threshold_minor - b.threshold_minor);
}

/** Short story line for each seeded rank. Unknown ids get a generic line. */
const blurbs: Record<string, string> = {
  beginner: "You opened START. Every streak starts here.",
  starter: "Your first 100 points. The habit is forming.",
  builder: "500 points of steady work, one task at a time.",
  achiever: "1,000 points. You keep your promises to yourself.",
  "momentum-maker": "5,000 points. Your progress has its own pull now.",
  unstoppable: "10,000 points. Proof that small steps go far.",
};

export function trophyBlurb(id: string): string {
  return blurbs[id] ?? "A milestone in your journey with START.";
}
