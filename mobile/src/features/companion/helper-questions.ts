import type { PocketScene } from "../../components/starty/world";

/**
 * What Starty can help with on each screen. Every question is answered by the existing
 * offline assistant (features/assistant) from saved data; a test checks each one is understood.
 */
export const HELPER_QUESTIONS: Record<PocketScene, string[]> = {
  plan: ["What should I do next?", "How does the social media timer work?", "How many points do I have?"],
  money: ["How is my budget doing?", "How much did I spend this month?", "How many points do I have?"],
  ideas: ["Give me an idea prompt", "How many points do I have?"],
  ask: [],
  you: ["How close am I to my next trophy?", "How are my goals going?", "How many points do I have?"],
  goals: ["How are my goals going?", "How many points do I have?"],
  trophies: ["How close am I to my next trophy?", "How many points do I have?"],
};

export const HELPER_INTRO: Record<PocketScene, string> = {
  plan: "Need a hand with today? Pick a question.",
  money: "I can sum up your spending and points from what you've recorded.",
  ideas: "Stuck for an idea? I can give you a prompt.",
  ask: "",
  you: "Want to see how far you've come?",
  goals: "I can check how your goals are going.",
  trophies: "I can tell you what the next rank needs.",
};
