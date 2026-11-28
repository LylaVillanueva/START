import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { IconButton, Button } from "../src/components/Button";
import { AmountField, ToggleRow } from "../src/components/fields";
import { Divider } from "../src/components/layout";
import { Icon } from "../src/components/pixel";
import { BudgetMeter } from "../src/features/money/components";
import { copyPreviousMonthBudget, getBudgetOverview, hasPreviousMonthBudget, setCategoryLimit, setMonthlyBudget, type CategoryBudget } from "../src/database/repositories/budget-repository";
import { setCategoryDeduction } from "../src/database/repositories/expense-repository";
import { parseAmountText } from "../src/features/money/validation";
import { formatPeso } from "../src/features/points/points-engine";
import { formatMonth, localDateKey, monthOf, shiftMonth } from "../src/lib/dates";
import { useFocusData } from "../src/lib/hooks";
import { errorMessage, feedback } from "../src/lib/feedback";
import { haptic } from "../src/lib/haptics";
import { colors, fonts, radii, spacing, type as t } from "../src/theme";

/** Converts typed text to minor units; empty text means "no limit". Returns undefined when invalid. */
function toMinorOrNull(text: string): number | null | undefined {
  if (!text.trim()) return null;
  const value = parseAmountText(text);
  if (!Number.isFinite(value) || value < 0 || value > 10_000_000) return undefined;
  return Math.round(value * 100);
}

function CategoryEditor({ month, category, onSaved }: { month: string; category: CategoryBudget; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(category.status.limitMinor ? String(category.status.limitMinor / 100) : "");
  const [error, setError] = useState<string>();
  useEffect(() => { setLimit(category.status.limitMinor ? String(category.status.limitMinor / 100) : ""); }, [category.status.limitMinor, month]);

  async function saveLimit() {
    const minor = toMinorOrNull(limit);
    if (minor === undefined) { setError("Enter an amount, or leave it empty for no limit."); return; }
    try { await setCategoryLimit(month, category.id, minor); setError(undefined); haptic.tap(); feedback.show({ title: minor ? `${category.name} limit saved` : `${category.name} has no limit now` }); onSaved(); }
    catch (e) { setError(errorMessage(e)); }
  }

  return (
    <View>
      <Pressable onPress={() => setOpen((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityHint="Shows the limit and point settings for this category" style={styles.catHead}>
        <View style={{ flex: 1 }}><BudgetMeter name={category.name} status={category.status} /></View>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={12} color={colors.muted} />
      </Pressable>
      {open ? (
        <View style={styles.catBody}>
          <AmountField label={`Monthly limit for ${category.name}`} value={limit} onChangeText={setLimit} error={error} hint="Leave empty for no limit." onSubmitEditing={saveLimit} />
          <Button title="Save limit" compact variant="secondary" onPress={saveLimit} />
          <ToggleRow title="Purchases here also reduce points" description="Applies to new purchases. You can still change it on each purchase." value={category.deductPoints} onValueChange={async (value) => { try { await setCategoryDeduction(category.id, value); onSaved(); } catch (e) { feedback.show({ title: "Couldn't change that", message: errorMessage(e), tone: "warning" }); } }} />
        </View>
      ) : null}
    </View>
  );
}

export default function BudgetScreen() {
  const [month, setMonth] = useState(monthOf(localDateKey()));
  const { data, reload } = useFocusData(async () => ({ overview: await getBudgetOverview(month), canCopy: await hasPreviousMonthBudget(month) }), [month]);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string>();
  const limit = data?.overview.total.limitMinor ?? null;
  useEffect(() => { setAmount(limit ? String(limit / 100) : ""); setError(undefined); }, [limit, month]);

  async function saveBudget() {
    const minor = toMinorOrNull(amount);
    if (minor === undefined) { setError("Enter an amount, or leave it empty to remove this month's budget."); return; }
    try { await setMonthlyBudget(month, minor); haptic.success(); feedback.show({ title: minor ? `${formatMonth(month)} budget saved` : "Monthly budget removed", message: minor ? formatPeso(minor) : undefined }); await reload(); }
    catch (e) { setError(errorMessage(e)); }
  }

  async function copyPrevious() {
    try { if (await copyPreviousMonthBudget(month)) { feedback.show({ title: `Copied ${formatMonth(shiftMonth(month, -1))}'s plan` }); await reload(); } }
    catch (e) { feedback.show({ title: "Couldn't copy last month", message: errorMessage(e), tone: "warning" }); }
  }

  const isEmpty = data && data.overview.total.state === "unset" && !data.overview.categories.some((c) => c.status.limitMinor);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.monthNav}>
          <IconButton icon="chevronLeft" label="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} />
          <Text style={styles.month} accessibilityRole="header" accessibilityLiveRegion="polite">{formatMonth(month)}</Text>
          <IconButton icon="chevronRight" label="Next month" onPress={() => setMonth(shiftMonth(month, 1))} />
        </View>

        {isEmpty && data?.canCopy ? (
          <View style={styles.copy}>
            <Text style={t.body}>Start from {formatMonth(shiftMonth(month, -1))}'s plan? You can adjust anything after.</Text>
            <Button title="Copy last month's plan" compact onPress={copyPrevious} />
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <AmountField label="Total you plan to spend this month" value={amount} onChangeText={(text) => { setAmount(text); setError(undefined); }} error={error} hint="This is real money you expect to spend. Leave empty for no monthly budget." onSubmitEditing={saveBudget} />
          <Button title="Save monthly budget" onPress={saveBudget} />
          {data && data.overview.total.state !== "unset" ? <BudgetMeter name="This month so far" status={data.overview.total} /> : null}
        </View>

        <Divider />

        <View style={{ gap: spacing.xs }}>
          <Text style={t.heading} accessibilityRole="header">Categories</Text>
          <Text style={t.caption}>Set optional limits and choose which purchases also come off your points. Tap a category to change it.</Text>
        </View>
        <View>
          {data?.overview.categories.map((category, index) => (
            <View key={category.id}>
              {index ? <Divider /> : null}
              <CategoryEditor month={month} category={category} onSaved={reload} />
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
  monthNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  month: { fontFamily: fonts.pixelBold, fontSize: 18, color: colors.ink },
  copy: { gap: spacing.sm, backgroundColor: colors.blushSoft, padding: spacing.lg, borderRadius: radii.md },
  catHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  catBody: { gap: spacing.md, paddingBottom: spacing.lg, paddingLeft: spacing.sm, borderLeftWidth: 3, borderLeftColor: colors.blush, marginBottom: spacing.sm },
});
