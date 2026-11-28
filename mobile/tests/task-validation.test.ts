import { taskFormSchema } from "../src/features/plan/validation";

describe("task form validation", () => {
  it("accepts a task with a useful description and fractional points", () => {
    expect(taskFormSchema.safeParse({ title: "  Read chapter  ", description: "Start with ten pages", scheduledDate: "2026-11-28", scheduledTime: "09:15", priority: true, reward: 12.5 }).success).toBe(true);
    expect(taskFormSchema.safeParse({ title: "Read", description: "", scheduledDate: "2026-11-28", scheduledTime: "", priority: false, reward: 1 }).success).toBe(true);
  });
  it("requires a task title and validates date format and decimal precision", () => {
    expect(taskFormSchema.safeParse({ title: " ", description: "", scheduledDate: "2026/11/28", scheduledTime: "", priority: false, reward: 1.111 }).success).toBe(false);
    expect(taskFormSchema.safeParse({ title: "Date", description: "", scheduledDate: "2026-02-30", scheduledTime: "", priority: false, reward: 1 }).success).toBe(false);
  });
});
