import { useState } from "react";
import { Text } from "react-native";
import { FormGroup, FormScreen } from "../../components/layout";
import { Button } from "../../components/Button";
import { AmountField, DateField, TextField, ToggleRow } from "../../components/fields";
import { parseAmountText } from "../money/validation";
import type { GoalInput } from "../../database/repositories/goal-repository";
import { localDateKey, shiftDateKey } from "../../lib/dates";
import { useDiscardGuard } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";
import { type as t } from "../../theme";

export function GoalForm({ initial, submitLabel, onSubmit, extraActions }: { initial?: Partial<GoalInput>; submitLabel: string; onSubmit: (input: GoalInput) => Promise<void>; extraActions?: React.ReactNode }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [target, setTarget] = useState(initial?.targetMinor ? String(initial.targetMinor / 100) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [hasDate, setHasDate] = useState(Boolean(initial?.targetDate));
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? shiftDateKey(localDateKey(), 30));
  const [errors, setErrors] = useState<{ title?: string; target?: string }>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const guard = useDiscardGuard(dirty && !saving);
  const touch = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setDirty(true); };

  async function submit() {
    const amount = parseAmountText(target);
    const next: typeof errors = {};
    if (!title.trim()) next.title = "Give your goal a name.";
    if (!Number.isFinite(amount) || amount <= 0) next.target = "How many points will it take?";
    else if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-7) next.target = "Use no more than two decimal places.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    guard.allowLeave();
    try { await onSubmit({ title: title.trim(), description: description.trim(), targetMinor: Math.round(amount * 100), targetDate: hasDate ? targetDate : null }); }
    catch (e) { feedback.show({ title: "Couldn't save the goal", message: errorMessage(e), tone: "warning" }); setSaving(false); }
  }

  return (
    <FormScreen footer={<><Button title={submitLabel} onPress={submit} loading={saving} />{extraActions}</>}>
      <FormGroup>
      <TextField label="What are you saving for?" large value={title} onChangeText={touch(setTitle)} placeholder="e.g. New running shoes" autoFocus={!initial?.title} maxLength={80} error={errors.title} />
      <AmountField label="Points needed" unit="pts" value={target} onChangeText={touch(setTarget)} error={errors.target} hint="1 point = ₱1 in START's planning. Use the price as a guide." />
      <TextField label="Why it matters" optional multiline value={description} onChangeText={touch(setDescription)} placeholder="A note to your future self." maxLength={300} />
      </FormGroup>
      <FormGroup title="Timing">
      <ToggleRow title="Aim for a date" description="Optional. Just a gentle marker — nothing happens if you miss it." value={hasDate} onValueChange={touch(setHasDate)} />
      {hasDate ? <DateField label="Target date" value={targetDate} onChange={touch(setTargetDate)} /> : null}
      </FormGroup>
      <Text style={t.caption}>Setting points aside doesn't spend them. They stay in your balance, earmarked for this goal, until you say you got it.</Text>
    </FormScreen>
  );
}
