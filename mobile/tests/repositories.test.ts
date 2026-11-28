import { createTestDatabase, prepareSchema } from "./helpers/test-db";

let mockDb: ReturnType<typeof createTestDatabase>;
jest.mock("../src/database/client", () => ({ getSQLiteDatabase: () => mockDb }));
jest.mock("expo-crypto", () => ({ randomUUID: () => require("crypto").randomUUID() }));

import { createTask, setTaskCompleted, deleteTask, listTasksForDate } from "../src/database/repositories/task-repository";
import { getPointSummary } from "../src/database/repositories/points-repository";
import { createExpense, updateExpense, deleteExpense, listExpensesForMonth } from "../src/database/repositories/expense-repository";
import { getBudgetOverview, setMonthlyBudget, setCategoryLimit, copyPreviousMonthBudget } from "../src/database/repositories/budget-repository";
import { allocateToGoal, completeGoal, createGoal, deleteGoal, getPointBreakdown, listGoals, withdrawFromGoal } from "../src/database/repositories/goal-repository";
import { createIdea, deleteIdea, ideaBonusesLeftToday } from "../src/database/repositories/idea-repository";
import { startSession, stopSession, socialSecondsForDate } from "../src/database/repositories/timer-repository";
import { listTrophies } from "../src/database/repositories/trophy-repository";
import { exportTables, replaceAllTables } from "../src/database/repositories/backup-repository";
import { addDailyTasksFor, createDailyTask, listDailyTasks, stopDailyTask } from "../src/database/repositories/daily-task-repository";
import { localDateKey, monthOf, shiftDateKey, shiftMonth } from "../src/lib/dates";

const today = localDateKey();
const expense = (overrides: Partial<Parameters<typeof createExpense>[0]> = {}) => ({ amount: 120, categoryId: "food", paymentMethodId: "cash", purchaseDate: today, purchaseTime: "12:30", description: "Lunch", deductPoints: true, ...overrides });
const task = (title: string, reward: number) => createTask({ title, description: "", scheduledDate: today, scheduledTime: null, priority: false, reward });

beforeEach(async () => {
  mockDb = createTestDatabase();
  await prepareSchema(mockDb);
});

describe("tasks and trophies", () => {
  it("awards once, reverses on reopen, and unlocks a trophy at 100 lifetime points", async () => {
    const id = await task("Write report", 100);
    const unlocked = await setTaskCompleted(id, true);
    expect(unlocked.map((t) => t.id)).toEqual(["starter"]);
    expect(await setTaskCompleted(id, true)).toEqual([]);
    expect((await getPointSummary()).availableMinor).toBe(10000);
    await setTaskCompleted(id, false);
    expect(await getPointSummary()).toEqual({ availableMinor: 0, lifetimeMinor: 0 });
    const { trophies } = await listTrophies();
    expect(trophies.find((t) => t.id === "starter")?.qualified_at).toBeTruthy();
  });

  it("reverses a completed task's reward when it is deleted", async () => {
    const id = await task("Gym", 15);
    await setTaskCompleted(id, true);
    await deleteTask(id);
    expect((await getPointSummary()).availableMinor).toBe(0);
    expect(await listTasksForDate(today)).toHaveLength(0);
  });
});

describe("expenses", () => {
  it("deducts points without touching lifetime earnings, and gives them back on delete", async () => {
    await setTaskCompleted(await task("Earn", 500), true);
    const { id, deductedMinor } = await createExpense(expense());
    expect(deductedMinor).toBe(12000);
    expect(await getPointSummary()).toEqual({ availableMinor: 38000, lifetimeMinor: 50000 });
    await updateExpense(id, expense({ amount: 100 }));
    expect((await getPointSummary()).availableMinor).toBe(40000);
    await updateExpense(id, expense({ amount: 100, deductPoints: false }));
    expect((await getPointSummary()).availableMinor).toBe(50000);
    await updateExpense(id, expense({ amount: 80, deductPoints: true }));
    expect((await getPointSummary()).availableMinor).toBe(42000);
    await deleteExpense(id);
    expect((await getPointSummary()).availableMinor).toBe(50000);
    expect(await listExpensesForMonth(monthOf(today))).toHaveLength(0);
  });

  it("can record budget-only purchases", async () => {
    await createExpense(expense({ deductPoints: false }));
    expect((await getPointSummary()).availableMinor).toBe(0);
    expect((await listExpensesForMonth(monthOf(today)))[0].category_name).toBe("Food");
  });
});

