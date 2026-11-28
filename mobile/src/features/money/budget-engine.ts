/** Pure budget rules. Budgets and spending are real-money amounts in minor units (₱1 = 100). */

export type BudgetState = "unset" | "on_track" | "near" | "over";

/** A category or month is "near" its limit once 80% has been spent. */
export const NEAR_LIMIT_RATIO = 0.8;

export type BudgetStatus = {
  state: BudgetState;
  limitMinor: number | null;
  spentMinor: number;
  remainingMinor: number | null;
  /** 0–1 share of the limit used, capped at 1 for display. */
  usedRatio: number;
};

export function budgetStatus(spentMinor: number, limitMinor: number | null | undefined): BudgetStatus {
  if (limitMinor == null || limitMinor <= 0) {
    return { state: "unset", limitMinor: null, spentMinor, remainingMinor: null, usedRatio: 0 };
  }
  const ratio = spentMinor / limitMinor;
  const state: BudgetState = spentMinor > limitMinor ? "over" : ratio >= NEAR_LIMIT_RATIO ? "near" : "on_track";
  return { state, limitMinor, spentMinor, remainingMinor: limitMinor - spentMinor, usedRatio: Math.min(1, ratio) };
}

/** Sum of spending per day for calendar display. */
export function totalsByDate(rows: readonly { purchase_date: string; amount_minor: number }[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const row of rows) totals[row.purchase_date] = (totals[row.purchase_date] ?? 0) + row.amount_minor;
  return totals;
}

/** Plain-language summary of a budget status, used on Money and by Ask START. */
export function describeBudget(status: BudgetStatus, formatPeso: (minor: number) => string): string {
  switch (status.state) {
    case "unset":
      return `${formatPeso(status.spentMinor)} spent. No budget set yet.`;
    case "over":
      return `${formatPeso(-(status.remainingMinor ?? 0))} over your plan.`;
    case "near":
      return `${formatPeso(status.remainingMinor ?? 0)} left — getting close.`;
    default:
      return `${formatPeso(status.remainingMinor ?? 0)} left to spend.`;
  }
}
