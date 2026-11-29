import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View, type ScrollViewInstance } from "react-native";
import { FormGroup, FormScreen } from "../../components/layout";
import { Button } from "../../components/Button";
import { AmountField, ChoiceGroup, DateField, TextField, TimeField, ToggleRow } from "../../components/fields";
import { taskFormSchema, type TaskFormValues } from "./validation";
import { localDateKey } from "../../lib/dates";
import { useDiscardGuard } from "../../lib/hooks";
import { MoreInfo } from "../../components/MoreInfo";
import { errorMessage, feedback } from "../../lib/feedback";
import { haptic } from "../../lib/haptics";
import { spacing, type as t } from "../../theme";

const REWARD_PRESETS = ["5", "10", "20", "50"];

type FormInput = { title: string; description: string; scheduledDate: string; scheduledTime: string; priority: boolean; reward: string };

export type Repeat = "once" | "daily";

/** Task create/edit form. Title first; everything else has a sensible default. */
export function TaskForm({ initial, initialRepeat = "once", submitLabel, onSubmit, extraActions, onDirtyChange, background }: {
  initial?: Partial<TaskFormValues>; initialRepeat?: Repeat; submitLabel: string;
  onSubmit: (values: TaskFormValues, repeat: Repeat) => Promise<void>; extraActions?: React.ReactNode;
  /** Set when the form sits in a pop-up: the pop-up asks before discarding, instead of the screen. */
  onDirtyChange?: (dirty: boolean) => void; background?: string;
}) {
  const [saving, setSaving] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>(initialRepeat);
  const { control, handleSubmit, formState: { errors, isDirty }, setError } = useForm<FormInput>({
    mode: "onSubmit",
    defaultValues: {
      title: initial?.title ?? "", description: initial?.description ?? "", scheduledDate: initial?.scheduledDate ?? localDateKey(),
      scheduledTime: initial?.scheduledTime ?? "", priority: initial?.priority ?? false, reward: String(initial?.reward ?? 10),
    },
  });
  const dirty = (isDirty || repeat !== initialRepeat) && !saving;
  const guard = useDiscardGuard(dirty && !onDirtyChange);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  const scroll = useRef<ScrollViewInstance>(null);
  const showInvalid = (messages: string[]) => {
    scroll.current?.scrollTo({ y: 0, animated: true });
    haptic.warning();
    feedback.show({ title: "Not saved yet", message: messages.join(" "), tone: "warning" });
  };

  const submit = handleSubmit(async (raw) => {
    const parsed = taskFormSchema.safeParse({ ...raw, reward: Number(raw.reward.replace(/,/g, "")), scheduledTime: raw.scheduledTime || null });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) setError(issue.path[0] as keyof FormInput, { message: issue.message });
      showInvalid([...new Set(parsed.error.issues.map((issue) => issue.message))]);
      return;
    }
    setSaving(true);
    try {
      guard.allowLeave();
      await onSubmit({ ...parsed.data, description: parsed.data.description ?? "", priority: parsed.data.priority ?? false }, repeat);
    } catch (e) {
      feedback.show({ title: "Couldn't save the task", message: errorMessage(e), tone: "warning" });
      setSaving(false);
    }
  });

  return (
    <FormScreen scrollRef={scroll} background={background} footer={<><Button title={saving ? "Saving…" : submitLabel} onPress={submit} loading={saving} />{extraActions}</>}>
      {/* Four short groups, top to bottom in the order people decide: what, when, how many points, extra notes. */}
      <FormGroup title="Task">
        <Controller control={control} name="title" render={({ field }) => <TextField label="What do you want to do?" large value={field.value} onChangeText={field.onChange} placeholder="e.g. Review chapter 3" autoFocus={!initial?.title} returnKeyType="next" maxLength={120} error={errors.title?.message} />} />
        <Controller control={control} name="priority" render={({ field }) => <ToggleRow title="Priority" description="Shows first in your plan." value={field.value} onValueChange={field.onChange} />} />
      </FormGroup>
      <FormGroup title="When">
        <Controller control={control} name="scheduledDate" render={({ field }) => <DateField label={repeat === "daily" ? "Starting" : "Day"} value={field.value} onChange={field.onChange} error={errors.scheduledDate?.message} />} />
        <Controller control={control} name="scheduledTime" render={({ field }) => <TimeField label="Time" optional value={field.value} onChange={field.onChange} error={errors.scheduledTime?.message} nowLabel="Now" />} />
        <ChoiceGroup label="Repeat" value={repeat} onChange={(value) => setRepeat(value as Repeat)} options={[{ value: "once", label: "Just once" }, { value: "daily", label: "Every day" }]} />
        <MoreInfo label="About repeating">
          <Text style={t.caption}>Every day: a copy is added to your plan each day from the starting day. Each copy earns its own points. Delete one day's copy and it won't come back that day; switch back to "Just once" to stop.</Text>
        </MoreInfo>
      </FormGroup>
      <FormGroup title="Points">
        <Controller control={control} name="reward" render={({ field }) => (
          <View style={{ gap: spacing.md }}>
            <ChoiceGroup label="Points for finishing" options={REWARD_PRESETS.map((value) => ({ value, label: `${value} pts` }))} value={REWARD_PRESETS.includes(field.value) ? field.value : null} onChange={field.onChange} />
            <AmountField label="Or type an amount" unit="pts" value={field.value} onChangeText={field.onChange} error={errors.reward?.message} />
            <MoreInfo label="About points">
              <Text style={t.caption}>You get these points when you check the task off. Points are rewards in START, not real money.</Text>
            </MoreInfo>
          </View>
        )} />
      </FormGroup>
      <FormGroup title="Details">
        <Controller control={control} name="description" render={({ field }) => <TextField label="Notes" optional multiline value={field.value} onChangeText={field.onChange} placeholder="A first step, a link, anything that helps you start." maxLength={1000} error={errors.description?.message} />} />
      </FormGroup>
    </FormScreen>
  );
}
