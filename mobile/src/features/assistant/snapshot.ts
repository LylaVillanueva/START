import type { AssistantSnapshot } from "./assistant";
import { listTasksForDate } from "../../database/repositories/task-repository";
import { getPointSummary } from "../../database/repositories/points-repository";
import { getFeaturedGoal, getPointBreakdown } from "../../database/repositories/goal-repository";
import { getBudgetOverview } from "../../database/repositories/budget-repository";
import { ideaBonusesLeftToday } from "../../database/repositories/idea-repository";
import { listTrophies } from "../../database/repositories/trophy-repository";
import { getActiveSession, socialSecondsForDate } from "../../database/repositories/timer-repository";
import { getProfile } from "../../database/repositories/settings-repository";
import { rankProgress } from "../trophies/trophy-engine";
import { localDateKey, monthOf } from "../../lib/dates";

/** Reads everything Ask START is allowed to talk about, from local SQLite only. */
export async function buildAssistantSnapshot(): Promise<AssistantSnapshot> {
  const today = localDateKey();
  const [tasks, summary, breakdown, goal, budget, ideaBonuses, trophies, session, socialSeconds, profile] = await Promise.all([
    listTasksForDate(today), getPointSummary(), getPointBreakdown(), getFeaturedGoal(), getBudgetOverview(monthOf(today)), ideaBonusesLeftToday(), listTrophies(), getActiveSession(), socialSecondsForDate(today), getProfile(),
  ]);
  const rank = rankProgress(trophies.trophies, trophies.lifetimeMinor);
  return {
    name: profile.displayName,
    openTasks: tasks.filter((task) => !task.completed_at).map((task) => ({ id: task.id, title: task.title, priority: task.priority === 1, time: task.scheduled_time, rewardMinor: task.reward_minor })),
    doneTodayCount: tasks.filter((task) => task.completed_at).length,
    availableMinor: summary.availableMinor,
    lifetimeMinor: summary.lifetimeMinor,
    freeMinor: breakdown.freeMinor,
    monthSpentMinor: budget.total.spentMinor,
    monthBudgetMinor: budget.total.limitMinor,
    categoriesOver: budget.categories.filter((c) => c.status.state === "over").map((c) => c.name),
    categoriesNear: budget.categories.filter((c) => c.status.state === "near").map((c) => c.name),
    featuredGoal: goal ? { id: goal.id, title: goal.title, targetMinor: goal.target_minor, allocatedMinor: goal.allocated_minor } : null,
    ideaBonusesLeft: ideaBonuses,
    nextTrophy: rank.next ? { name: rank.next.name, remainingMinor: rank.remainingMinor } : null,
    timerActive: Boolean(session),
    socialSecondsToday: socialSeconds,
  };
}
