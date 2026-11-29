import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ExpenseForm } from "../../src/features/money/ExpenseForm";
import { Button } from "../../src/components/Button";
import { EmptyState } from "../../src/components/layout";
import { ART } from "../../src/components/illustrations";
import { deleteExpense, getExpense, updateExpense, type ExpenseRecord } from "../../src/database/repositories/expense-repository";
import { formatPeso, formatPts } from "../../src/features/points/points-engine";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { ask } from "../../src/lib/choice";
import { colors, spacing, type as t } from "../../src/theme";

export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [expense, setExpense] = useState<ExpenseRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { if (id) getExpense(id).then(setExpense).finally(() => setLoaded(true)); }, [id]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center" }}><Text style={t.caption}>Opening purchase…</Text></View>;
  if (!expense) return <View style={{ flex: 1, backgroundColor: colors.cream, padding: spacing.xl, justifyContent: "center" }}><EmptyState sprite={ART.receipt} title="This purchase isn't here anymore" body="It may have been removed already." action={{ label: "Go back", onPress: () => router.back() }} /></View>;

  const deducted = expense.point_transaction_id ? expense.amount_minor : 0;

  function confirmDelete() {
    ask("Remove this purchase?", `${formatPeso(expense!.amount_minor)} will no longer count toward your budget.${deducted ? ` ${formatPts(deducted)} will go back to your points.` : ""}`, [
      { text: "Keep it", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => {
        try { await deleteExpense(expense!.id); feedback.show({ title: "Purchase removed", message: deducted ? `${formatPts(deducted)} returned to your points.` : undefined }); router.back(); }
        catch (e) { feedback.show({ title: "Couldn't remove it", message: errorMessage(e), tone: "warning" }); }
      } },
    ]);
  }

  return (
    <ExpenseForm
      initial={{ amount: expense.amount_minor / 100, categoryId: expense.category_id, paymentMethodId: expense.payment_method_id, purchaseDate: expense.purchase_date, purchaseTime: expense.purchase_time ?? "", description: expense.description, deductPoints: expense.deduct_points === 1 }}
      previousDeductionMinor={deducted}
      submitLabel="Save changes"
      onSubmit={async (values) => { await updateExpense(expense.id, values); feedback.show({ title: "Purchase updated" }); router.back(); }}
      extraActions={<Button title="Remove purchase" icon="trash" variant="danger" compact onPress={confirmDelete} />}
    />
  );
}
