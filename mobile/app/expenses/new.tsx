import { useLocalSearchParams, useRouter } from "expo-router";
import { ExpenseForm } from "../../src/features/money/ExpenseForm";
import { createExpense } from "../../src/database/repositories/expense-repository";
import { setSetting, SETTINGS } from "../../src/database/repositories/settings-repository";
import { formatPeso, formatPts } from "../../src/features/points/points-engine";
import { feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { isValidDateKey } from "../../src/lib/dates";

/** Optional params let other screens prefill: ?amount=250&note=Headphones&deduct=0&date=2026-11-28 */
export default function NewExpenseScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ amount?: string; note?: string; deduct?: string; date?: string }>();
  const amount = params.amount ? Number(params.amount) : undefined;
  return (
    <ExpenseForm
      initial={{
        amount: amount && Number.isFinite(amount) ? amount : undefined,
        description: params.note ?? "",
        deductPoints: params.deduct === "0" ? false : params.deduct === "1" ? true : undefined,
        purchaseDate: params.date && isValidDateKey(params.date) ? params.date : undefined,
      }}
      submitLabel="Save purchase"
      onSubmit={async (values) => {
        const result = await createExpense(values);
        // Remembering the last choices is a convenience: if it fails, the saved purchase must not be reported as failed.
        await Promise.all([setSetting(SETTINGS.lastCategoryId, values.categoryId), setSetting(SETTINGS.lastPaymentMethodId, values.paymentMethodId)]).catch(() => undefined);
        haptic.success();
        feedback.show({ title: `Saved · ${formatPeso(Math.round(values.amount * 100))}`, message: result.deductedMinor ? `${formatPts(result.deductedMinor)} came off your points.` : "Counted in your budget only.", action: { label: "Calendar", href: "/spending" } });
        router.back();
      }}
    />
  );
}
