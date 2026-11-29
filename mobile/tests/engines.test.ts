import { budgetStatus, totalsByDate } from "../src/features/money/budget-engine";
import { expenseFormSchema, parseAmountText } from "../src/features/money/validation";
import { crossedMilestone, goalProgress, validateAllocation } from "../src/features/goals/goal-engine";
import { nextRewardSlot } from "../src/features/ideas/idea-rules";
import { formatClock, formatDuration, sessionChargeMinor } from "../src/features/timer/timer-engine";
import { newlyQualified, rankProgress } from "../src/features/trophies/trophy-engine";
import { assistantReply, suggestedQuestions, type AssistantSnapshot } from "../src/features/assistant/assistant";
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, BACKUP_TABLES, validateBackup, type BackupTable, type Row } from "../src/features/backup/backup-format";
import { isPickerCancellation } from "../src/features/backup/picker-errors";
import { formatPeso, formatPts } from "../src/features/points/points-engine";
import { monthGrid, shiftMonth, weekOf } from "../src/lib/dates";

describe("budget engine", () => {
  it("classifies spending against limits", () => {
    expect(budgetStatus(5000, null).state).toBe("unset");
    expect(budgetStatus(7999, 10000).state).toBe("on_track");
    expect(budgetStatus(8000, 10000).state).toBe("near");
    expect(budgetStatus(10001, 10000)).toMatchObject({ state: "over", remainingMinor: -1, usedRatio: 1 });
    expect(totalsByDate([{ purchase_date: "2026-11-01", amount_minor: 5 }, { purchase_date: "2026-11-01", amount_minor: 7 }])).toEqual({ "2026-11-01": 12 });
  });
  it("parses typed amounts and validates purchases", () => {
    expect(parseAmountText("1,200.50")).toBe(1200.5);
    expect(parseAmountText("12a")).toBeNaN();
    const base = { amount: 10, categoryId: "food", paymentMethodId: "cash", purchaseDate: "2026-11-28", purchaseTime: "09:05", description: "", deductPoints: true };
    expect(expenseFormSchema.safeParse(base).success).toBe(true);
    expect(expenseFormSchema.safeParse({ ...base, amount: 1.005 }).success).toBe(false);
    expect(expenseFormSchema.safeParse({ ...base, purchaseDate: "2026-02-30" }).success).toBe(false);
  });
});

describe("goal engine", () => {
  it("tracks progress and milestones", () => {
    expect(goalProgress(2500, 10000)).toEqual({ pct: 25, remainingMinor: 7500, reached: false });
    expect(crossedMilestone(2000, 7600, 10000)).toBe(75);
    expect(crossedMilestone(2600, 4000, 10000)).toBeNull();
    expect(validateAllocation(100, 50, 0, 1000)).toMatch(/free points/);
  });
});

