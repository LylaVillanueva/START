import { z } from "zod";

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, "Give this task a name.").max(120, "Keep the title under 120 characters."),
  description: z.string().trim().max(1000, "Keep the description under 1,000 characters.").default(""),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.").refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
  }, "Choose a real calendar date."),
  scheduledTime: z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format.").nullable().optional(),
  priority: z.boolean().default(false),
  reward: z.number().positive("Reward must be greater than zero.").max(100000, "Reward is too large.").refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7, "Use no more than two decimals."),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
