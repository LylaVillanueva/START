import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import { FormScreen } from "../../components/layout";
import { Button } from "../../components/Button";
import { AmountField, ChoiceGroup, DateField, TextField, TimeField, ToggleRow } from "../../components/fields";
import { taskFormSchema, type TaskFormValues } from "./validation";
import { localDateKey } from "../../lib/dates";
import { useDiscardGuard } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";
import { spacing } from "../../theme";

const REWARD_PRESETS = ["5", "10", "20", "50"];

type FormInput = { title: string; description: string; scheduledDate: string; scheduledTime: string; priority: boolean; reward: string };

/** Task create/edit form. Title first; everything else has a sensible default. */
export function TaskForm({ initial, submitLabel, onSubmit, extraActions }: { initial?: Partial<TaskFormValues>; submitLabel: string; onSubmit: (values: TaskFormValues) => Promise<void>; extraActions?: React.ReactNode }) {
  const [saving, setSaving] = useState(false);
  const { control, handleSubmit, formState: { errors, isDirty }, setError } = useForm<FormInput>({
    mode: "onSubmit",
    defaultValues: {
      title: initial?.title ?? "", description: initial?.description ?? "", scheduledDate: initial?.scheduledDate ?? localDateKey(),
      scheduledTime: initial?.scheduledTime ?? "", priority: initial?.priority ?? false, reward: String(initial?.reward ?? 10),
    },
  });
  const guard = useDiscardGuard(isDirty && !saving);

  const submit = handleSubmit(async (raw) => {
    const parsed = taskFormSchema.safeParse({ ...raw, reward: Number(raw.reward.replace(/,/g, "")), scheduledTime: raw.scheduledTime || null });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) setError(issue.path[0] as keyof FormInput, { message: issue.message });
      return;
    }
    setSaving(true);
    try {
      guard.allowLeave();
      await onSubmit({ ...parsed.data, description: parsed.data.description ?? "", priority: parsed.data.priority ?? false });
    } catch (e) {
      feedback.show({ title: "Couldn't save the task", message: errorMessage(e), tone: "warning" });
      setSaving(false);
    }
  });

  return (
    <FormScreen footer={<><Button title={saving ? "Saving…" : submitLabel} onPress={submit} loading={saving} />{extraActions}</>}>
      <Controller control={control} name="title" render={({ field }) => <TextField label="What do you want to do?" large value={field.value} onChangeText={field.onChange} placeholder="e.g. Review chapter 3" autoFocus={!initial?.title} returnKeyType="next" maxLength={120} error={errors.title?.message} />} />
      <Controller control={control} name="priority" render={({ field }) => <ToggleRow title="Priority" description="Priority tasks come first in your plan and in what START suggests next." value={field.value} onValueChange={field.onChange} />} />
      <Controller control={control} name="scheduledDate" render={({ field }) => <DateField label="Day" value={field.value} onChange={field.onChange} error={errors.scheduledDate?.message} />} />
      <Controller control={control} name="scheduledTime" render={({ field }) => <TimeField label="Time" optional value={field.value} onChange={field.onChange} error={errors.scheduledTime?.message} nowLabel="Now" />} />
      <View style={{ gap: spacing.sm }}>
        <Controller control={control} name="reward" render={({ field }) => (
          <>
            <ChoiceGroup label="Points for finishing" options={REWARD_PRESETS.map((value) => ({ value, label: `${value} pts` }))} value={REWARD_PRESETS.includes(field.value) ? field.value : null} onChange={field.onChange} />
            <AmountField label="Or type an amount" unit="pts" value={field.value} onChangeText={field.onChange} error={errors.reward?.message} hint="Points are planning values in START, not real money." />
          </>
        )} />
      </View>
      <Controller control={control} name="description" render={({ field }) => <TextField label="Details" optional multiline value={field.value} onChangeText={field.onChange} placeholder="A first step, a link, anything that makes it easier to start." maxLength={1000} error={errors.description?.message} />} />
    </FormScreen>
  );
}
