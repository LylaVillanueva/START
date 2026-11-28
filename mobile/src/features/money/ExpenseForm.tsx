import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { FormGroup, FormScreen } from "../../components/layout";
import { Button } from "../../components/Button";
import { AmountField, ChoiceGroup, DateField, TextField, TimeField, ToggleRow } from "../../components/fields";
import { listCategories, listPaymentMethods, type Category, type PaymentMethod } from "../../database/repositories/expense-repository";
import { getSetting, SETTINGS } from "../../database/repositories/settings-repository";
import { getPointBreakdown } from "../../database/repositories/goal-repository";
import { expenseFormSchema, parseAmountText, type ExpenseFormValues } from "./validation";
import { formatPts } from "../points/points-engine";
import { currentTimeHHMM, localDateKey } from "../../lib/dates";
import { useDiscardGuard } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";
import { haptic } from "../../lib/haptics";
import { colors, radii, spacing, type as t } from "../../theme";

type Draft = { amount: string; categoryId: string | null; paymentMethodId: string | null; purchaseDate: string; purchaseTime: string; description: string; deductPoints: boolean | null };

/**
 * Fast purchase entry: amount → category → paid with. Date, time and point rule
 * default sensibly (today, now, the category's setting) and stay editable.
 */
export function ExpenseForm({ initial, submitLabel, onSubmit, extraActions, previousDeductionMinor = 0 }: {
  initial?: Partial<ExpenseFormValues>; submitLabel: string; onSubmit: (values: ExpenseFormValues) => Promise<void>; extraActions?: React.ReactNode;
  /** For edits: points this purchase already took, so the preview shows the net change. */
  previousDeductionMinor?: number;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [available, setAvailable] = useState(0);
  const [draft, setDraft] = useState<Draft>({
    amount: initial?.amount ? String(initial.amount) : "", categoryId: initial?.categoryId ?? null, paymentMethodId: initial?.paymentMethodId ?? null,
    purchaseDate: initial?.purchaseDate ?? localDateKey(), purchaseTime: initial?.purchaseTime ?? currentTimeHHMM(), description: initial?.description ?? "",
    deductPoints: initial?.deductPoints ?? null,
  });
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saving, setSaving] = useState(false);
  const guard = useDiscardGuard(dirty && !saving);
  const scroll = useRef<ScrollViewInstance>(null);
  // The note is optional, so it stays one tap away unless the purchase already has one.
  const [showNote, setShowNote] = useState(Boolean(initial?.description));
  const [noteOpened, setNoteOpened] = useState(false);

  useEffect(() => {
    (async () => {
      const [cats, pays, lastCategory, lastMethod, points] = await Promise.all([listCategories(), listPaymentMethods(), getSetting(SETTINGS.lastCategoryId, ""), getSetting(SETTINGS.lastPaymentMethodId, ""), getPointBreakdown()]);
      setCategories(cats);
      setMethods(pays);
      setAvailable(points.availableMinor);
      setDraft((current) => ({
        ...current,
        categoryId: current.categoryId ?? (cats.some((c) => c.id === lastCategory) ? lastCategory : null),
        paymentMethodId: current.paymentMethodId ?? (pays.some((p) => p.id === lastMethod) ? lastMethod : pays[0]?.id ?? null),
      }));
    })().catch((e) => feedback.show({ title: "Couldn't load categories", message: errorMessage(e), tone: "warning" }));
  }, []);

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => { setDraft((current) => ({ ...current, [key]: value })); setDirty(true); setErrors((current) => ({ ...current, [key]: undefined })); };

  const category = categories.find((item) => item.id === draft.categoryId);
  const deduct = draft.deductPoints ?? (category ? category.deduct_points_enabled === 1 : true);
  const amount = parseAmountText(draft.amount);
  const amountMinor = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : 0;
  const after = available + previousDeductionMinor - (deduct ? amountMinor : 0);

  const preview = useMemo(() => {
    if (!deduct) return "Budget only. Your points stay the same.";
    if (!amountMinor) return "The same amount will come off your points.";
    return `Takes ${formatPts(amountMinor)} from your points: ${formatPts(available + previousDeductionMinor)} → ${formatPts(after)}.`;
  }, [deduct, amountMinor, available, previousDeductionMinor, after]);

  async function submit() {
    const parsed = expenseFormSchema.safeParse({ amount: Number.isFinite(amount) ? amount : undefined, categoryId: draft.categoryId ?? "", paymentMethodId: draft.paymentMethodId ?? "", purchaseDate: draft.purchaseDate, purchaseTime: draft.purchaseTime || null, description: draft.description, deductPoints: deduct });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as keyof Draft] ??= issue.message;
      setErrors(next);
      // The first fields sit at the top, often scrolled away: bring them back into view and say what's missing.
      scroll.current?.scrollTo({ y: 0, animated: true });
      haptic.warning();
      feedback.show({ title: "Not saved yet", message: Object.values(next).filter(Boolean).join(" "), tone: "warning" });
      return;
    }
    setSaving(true);
    guard.allowLeave();
    try { await onSubmit({ ...parsed.data, description: parsed.data.description ?? "" }); }
    // createExpense / updateExpense run in one database transaction, so a failure here means nothing was written.
    catch (e) { feedback.show({ title: "Your purchase wasn't saved", message: `Your records haven't changed, and what you typed is still here. ${errorMessage(e)}`, tone: "warning" }); setSaving(false); }
  }

  return (
    <FormScreen scrollRef={scroll} footer={<><Button title={submitLabel} onPress={submit} loading={saving} />{extraActions}</>}>
      <FormGroup>
      <AmountField label="How much?" value={draft.amount} onChangeText={(text) => update("amount", text)} autoFocus={!initial?.amount} error={errors.amount} />
      <ChoiceGroup label="Category" value={draft.categoryId} onChange={(value) => { update("categoryId", value); update("deductPoints", null); }} options={categories.map((item) => ({ value: item.id, label: item.name }))} error={errors.categoryId} />
      <ChoiceGroup label="Paid with" value={draft.paymentMethodId} onChange={(value) => update("paymentMethodId", value)} options={methods.map((item) => ({ value: item.id, label: item.name }))} error={errors.paymentMethodId} />
      </FormGroup>
      {/* Order follows how people record a purchase: what and how much → when → optional note → what it does to points, right above Save. */}
      <FormGroup title="When">
      <DateField label="Date" value={draft.purchaseDate} onChange={(value) => update("purchaseDate", value)} allowFuture={false} error={errors.purchaseDate} />
      <TimeField label="Time" optional value={draft.purchaseTime} onChange={(value) => update("purchaseTime", value)} error={errors.purchaseTime} />
      {showNote || errors.description ? (
        <TextField label="Note" optional value={draft.description} onChangeText={(text) => update("description", text)} placeholder="e.g. Lunch with Mia" maxLength={200} returnKeyType="done" error={errors.description} autoFocus={!draft.description && noteOpened} />
      ) : (
        <Button title="Add a note" icon="plus" variant="quiet" compact style={{ alignSelf: "flex-start", marginLeft: -spacing.sm }} onPress={() => { setNoteOpened(true); setShowNote(true); }} accessibilityHint="Optional. Adds a short description such as where you bought it" />
      )}
      </FormGroup>
      <FormGroup title="Points">
      <View style={styles.pointsBox}>
        <ToggleRow title="Also take it from my points" value={deduct} onValueChange={(value) => update("deductPoints", value)} description={category ? `Default for ${category.name}: ${category.deduct_points_enabled ? "on" : "off"}. Change defaults in Budget & point rules.` : undefined} />
        <Text style={[t.caption, after < 0 && deduct ? { color: colors.wine } : null]} accessibilityLiveRegion="polite">{preview}{after < 0 && deduct ? " Your balance can go below zero." : ""}</Text>
      </View>
      </FormGroup>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  pointsBox: { backgroundColor: colors.blushSoft, borderRadius: radii.md, paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.xs },
});
