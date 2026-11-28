import type { StartyPose } from "../../components/starty/art";
import { formatPeso, formatPts } from "../points/points-engine";

/**
 * What Starty says. Rules (docs/CHARACTER_GUIDELINES.md):
 *  - Numbers come only from saved data, formatted exactly as elsewhere in START.
 *  - Never scold, never count missed days, never push spending or point-earning.
 *  - Money lines state facts first; encouragement never replaces a number.
 */
export type CompanionLine = { text: string; pose: StartyPose };

/** Days between two YYYY-MM-DD keys (b − a), ignoring time zones. */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function planLine({ total, done, isToday, daysAway }: { total: number; done: number; isToday: boolean; daysAway: number }): CompanionLine | null {
  if (!isToday) return null;
  if (daysAway >= 3) return { text: "Welcome back. Ready for a fresh start?", pose: "waving" };
  if (!total) return { text: "Ready when you are. Let's start with one task.", pose: "organizing" };
  if (done >= total) return { text: "That's everything for today. Nicely done.", pose: "happy" };
  if (done > 0) return { text: `One step closer. ${total - done} to go.`, pose: "organizing" };
  return { text: "Let's start with one task.", pose: "organizing" };
}

type BudgetState = "unset" | "on_track" | "near" | "over";

export function moneyLine({ state, remainingMinor, closest }: { state: BudgetState; remainingMinor: number | null; closest?: { name: string; state: BudgetState; remainingMinor: number | null } }): CompanionLine {
  if (closest?.state === "over") return { text: `${closest.name} is ${formatPeso(-(closest.remainingMinor ?? 0))} over its limit this month.`, pose: "reassuring" };
  if (closest?.state === "near") return { text: `You have ${formatPeso(closest.remainingMinor ?? 0)} left in your ${closest.name.toLowerCase()} budget this month.`, pose: "wallet" };
  if (state === "unset") return { text: "Set a monthly plan and I'll show what's left as you go.", pose: "wallet" };
  if (state === "over") return { text: `This month is ${formatPeso(-(remainingMinor ?? 0))} over plan.`, pose: "reassuring" };
  return { text: `You have ${formatPeso(remainingMinor ?? 0)} left to spend this month.`, pose: "wallet" };
}

export function goalLine({ allocatedMinor, remainingMinor, reached }: { allocatedMinor: number; remainingMinor: number; reached: boolean }): CompanionLine {
  if (reached) return { text: "Fully funded. Mark it when you actually get it.", pose: "happy" };
  if (allocatedMinor > 0) return { text: `You're getting closer: ${formatPts(remainingMinor)} to go.`, pose: "map" };
  return { text: "Every point you set aside moves you closer.", pose: "map" };
}

/** Starty's "Congratulations!" pop after a task is checked off. The reward is the one the task already gives. */
export function taskCheer(title: string, rewardMinor: number, allDone = false): { title: string; message: string; reward: string } {
  return { title: "Congratulations!", message: allDone ? `“${title}” is done. That's everything for today.` : `“${title}” is done.`, reward: `+${formatPts(rewardMinor)}` };
}
