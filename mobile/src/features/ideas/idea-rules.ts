/** Each of the first three ideas saved on a local calendar day earns 5 points. */
export const IDEA_REWARD_MINOR = 500;
export const DAILY_IDEA_REWARD_LIMIT = 3;

/** The first free reward slot (1–3) for the day, or null when today's bonuses are used. */
export function nextRewardSlot(claimedSlots: readonly number[]): number | null {
  for (let slot = 1; slot <= DAILY_IDEA_REWARD_LIMIT; slot += 1) if (!claimedSlots.includes(slot)) return slot;
  return null;
}

export function bonusesLeft(claimedCount: number): number {
  return Math.max(0, DAILY_IDEA_REWARD_LIMIT - claimedCount);
}
