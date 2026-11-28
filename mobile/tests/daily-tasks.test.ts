import { dailyCopyId, dailyIdOf, dueOn, parseDailyTasks, type DailyTask } from "../src/features/plan/daily-tasks";

const daily = (over: Partial<DailyTask> = {}): DailyTask => ({
  id: "a1b2-c3d4", title: "Stretch", description: "", time: null, priority: false, reward: 10, startDate: "2026-11-29", lastAdded: null, ...over,
});

describe("every-day tasks", () => {
  it("gives each day's copy a predictable id and reads the repeating task back from it", () => {
    const id = dailyCopyId("a1b2-c3d4", "2026-11-30");
    expect(id).toBe("daily-a1b2-c3d4-2026-11-30");
    expect(dailyIdOf(id)).toBe("a1b2-c3d4");
    expect(dailyIdOf("3f2a-9c1e-ordinary-task")).toBeNull();
  });

  it("is due from its start day, once per day", () => {
    expect(dueOn([daily()], "2026-11-28")).toHaveLength(0);
    expect(dueOn([daily()], "2026-11-29")).toHaveLength(1);
    expect(dueOn([daily({ lastAdded: "2026-11-29" })], "2026-11-29")).toHaveLength(0);
    expect(dueOn([daily({ lastAdded: "2026-11-29" })], "2026-11-30")).toHaveLength(1);
  });

  it("ignores unreadable saved data instead of failing", () => {
    expect(parseDailyTasks("not json")).toEqual([]);
    expect(parseDailyTasks('{"id":1}')).toEqual([]);
    expect(parseDailyTasks(JSON.stringify([daily(), { id: 2 }]))).toHaveLength(1);
  });
});