describe("small rules", () => {
  it("fills idea reward slots in order", () => {
    expect(nextRewardSlot([])).toBe(1);
    expect(nextRewardSlot([1, 3])).toBe(2);
    expect(nextRewardSlot([1, 2, 3])).toBeNull();
  });
  it("charges only full minutes and formats time", () => {
    expect(sessionChargeMinor(119, 500)).toBe(500);
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatDuration(3900)).toBe("1h 05m");
  });
  it("keeps points and pesos visually distinct", () => {
    expect(formatPts(1050)).toBe("10.50 pts");
    expect(formatPts(1000)).toBe("10 pts");
    expect(formatPts(100)).toBe("1 pt");
    expect(formatPeso(-1050)).toBe("−₱10.50");
  });
  it("builds calendar grids", () => {
    expect(weekOf("2026-11-28")[0]).toBe("2026-11-22");
    expect(monthGrid("2026-11")[0][0]).toBe("2026-11-01");
    expect(monthGrid("2026-11")[3][6]).toBe("2026-11-28");
    expect(monthGrid("2026-02").flat().filter(Boolean)).toHaveLength(28);
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("trophy engine", () => {
  const defs = [{ id: "a", name: "A", threshold_minor: 0, sort_order: 0 }, { id: "b", name: "B", threshold_minor: 10000, sort_order: 1 }, { id: "c", name: "C", threshold_minor: 50000, sort_order: 2 }];
  it("reports progress toward the next rank", () => {
    expect(rankProgress(defs, 30000)).toMatchObject({ current: { id: "b" }, next: { id: "c" }, pct: 50, remainingMinor: 20000 });
    expect(rankProgress(defs, 60000)).toMatchObject({ next: null, pct: 100 });
    expect(newlyQualified(defs, 12000, new Set(["a"])).map((d) => d.id)).toEqual(["b"]);
  });
});

describe("Ask START", () => {
  const snapshot: AssistantSnapshot = {
    name: "Ana", openTasks: [{ id: "1", title: "Essay outline", priority: true, time: null, rewardMinor: 2000 }], doneTodayCount: 1,
    availableMinor: 50000, lifetimeMinor: 90000, freeMinor: 30000, monthSpentMinor: 120000, monthBudgetMinor: 100000,
    categoriesOver: ["Food"], categoriesNear: [], featuredGoal: { id: "g", title: "Bike", targetMinor: 80000, allocatedMinor: 20000 },
    ideaBonusesLeft: 2, nextTrophy: { name: "The Achiever", remainingMinor: 10000 }, timerActive: false, socialSecondsToday: 1500,
  };
  it("answers from the user's own data with links to the right screen", () => {
    const next = assistantReply("What should I do next?", snapshot);
    expect(next.text).toContain("Essay outline");
    expect(next.actions[0].href).toBe("/plan");
    const budget = assistantReply("how is my budget", snapshot);
    expect(budget.text).toContain("over");
    expect(budget.text).toContain("Food");
    expect(assistantReply("trophy?", snapshot).text).toContain("The Achiever");
    expect(assistantReply("how far is my goal", snapshot).actions[0].href).toBe("/goals/g");
  });
  it("handles add-task requests and unsupported questions honestly", () => {
    expect(assistantReply("add task: call mom", snapshot).addTaskTitle).toBe("call mom");
    const unknown = assistantReply("what's the weather?", snapshot);
    expect(unknown.text).toContain("only help");
    expect(unknown.addTaskTitle).toBeUndefined();
  });
  it("suggests questions that fit the data", () => {
    const list = suggestedQuestions(snapshot);
    expect(list).toContain("What should I do next?");
    expect(list).toContain("How is my budget doing?");
    expect(list.length).toBeLessThanOrEqual(4);
  });
});

describe("backup validation", () => {
  it("rejects files that are not START backups or are from newer versions", () => {
    expect(validateBackup({ hello: 1 }, 1)).toMatchObject({ ok: false });
    expect(validateBackup({ format: "start-backup", formatVersion: 1, schemaVersion: 9, tables: {} }, 1)).toMatchObject({ ok: false, reason: expect.stringContaining("newer") });
  });
  it("accepts a complete portable backup and rejects damaged photo payloads", () => {
    const tables = Object.fromEntries(BACKUP_TABLES.map((table) => [table, []])) as unknown as Record<BackupTable, Row[]>;
    tables.ideas.push({ id: "idea-1", title: "Fixture idea", notes: "", created_at: "2026-11-29T00:00:00.000Z", updated_at: "2026-11-29T00:00:00.000Z", reward_eligible: 0, awarded_minor: 0 });
    tables.idea_attachments.push({ id: "attachment-1", idea_id: "idea-1", local_uri: "fixture://photo", mime_type: "image/jpeg", created_at: "2026-11-29T00:00:00.000Z" });
    const backup = { format: BACKUP_FORMAT, formatVersion: BACKUP_FORMAT_VERSION, schemaVersion: 1, exportedAt: "2026-11-29T00:00:00.000Z", tables, photos: { "attachment-1": "/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==" } };
    expect(validateBackup(backup, 1)).toMatchObject({ ok: true, counts: { tasks: 0, expenses: 0, ideas: 1, goals: 0 } });
    expect(validateBackup({ ...backup, photos: { "idea-1": "not base64" } }, 1)).toMatchObject({ ok: false, reason: expect.stringContaining("photo") });
    expect(validateBackup({ ...backup, exportedAt: "not a date" }, 1)).toMatchObject({ ok: false, reason: expect.stringContaining("date") });
  });
});

describe("iOS document picker cancellation (SDK 58)", () => {
  it("treats a cancelled picker as a quiet cancel but surfaces real errors", () => {
    expect(isPickerCancellation({ code: "ERR_FILE_PICKING_CANCELLED", message: "x" })).toBe(true);
    expect(isPickerCancellation(new Error("File picking was cancelled by the user"))).toBe(true);
    expect(isPickerCancellation(new Error("File picking is already in progress"))).toBe(false);
    expect(isPickerCancellation(null)).toBe(false);
  });
});