describe("budgets", () => {
  it("reports near and over category limits against recorded spending", async () => {
    const month = monthOf(today);
    await setMonthlyBudget(month, 100000);
    await setCategoryLimit(month, "food", 15000);
    await setCategoryLimit(month, "transportation", 5000);
    await createExpense(expense({ amount: 125 }));
    await createExpense(expense({ amount: 60, categoryId: "transportation", deductPoints: false }));
    const overview = await getBudgetOverview(month);
    expect(overview.total).toMatchObject({ state: "on_track", spentMinor: 18500, remainingMinor: 81500 });
    expect(overview.categories.find((c) => c.id === "food")?.status.state).toBe("near");
    expect(overview.categories.find((c) => c.id === "transportation")?.status.state).toBe("over");
    expect(overview.categories.find((c) => c.id === "health")?.status.state).toBe("unset");
  });

  it("copies last month's plan into an empty month", async () => {
    const month = monthOf(today);
    await setMonthlyBudget(shiftMonth(month, -1), 50000);
    await setCategoryLimit(shiftMonth(month, -1), "food", 20000);
    expect(await copyPreviousMonthBudget(month)).toBe(true);
    const overview = await getBudgetOverview(month);
    expect(overview.total.limitMinor).toBe(50000);
    expect(overview.categories.find((c) => c.id === "food")?.status.limitMinor).toBe(20000);
  });
});

describe("goals", () => {
  it("sets points aside without spending them, then spends the target when reached", async () => {
    await setTaskCompleted(await task("Earn", 300), true);
    const goalId = await createGoal({ title: "Headphones", description: "", targetMinor: 25000, targetDate: null });
    expect((await listGoals())[0].featured).toBe(1);
    expect(await allocateToGoal(goalId, 15000)).toBe(50);
    expect(await getPointBreakdown()).toEqual({ availableMinor: 30000, reservedMinor: 15000, freeMinor: 15000 });
    await expect(allocateToGoal(goalId, 20000)).rejects.toThrow("more than this goal still needs");
    await expect(completeGoal(goalId)).rejects.toThrow("Set aside");
    await withdrawFromGoal(goalId, 5000);
    await expect(withdrawFromGoal(goalId, 20000)).rejects.toThrow("only take back");
    expect(await allocateToGoal(goalId, 15000)).toBe(100);
    await completeGoal(goalId);
    expect(await getPointBreakdown()).toEqual({ availableMinor: 5000, reservedMinor: 0, freeMinor: 5000 });
    expect((await getPointSummary()).lifetimeMinor).toBe(30000);
  });

  it("will not set aside points the user doesn't have, and deleting releases them", async () => {
    await setTaskCompleted(await task("Earn", 50), true);
    const goalId = await createGoal({ title: "Book", description: "", targetMinor: 40000, targetDate: null });
    await expect(allocateToGoal(goalId, 6000)).rejects.toThrow("free points");
    await allocateToGoal(goalId, 5000);
    await deleteGoal(goalId);
    expect((await getPointBreakdown()).freeMinor).toBe(5000);
  });
});

describe("ideas", () => {
  it("awards the first three ideas of the day and takes the bonus back if removed", async () => {
    const results = [];
    for (const title of ["One", "Two", "Three", "Four"]) results.push(await createIdea({ title, notes: "" }, null));
    expect(results.map((r) => r.awardedMinor)).toEqual([500, 500, 500, 0]);
    expect(await ideaBonusesLeftToday()).toBe(0);
    expect((await getPointSummary()).lifetimeMinor).toBe(1500);
    await deleteIdea(results[0].id);
    expect((await getPointSummary()).lifetimeMinor).toBe(1000);
    expect(await ideaBonusesLeftToday()).toBe(1);
  });

  it("stores and returns photo paths for deletion", async () => {
    const { id } = await createIdea({ title: "Sketch", notes: "a" }, { id: "att-1", localUri: "file:///photo.jpg", mimeType: "image/jpeg" });
    expect(await deleteIdea(id)).toEqual(["file:///photo.jpg"]);
  });
});

