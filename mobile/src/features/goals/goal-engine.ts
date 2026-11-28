/**
 * Savings goals are virtual planning. Allocating points to a goal sets part of the
 * available balance aside; it does not move money or create a ledger entry.
 * Reaching a goal ("I got it") spends the target from the ledger.
 */

export type GoalProgress = { pct: number; remainingMinor: number; reached: boolean };

export function goalProgress(allocatedMinor: number, targetMinor: number): GoalProgress {
  const remainingMinor = Math.max(0, targetMinor - allocatedMinor);
  return { pct: targetMinor > 0 ? Math.min(100, Math.floor((allocatedMinor / targetMinor) * 100)) : 0, remainingMinor, reached: allocatedMinor >= targetMinor };
}

/** Points that are neither spent nor set aside for active goals. May be negative. */
export function freeToUseMinor(availableMinor: number, reservedMinor: number): number {
  return availableMinor - reservedMinor;
}

/** Largest amount that can be set aside for a goal right now. */
export function maxAllocatableMinor(freeMinor: number, allocatedMinor: number, targetMinor: number): number {
  return Math.max(0, Math.min(freeMinor, targetMinor - allocatedMinor));
}

export function validateAllocation(amountMinor: number, freeMinor: number, allocatedMinor: number, targetMinor: number): string | null {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) return "Enter an amount greater than zero.";
  if (allocatedMinor >= targetMinor) return "This goal is already fully funded.";
  if (amountMinor > targetMinor - allocatedMinor) return "That's more than this goal still needs.";
  if (amountMinor > freeMinor) return "You need a few more free points to set aside that much.";
  return null;
}

export function validateWithdrawal(amountMinor: number, allocatedMinor: number): string | null {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) return "Enter an amount greater than zero.";
  if (amountMinor > allocatedMinor) return "You can only take back what's set aside for this goal.";
  return null;
}

/** Milestones celebrated as a goal fills up. Returns the highest milestone newly crossed. */
export const GOAL_MILESTONES = [25, 50, 75, 100] as const;
export function crossedMilestone(beforeMinor: number, afterMinor: number, targetMinor: number): number | null {
  const before = goalProgress(beforeMinor, targetMinor).pct;
  const after = goalProgress(afterMinor, targetMinor).pct;
  const crossed = GOAL_MILESTONES.filter((milestone) => before < milestone && after >= milestone);
  return crossed.length ? crossed[crossed.length - 1] : null;
}
