/**
 * Ask START: a local, rule-based guide. It only reads the snapshot it is given,
 * never invents data, and never calls a network service.
 */
import { formatPeso, formatPts } from "../points/points-engine";
import { formatDuration } from "../timer/timer-engine";

export type AssistantSnapshot = {
  name: string;
  openTasks: { id: string; title: string; priority: boolean; time: string | null; rewardMinor: number }[];
  doneTodayCount: number;
  availableMinor: number;
  lifetimeMinor: number;
  freeMinor: number;
  monthSpentMinor: number;
  monthBudgetMinor: number | null;
  categoriesOver: string[];
  categoriesNear: string[];
  featuredGoal: { id: string; title: string; targetMinor: number; allocatedMinor: number } | null;
  ideaBonusesLeft: number;
  nextTrophy: { name: string; remainingMinor: number } | null;
  timerActive: boolean;
  socialSecondsToday: number;
};

export type AssistantAction = { label: string; href: string };

export type AssistantReply = {
  text: string;
  actions: AssistantAction[];
  /** Set when the user asked START to add a task; the screen performs the write. */
  addTaskTitle?: string;
  /** Short facts shown as a compact summary under the reply. */
  facts?: { label: string; value: string }[];
};

const open = (href: string, label: string): AssistantAction => ({ label, href });

function nextTaskReply(s: AssistantSnapshot): AssistantReply {
  if (!s.openTasks.length) {
    return {
      text: s.doneTodayCount ? `Everything on today's list is done — ${s.doneTodayCount} ${s.doneTodayCount === 1 ? "task" : "tasks"}. You could plan tomorrow, or rest.` : "Today's list is empty. Add one small task you can finish in ten minutes — that's a good start.",
      actions: [open("/plan", "Open Plan"), open("/tasks/new", "Add a task")],
    };
  }
  const first = s.openTasks[0];
  const reason = first.priority ? "it's marked as a priority" : first.time ? `it's planned for ${first.time}` : "it's next on your list";
  return {
    text: `Start with "${first.title}" — ${reason}. It's worth ${formatPts(first.rewardMinor)}. ${s.openTasks.length > 1 ? `After that, ${s.openTasks.length - 1} more ${s.openTasks.length - 1 === 1 ? "task is" : "tasks are"} waiting.` : "It's the last one for today."}`,
    actions: [open("/plan", "Open today's tasks")],
    facts: [{ label: "Open today", value: String(s.openTasks.length) }, { label: "Done today", value: String(s.doneTodayCount) }],
  };
}

function budgetReply(s: AssistantSnapshot): AssistantReply {
  const facts = [{ label: "Spent this month", value: formatPeso(s.monthSpentMinor) }];
  if (s.monthBudgetMinor == null) {
    return { text: `You've recorded ${formatPeso(s.monthSpentMinor)} in purchases this month. Set a monthly budget and I can tell you how much is left.`, actions: [open("/budget", "Set a budget"), open("/spending", "Review spending")], facts };
  }
  const left = s.monthBudgetMinor - s.monthSpentMinor;
  facts.push({ label: "Monthly budget", value: formatPeso(s.monthBudgetMinor) });
  const categoryNote = s.categoriesOver.length ? ` ${s.categoriesOver.join(", ")} ${s.categoriesOver.length === 1 ? "has" : "have"} gone over the planned amount.` : s.categoriesNear.length ? ` ${s.categoriesNear.join(", ")} ${s.categoriesNear.length === 1 ? "is" : "are"} getting close to the limit.` : "";
  return {
    text: left >= 0 ? `You have ${formatPeso(left)} left of your ${formatPeso(s.monthBudgetMinor)} budget this month.${categoryNote}` : `You've gone ${formatPeso(-left)} over this month's ${formatPeso(s.monthBudgetMinor)} budget.${categoryNote}`,
    actions: [open("/money", "Open Money"), open("/spending", "Spending calendar")],
    facts,
  };
}

function pointsReply(s: AssistantSnapshot): AssistantReply {
  return {
    text: `You have ${formatPts(s.availableMinor)} available. ${formatPts(Math.max(0, s.availableMinor - s.freeMinor))} of that is set aside for goals, so ${formatPts(Math.max(0, s.freeMinor))} is free to use. Points are planning values in START, not real money.`,
    actions: [open("/points", "Points history")],
    facts: [{ label: "Lifetime earned", value: formatPts(s.lifetimeMinor) }],
  };
}

function goalReply(s: AssistantSnapshot): AssistantReply {
  const goal = s.featuredGoal;
  if (!goal) return { text: "You don't have a savings goal yet. Pick something you'd like to work toward and set points aside for it bit by bit.", actions: [open("/goals/new", "Create a goal")] };
  const remaining = Math.max(0, goal.targetMinor - goal.allocatedMinor);
  return {
    text: remaining ? `"${goal.title}" has ${formatPts(goal.allocatedMinor)} of ${formatPts(goal.targetMinor)} set aside. ${formatPts(remaining)} to go${s.freeMinor > 0 ? ` — you have ${formatPts(s.freeMinor)} free you could add.` : "."}` : `"${goal.title}" is fully funded. When you get it, mark it as reached.`,
    actions: [open(`/goals/${goal.id}`, "View goal")],
  };
}