describe("social timer", () => {
  it("charges full minutes at the rate chosen when the session started", async () => {
    const session = await startSession(200, true);
    const later = new Date(new Date(session.started_at).getTime() + (5 * 60 + 42) * 1000);
    expect(await stopSession(later)).toEqual({ elapsedSeconds: 342, amountMinor: 1000, deducted: true });
    expect((await getPointSummary()).availableMinor).toBe(-1000);
    expect(await socialSecondsForDate(localDateKey(new Date(session.started_at)), later)).toBe(342);
    expect(await stopSession(later)).toBeNull();
  });

  it("only tracks time when point deduction is off", async () => {
    const session = await startSession(100, false);
    const later = new Date(new Date(session.started_at).getTime() + 3 * 60 * 1000);
    expect(await stopSession(later)).toEqual({ elapsedSeconds: 180, amountMinor: 300, deducted: false });
    expect((await getPointSummary()).availableMinor).toBe(0);
  });
});

describe("backup", () => {
  it("restores an exported copy exactly, replacing newer changes", async () => {
    await setTaskCompleted(await task("Keep me", 20), true);
    await createExpense(expense());
    await createIdea({ title: "Idea", notes: "" }, { id: "att-2", localUri: "file:///a.jpg", mimeType: "image/jpeg" });
    const snapshot = JSON.parse(JSON.stringify(await exportTables()));
    await task("Added after backup", 5);
    await createExpense(expense({ amount: 5 }));
    await replaceAllTables(snapshot);
    expect((await listTasksForDate(today)).map((t) => t.title)).toEqual(["Keep me"]);
    expect(await exportTables()).toMatchObject({ tables: snapshot.tables });
  });

  it("leaves data untouched when a restore fails part-way", async () => {
    await task("Original", 10);
    const snapshot = JSON.parse(JSON.stringify(await exportTables()));
    snapshot.tables.task_completions.push({ id: "x", task_id: "missing-task", sequence: 1, completed_at: "2026-01-01", active: 1 });
    await expect(replaceAllTables(snapshot)).rejects.toThrow();
    expect((await listTasksForDate(today)).map((t) => t.title)).toEqual(["Original"]);
  });
});

describe("every-day tasks", () => {
  const tomorrow = shiftDateKey(today, 1);
  const values = { title: "Stretch", description: "", scheduledDate: today, scheduledTime: null, priority: false, reward: 10 };

  it("adds one copy per day, each earning its own reward, and stops when asked", async () => {
    await createDailyTask(values);
    expect((await listTasksForDate(today)).map((t) => t.title)).toEqual(["Stretch"]);
    await addDailyTasksFor(today);
    expect(await listTasksForDate(today)).toHaveLength(1);

    await addDailyTasksFor(tomorrow);
    await addDailyTasksFor(tomorrow);
    const next = await listTasksForDate(tomorrow);
    expect(next).toHaveLength(1);

    await setTaskCompleted((await listTasksForDate(today))[0].id, true);
    await setTaskCompleted(next[0].id, true);
    expect((await getPointSummary()).availableMinor).toBe(2000);

    await stopDailyTask((await listDailyTasks())[0].id);
    await addDailyTasksFor(shiftDateKey(today, 2));
    expect(await listTasksForDate(shiftDateKey(today, 2))).toHaveLength(0);
  });

  it("doesn't bring back a day's copy after it is deleted", async () => {
    await createDailyTask(values);
    await deleteTask((await listTasksForDate(today))[0].id);
    await addDailyTasksFor(today);
    expect(await listTasksForDate(today)).toHaveLength(0);
  });
});
