import { calculateAvailableMinor, calculateLifetimeEarnedMinor, formatPoints, toMinorUnits } from "../src/features/points/points-engine";

describe("points accounting", () => {
  it("stores decimals as integer minor units", () => {
    expect(toMinorUnits(12.5)).toBe(1250);
    expect(formatPoints(1250)).toContain("12.50");
  });
  it("keeps spending separate from lifetime earnings and counts reward reversals", () => {
    const entries = [
      { transactionType: "task_reward", signedAmountMinor: 1000 },
      { transactionType: "task_reward_adjustment", signedAmountMinor: 200 },
      { transactionType: "expense_deduction", signedAmountMinor: -300 },
      { transactionType: "task_reversal", signedAmountMinor: -1200 },
      { transactionType: "task_reward", signedAmountMinor: 1200 },
    ];
    expect(calculateAvailableMinor(entries)).toBe(900);
    expect(calculateLifetimeEarnedMinor(entries)).toBe(1200);
  });
  it("rejects non-positive and over-precision amounts", () => {
    expect(() => toMinorUnits(0)).toThrow();
    expect(() => toMinorUnits(1.234)).toThrow();
  });
});
