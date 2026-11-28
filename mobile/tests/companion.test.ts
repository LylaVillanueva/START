import { daysBetween, goalLine, moneyLine, planLine, taskCheer } from "../src/features/companion/lines";
import { STARTY_POSES, STARTY_SIZE, PIXEL_PALETTE, compose, startyHead, startySprite } from "../src/components/starty/art";
import { SCENE_POSE, SCENE_SIZE, STARTY_AT, sceneBackdrop, sceneSprite, type PocketScene } from "../src/components/starty/world";

describe("Starty sprites", () => {
  it.each(STARTY_POSES)("%s is 24×24 and uses only palette colours", (pose) => {
    const sprite = startySprite(pose);
    expect(sprite).toHaveLength(STARTY_SIZE.height);
    for (const row of sprite) {
      expect(row).toHaveLength(STARTY_SIZE.width);
      for (const key of row) if (key !== ".") expect(PIXEL_PALETTE[key]).toBeDefined();
    }
  });

  it("keeps the same body in every pose (rows no arm or prop reaches are identical)", () => {
    const neutral = startySprite("neutral");
    for (const pose of STARTY_POSES) {
      const sprite = startySprite(pose);
      for (const row of [21, 22]) expect(sprite[row]).toBe(neutral[row]);
      expect(sprite[19].slice(3, 6)).toBe(neutral[19].slice(3, 6));
      // the head outline and ears are shared too (columns 4–18 of rows 1–4)
      for (const row of [1, 2, 3, 4]) expect(sprite[row].slice(4, 19)).toBe(neutral[row].slice(4, 19));
    }
  });

  it("gives every pose a distinct drawing", () => {
    const drawings = new Set(STARTY_POSES.map((pose) => startySprite(pose).join("\n")));
    expect(drawings.size).toBe(STARTY_POSES.length);
  });

  it("crops a head portrait", () => {
    expect(startyHead()).toHaveLength(15);
    expect(startyHead()[0]).toHaveLength(20);
  });

  it.each(["plan", "money", "ideas", "ask", "you", "goals", "trophies"] as PocketScene[])("scene %s has the declared size and palette", (scene) => {
    const sprite = sceneSprite(scene);
    expect(sprite).toHaveLength(SCENE_SIZE.height);
    for (const row of sprite) {
      expect(row).toHaveLength(SCENE_SIZE.width);
      for (const key of row) if (key !== ".") expect(PIXEL_PALETTE[key]).toBeDefined();
    }
  });
});

