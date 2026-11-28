import { z } from "zod";
import { isValidDateKey } from "../../lib/dates";

const twoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7;

export const expenseFormSchema = z.object({
  amount: z.number({ invalid_type_error: "Enter how much you spent." })
    .positive("Enter an amount greater than zero.")
    .max(1_000_000, "That amount is too large for one purchase.")
    .refine(twoDecimals, "Use no more than two decimal places."),
  categoryId: z.string().min(1, "Choose a category."),
  paymentMethodId: z.string().min(1, "Choose how you paid."),
  purchaseDate: z.string().refine(isValidDateKey, "Choose a real date."),
  purchaseTime: z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:30.").nullable().optional(),
  description: z.string().trim().max(200, "Keep the note under 200 characters.").default(""),
  deductPoints: z.boolean(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

/** Accepts "120", "120.5", "1,200.50". Returns NaN when the text is not a number. */
export function parseAmountText(text: string): number {
  const cleaned = text.replace(/[,₱\s]/g, "");
  if (!cleaned) return Number.NaN;
  if (!/^\d*\.?\d*$/.test(cleaned)) return Number.NaN;
  return Number(cleaned);
}