function trophyReply(s: AssistantSnapshot): AssistantReply {
  return {
    text: s.nextTrophy ? `You've earned ${formatPts(s.lifetimeMinor)} in total. ${formatPts(s.nextTrophy.remainingMinor)} more unlocks ${s.nextTrophy.name}. Spending never takes a trophy away.` : `You've unlocked every rank with ${formatPts(s.lifetimeMinor)} earned. Everything from here is extra.`,
    actions: [open("/trophies", "See trophies")],
  };
}

function ideaReply(s: AssistantSnapshot): AssistantReply {
  return {
    text: s.ideaBonusesLeft ? `Try this: what's one small thing in your day that could be easier? Write it down. Your next ${s.ideaBonusesLeft} ${s.ideaBonusesLeft === 1 ? "idea earns" : "ideas earn"} 5 points each today.` : "You've collected today's idea bonuses. Keep writing anyway — ideas are saved whether or not they earn points.",
    actions: [open("/ideas/new", "Write an idea")],
  };
}

function socialReply(s: AssistantSnapshot): AssistantReply {
  return {
    text: s.timerActive ? `A social media session is running. You've logged ${formatDuration(s.socialSecondsToday)} today, including this one.` : `You've logged ${formatDuration(s.socialSecondsToday)} of social media time today. Start the timer on Plan when you open an app — I can't see other apps myself. It only takes points, never your ₱ money.`,
    actions: [open("/plan", "Open timer")],
  };
}

const topics: { test: RegExp; reply: (s: AssistantSnapshot) => AssistantReply }[] = [
  { test: /\b(budget|spend|spent|spending|expense|expenses|limit|purchase|bought)\b/, reply: budgetReply },
  { test: /\b(goal|goals|saving|save for|savings|want to buy)\b/, reply: goalReply },
  { test: /\b(trophy|trophies|rank|ranks|unlock|achievement|achievements)\b/, reply: trophyReply },
  { test: /\b(idea|ideas|creative|brainstorm|inspiration|journal)\b/, reply: ideaReply },
  { test: /\b(social|scroll|scrolling|screen time|timer)\b/, reply: socialReply },
  { test: /\b(point|points|balance|earned|pts)\b/, reply: pointsReply },
  { test: /\b(task|tasks|todo|to do|next|today|priority|plan|start|focus|lazy|stuck)\b/, reply: nextTaskReply },
];

const ADD_TASK = /^(?:please\s+)?(?:add|create|new)\s+(?:a\s+)?task(?:\s*[:\-]\s*|\s+)(.{2,120})$/i;

export function assistantReply(question: string, snapshot: AssistantSnapshot): AssistantReply {
  const text = question.trim();
  const add = text.match(ADD_TASK);
  if (add) {
    const title = add[1].trim().replace(/[?.!]+$/, "");
    if (title.length >= 2) return { text: `Added "${title}" to today's list for 10 pts. You can change it anytime from Plan.`, actions: [open("/plan", "Open Plan")], addTaskTitle: title };
  }
  const q = text.toLowerCase();
  const topic = topics.find((item) => item.test.test(q));
  if (topic) return topic.reply(snapshot);
  return {
    text: "I can only help with what's in START: your tasks, points, spending and budget, goals, ideas, trophies and social media time. Try one of these:",
    actions: [],
    facts: undefined,
  };
}

/** Suggestions adapt to what is actually in the user's data. */
export function suggestedQuestions(s: AssistantSnapshot): string[] {
  const list: string[] = [];
  if (s.openTasks.length) list.push("What should I do next?");
  if (s.categoriesOver.length || s.categoriesNear.length) list.push("How is my budget doing?");
  if (s.nextTrophy && s.nextTrophy.remainingMinor <= 5000) list.push("How close am I to my next trophy?");
  if (s.featuredGoal) list.push(`How far is "${s.featuredGoal.title}"?`);
  if (s.ideaBonusesLeft > 0) list.push("Give me an idea prompt");
  if (s.monthBudgetMinor == null) list.push("How much did I spend this month?");
  list.push("How many points do I have?");
  if (!s.openTasks.length) list.push("What should I do next?");
  return [...new Set(list)].slice(0, 4);
}

/** Opening line that reflects the user's day. */
export function welcomeMessage(s: AssistantSnapshot, greeting: string): string {
  const name = s.name ? `, ${s.name}` : "";
  if (s.openTasks.length) return `${greeting}${name}. You have ${s.openTasks.length} ${s.openTasks.length === 1 ? "task" : "tasks"} left today. Ask me where to start, or about your money and goals.`;
  if (s.doneTodayCount) return `${greeting}${name}. Today's list is done. Want to check your budget or goals?`;
  return `${greeting}${name}. I can help you plan, check spending, and see how your goals are going.`;
}
