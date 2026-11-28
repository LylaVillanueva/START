export type LedgerEntry = {
  transactionType: string;
  signedAmountMinor: number;
};

const earnedTypes = new Set(["task_reward", "task_reversal", "task_reward_adjustment", "idea_reward", "idea_reversal"]);

/** Points and PHP use the same integer minor-unit scale (100 units per whole point). */
export function calculateAvailableMinor(entries: readonly LedgerEntry[]): number {
  return entries.reduce((total, entry) => total + entry.signedAmountMinor, 0);
}

/** Lifetime earned points exclude spending, while invalidated rewards are subtracted. */
export function calculateLifetimeEarnedMinor(entries: readonly LedgerEntry[]): number {
  return entries.reduce(
    (total, entry) => total + (earnedTypes.has(entry.transactionType) ? entry.signedAmountMinor : 0),
    0,
  );
}

export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount greater than zero.");
  const minor = Math.round(amount * 100);
  if (Math.abs(amount * 100 - minor) > 1e-7) throw new Error("Use no more than two decimal places.");
  return minor;
}

export function formatPoints(minor: number): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(minor / 100);
}

/** Ledger types that count toward lifetime earned points (and trophy ranks). */
export const LIFETIME_EARNED_TYPES: readonly string[] = [...earnedTypes];

/** Points are displayed as "pts" so they are never confused with peso amounts. */
export function formatPts(minor: number): string {
  const value = minor / 100;
  const whole = Number.isInteger(value);
  const text = Math.abs(value).toLocaleString("en-PH", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  return `${value < 0 ? "−" : ""}${text} ${Math.abs(value) === 1 ? "pt" : "pts"}`;
}

/** Peso amounts for real-world spending and budgets. */
export function formatPeso(minor: number): string {
  const value = Math.abs(minor) / 100;
  return `${minor < 0 ? "−" : ""}₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const typeLabels: Record<string, string> = {
  task_reward: "Task completed",
  task_reversal: "Task reopened",
  task_reward_adjustment: "Task reward changed",
  idea_reward: "Idea bonus",
  idea_reversal: "Idea removed",
  expense_deduction: "Purchase",
  expense_deduction_reversal: "Purchase changed or removed",
  social_deduction: "Social media time",
  goal_redemption: "Goal reached",
};

export function describeTransactionType(type: string): string {
  return typeLabels[type] ?? "Points change";
}