describe("what Starty says", () => {
  it("counts days between date keys", () => {
    expect(daysBetween("2026-11-25", "2026-11-28")).toBe(3);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("welcomes people back without mentioning missed days", () => {
    const line = planLine({ total: 4, done: 0, isToday: true, daysAway: 5 })!;
    expect(line.text).toBe("Welcome back. Ready for a fresh start?");
    expect(line.text).not.toMatch(/miss|days|streak|lost/i);
  });

  it("follows the day's progress", () => {
    expect(planLine({ total: 0, done: 0, isToday: true, daysAway: 0 })!.text).toMatch(/start with one task/);
    expect(planLine({ total: 5, done: 2, isToday: true, daysAway: 0 })!.text).toBe("One step closer. 3 to go.");
    expect(planLine({ total: 2, done: 2, isToday: true, daysAway: 0 })!.pose).toBe("happy");
    expect(planLine({ total: 2, done: 0, isToday: false, daysAway: 0 })).toBeNull();
  });

  it("states money facts with exact formatting", () => {
    expect(moneyLine({ state: "on_track", remainingMinor: 35000 }).text).toBe("You have ₱350.00 left to spend this month.");
    expect(moneyLine({ state: "over", remainingMinor: -2549 }).text).toBe("This month is ₱25.49 over plan.");
    expect(moneyLine({ state: "on_track", remainingMinor: 900000, closest: { name: "Food", state: "near", remainingMinor: 35000 } }).text).toBe("You have ₱350.00 left in your food budget this month.");
    expect(moneyLine({ state: "on_track", remainingMinor: 1, closest: { name: "Food", state: "over", remainingMinor: -1000 } }).text).toBe("Food is ₱10.00 over its limit this month.");
    expect(moneyLine({ state: "unset", remainingMinor: null }).text).not.toMatch(/₱/);
  });

  it("never encourages spending or earning", () => {
    const lines = [
      moneyLine({ state: "on_track", remainingMinor: 100 }).text,
      moneyLine({ state: "unset", remainingMinor: null }).text,
      goalLine({ allocatedMinor: 0, remainingMinor: 100, reached: false }).text,
      planLine({ total: 0, done: 0, isToday: true, daysAway: 0 })!.text,
    ];
    for (const text of lines) expect(text).not.toMatch(/buy|treat yourself|earn more|hurry|don't forget|you should/i);
  });

  it("describes goal progress from the numbers", () => {
    expect(goalLine({ allocatedMinor: 5000, remainingMinor: 15000, reached: false }).text).toBe("You're getting closer: 150 pts to go.");
    expect(goalLine({ allocatedMinor: 20000, remainingMinor: 0, reached: true }).pose).toBe("happy");
  });
});

import { assistantReply, type AssistantSnapshot } from "../src/features/assistant/assistant";
import { HELPER_QUESTIONS } from "../src/features/companion/helper-questions";
import { compactPeso } from "../src/features/money/SpendingCalendar";

describe("Starty's helper questions", () => {
  const snapshot: AssistantSnapshot = {
    name: "Lyla", openTasks: [{ id: "t1", title: "Laundry", priority: false, time: null, rewardMinor: 1000 }], doneTodayCount: 1,
    availableMinor: 5000, lifetimeMinor: 9000, freeMinor: 3000, monthSpentMinor: 12000, monthBudgetMinor: 500000,
    categoriesOver: [], categoriesNear: [], featuredGoal: { id: "g1", title: "Headphones", targetMinor: 50000, allocatedMinor: 2000 },
    ideaBonusesLeft: 2, nextTrophy: { name: "The Starter", remainingMinor: 1000 }, timerActive: false, socialSecondsToday: 300,
  };
  const fallback = assistantReply("qwerty zxcv", snapshot).text;

  it.each(Object.entries(HELPER_QUESTIONS).flatMap(([scene, list]) => list.map((question) => [scene, question])))("%s: \"%s\" is understood", (_scene, question) => {
    const reply = assistantReply(question, snapshot);
    expect(reply.text).not.toBe(fallback);
    expect(reply.addTaskTitle).toBeUndefined();
  });
});

describe("spending calendar", () => {
  it("shortens amounts", () => {
    expect(compactPeso(8500)).toBe("₱85");
    expect(compactPeso(123450)).toBe("₱1.2k");
    expect(compactPeso(9999999)).toBe("₱100k");
  });
});

describe("Starty's greeting layer", () => {
  const scenes = Object.keys(SCENE_POSE) as PocketScene[];
  // The animated Starty is drawn over the backdrop; together they must match the still scene exactly.
  it.each(scenes)("%s: backdrop + Starty layer equals the full scene", (scene) => {
    const layered = compose(SCENE_SIZE.width, SCENE_SIZE.height, [{ sprite: sceneBackdrop(scene), x: 0, y: 0 }, { sprite: startySprite(SCENE_POSE[scene]), x: STARTY_AT.x, y: STARTY_AT.y }]);
    expect(layered).toEqual(sceneSprite(scene));
  });
});

describe("task congratulations", () => {
  it("names the task and shows the reward the task already gives", () => {
    expect(taskCheer("Read 10 pages", 1000)).toEqual({ title: "Congratulations!", message: "“Read 10 pages” is done.", reward: "+10 pts" });
    expect(taskCheer("Walk", 1000, true).message).toBe("“Walk” is done. That's everything for today.");
  });
});
