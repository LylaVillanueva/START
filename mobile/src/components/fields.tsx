import { forwardRef, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, CloseButton } from "./Button";
import { MonthCalendar } from "./MonthCalendar";
import { colors, radii, spacing, touch, type as t, inputReset } from "../theme";
import { formatDay, localDateKey, monthOf, relativeDayLabel, shiftDateKey } from "../lib/dates";

export function FieldLabel({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label} maxFontSizeMultiplier={1.8}>{label}</Text>
      {optional ? <Text style={styles.optional}>Optional</Text> : null}
    </View>
  );
}

export function FieldMessage({ error, hint }: { error?: string; hint?: string }) {
  if (error) return <View style={styles.errorRow} accessibilityLiveRegion="polite"><Text style={styles.errorMark}>!</Text><Text style={styles.error}>{error}</Text></View>;
  if (hint) return <Text style={styles.hint}>{hint}</Text>;
  return null;
}

type TextFieldProps = TextInputProps & { label: string; optional?: boolean; error?: string; hint?: string; large?: boolean };

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField({ label, optional, error, hint, large, multiline, style, ...props }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <FieldLabel label={label} optional={optional} />
      <TextInput
        ref={ref}
        {...props}
        multiline={multiline}
        accessibilityLabel={props.accessibilityLabel ?? label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.muted}
        onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
        style={[styles.input, large && styles.inputLarge, multiline && styles.multiline, focused && styles.inputFocused, error ? styles.inputError : null, style]}
      />
      <FieldMessage error={error} hint={hint} />
    </View>
  );
});

/** Large amount entry, the first thing on money forms. */
export const AmountField = forwardRef<TextInputInstance, { label: string; value: string; onChangeText: (text: string) => void; error?: string; hint?: string; unit?: "₱" | "pts"; autoFocus?: boolean; onSubmitEditing?: () => void }>(function AmountField({ label, value, onChangeText, error, hint, unit = "₱", autoFocus, onSubmitEditing }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <FieldLabel label={label} />
      <View style={[styles.amountBox, focused && styles.inputFocused, error ? styles.inputError : null]}>
        {unit === "₱" ? <Text style={styles.amountUnit}>₱</Text> : null}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={(text) => onChangeText(text.replace(/[^0-9.,]/g, ""))}
          keyboardType="decimal-pad"
          inputMode="decimal"
          placeholder="0"
          placeholderTextColor={colors.lineStrong}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          maxFontSizeMultiplier={1.4}
          style={styles.amountInput}
        />
        {unit === "pts" ? <Text style={styles.amountUnitAfter}>pts</Text> : null}
      </View>
      <FieldMessage error={error} hint={hint} />
    </View>
  );
});

/** Single-choice options as a wrapping set of rounded chips. */
export function ChoiceGroup<T extends string>({ label, options, value, onChange, error, optional }: { label: string; options: { value: T; label: string; detail?: string }[]; value: T | null; onChange: (value: T) => void; error?: string; optional?: boolean }) {
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <FieldLabel label={label} optional={optional} />
      <View style={styles.choices}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={option.detail ? `${option.label}, ${option.detail}` : option.label}
              style={({ pressed }) => [styles.choice, { flexBasis: options.length <= 4 ? `${100 / options.length - 4}%` : "30%" }, selected && styles.choiceSelected, pressed && styles.choicePressed]}>
              <Text style={[styles.choiceText, selected && styles.choiceTextSelected]} maxFontSizeMultiplier={1.6}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldMessage error={error} />
    </View>
  );
}

/** Equal-width segmented control for 2–4 mutually exclusive options. */
export function Segmented<T extends string>({ options, value, onChange, accessibilityLabel }: { options: { value: T; label: string }[]; value: T | null; onChange: (value: T) => void; accessibilityLabel: string }) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="radio" accessibilityState={{ selected }} style={[styles.segment, selected && styles.segmentOn]}>
            <Text style={[styles.segmentText, selected && styles.segmentTextOn]} numberOfLines={2} maxFontSizeMultiplier={1.5}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ToggleRow({ title, description, value, onValueChange, disabled }: { title: string; description?: ReactNode; value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <Pressable onPress={() => !disabled && onValueChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value, disabled }} accessibilityLabel={title} style={styles.toggleRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={t.label}>{title}</Text>
        {typeof description === "string" ? <Text style={t.caption}>{description}</Text> : description}
      </View>
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} thumbColor={colors.white} trackColor={{ false: colors.lineStrong, true: colors.roseStrong }} ios_backgroundColor={colors.lineStrong} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
    </Pressable>
  );
}

/**
 * Day picker: a segmented control for the two most likely days, plus
 * "Pick a date", which opens a calendar sheet. The chosen date is always spelled out below.
 */
export function DateField({ label, value, onChange, allowFuture = true, error }: { label: string; value: string; onChange: (key: string) => void; allowFuture?: boolean; error?: string }) {
  const [open, setOpen] = useState(false);
  const today = localDateKey();
  const other = allowFuture ? shiftDateKey(today, 1) : shiftDateKey(today, -1);
  const mode = value === today ? "today" : value === other ? "other" : "pick";
  return (
    <View style={styles.field}>
      <FieldLabel label={label} />
      <Segmented
        accessibilityLabel={label}
        value={mode}
        onChange={(next) => { if (next === "today") onChange(today); else if (next === "other") onChange(other); else setOpen(true); }}
        options={[{ value: "today", label: "Today" }, { value: "other", label: allowFuture ? "Tomorrow" : "Yesterday" }, { value: "pick", label: mode === "pick" ? relativeDayLabel(value, today) : "Pick a date" }]}
      />
      <Text style={styles.dateSummaryText}>{formatDay(value, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</Text>
      <FieldMessage error={error} />
      <DatePickerSheet visible={open} title={label} value={value} maxDate={allowFuture ? undefined : today} onClose={() => setOpen(false)} onChoose={(key) => { onChange(key); setOpen(false); }} />
    </View>
  );
}

/** Bottom sheet with a month calendar. Tap a day, then confirm. */
export function DatePickerSheet({ visible, title, value, maxDate, onClose, onChoose }: { visible: boolean; title: string; value: string; maxDate?: string; onClose: () => void; onChoose: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(value);
  const [month, setMonth] = useState(monthOf(value));
  const today = localDateKey();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onShow={() => { setDraft(value); setMonth(monthOf(value)); }} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close date picker" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]} accessibilityViewIsModal>
        <View style={styles.grabber} />
        <View style={styles.sheetHead}>
          <Text style={[t.heading, { flex: 1 }]} accessibilityRole="header">{title}</Text>
          <Button title="Today" variant="quiet" compact onPress={() => { setDraft(today); setMonth(monthOf(today)); }} accessibilityHint="Jumps to today" />
          <CloseButton onPress={onClose} />
        </View>
        <MonthCalendar month={month} onMonthChange={setMonth} selected={draft} onSelect={setDraft} maxDate={maxDate} />
        <View style={styles.sheetActions}>
          <Button title="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
          <Button title={`Choose ${relativeDayLabel(draft, today)}`} onPress={() => onChoose(draft)} style={{ flex: 2 }} />
        </View>
      </View>
    </Modal>
  );
}

/** HH:MM time entry with a numeric keypad. Typing "930" becomes "09:30". */
export function TimeField({ label, value, onChange, optional, error, nowLabel = "Now" }: { label: string; value: string; onChange: (value: string) => void; optional?: boolean; error?: string; nowLabel?: string }) {
  const normalise = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, digits.length - 2).padStart(2, "0")}:${digits.slice(-2)}`;
  };
  return (
    <View style={styles.field}>
      <FieldLabel label={label} optional={optional} />
      <View style={styles.timeRow}>
        <TextInput value={value} onChangeText={(text) => onChange(normalise(text))} placeholder="HH:MM" placeholderTextColor={colors.muted} keyboardType="number-pad" inputMode="numeric" maxLength={5} accessibilityLabel={label} accessibilityHint="24-hour time, for example 14:30"
          style={[styles.input, styles.timeInput, error ? styles.inputError : null]} />
        <Button title={nowLabel} icon="clock" variant="secondary" compact onPress={() => { const d = new Date(); onChange(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`); }} />
        {optional && value ? <Button title="Clear" variant="danger" compact onPress={() => onChange("")} accessibilityHint="Removes the time" /> : null}
      </View>
      <FieldMessage error={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  labelRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  label: { fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.ink },
  optional: { fontSize: 13, color: colors.muted },
  hint: { ...t.caption },
  errorRow: { flexDirection: "row", gap: spacing.xs, alignItems: "flex-start" },
  errorMark: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.amberSoft, borderWidth: 1.5, borderColor: colors.wine, color: colors.wine, textAlign: "center", fontSize: 11, lineHeight: 16, fontWeight: "800", overflow: "hidden", marginTop: 1 },
  error: { flex: 1, color: colors.wine, fontSize: 14, lineHeight: 19 },
  input: { ...inputReset, minHeight: 50, borderWidth: 1, borderColor: colors.outline, borderRadius: radii.md, backgroundColor: colors.field, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 17, color: colors.ink },
  inputLarge: { fontSize: 20, fontWeight: "600" },
  multiline: { minHeight: 110, textAlignVertical: "top" },
  inputFocused: { borderColor: colors.roseStrong, borderWidth: 2 },
  inputError: { borderColor: colors.wine, borderWidth: 1.5 },
  amountBox: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.outline, borderRadius: radii.md, backgroundColor: colors.field, paddingHorizontal: spacing.md, minHeight: 64 },
  amountUnit: { fontSize: 28, fontWeight: "700", color: colors.roseText, marginRight: spacing.xs },
  amountUnitAfter: { fontSize: 18, fontWeight: "600", color: colors.roseText, marginLeft: spacing.sm },
  amountInput: { ...inputReset, flex: 1, minWidth: 0, fontSize: 34, fontWeight: "700", color: colors.wine, paddingVertical: spacing.sm, fontVariant: ["tabular-nums"] },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  // Choices are key-shaped buttons of equal width in one row (up to four). No check marks:
  // the chosen one looks like a button held down (rose fill, wine edge, sunk by its pressed edge).
  choice: { flexGrow: 1, minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: spacing.sm, borderRadius: radii.md, borderWidth: 1.5, borderBottomWidth: 4, borderColor: colors.outline, backgroundColor: colors.paper },
  choiceSelected: { backgroundColor: colors.rose, borderColor: colors.wine, borderWidth: 2, borderBottomWidth: 2, transform: [{ translateY: 2 }] },
  choicePressed: { borderBottomWidth: 1.5, transform: [{ translateY: 2 }] },
  choiceText: { fontSize: 15, fontWeight: "600", color: colors.ink, textAlign: "center" },
  choiceTextSelected: { color: colors.ink, fontWeight: "800" },
  segmented: { flexDirection: "row", backgroundColor: colors.field, borderRadius: radii.md, borderWidth: 1.5, borderColor: colors.outline, padding: 3, gap: 3 },
  segment: { flex: 1, minHeight: 44, borderRadius: radii.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xs, paddingVertical: 4 },
  segmentOn: { backgroundColor: colors.rose, borderWidth: 2, borderColor: colors.wine },
  segmentText: { fontSize: 15, lineHeight: 19, fontWeight: "500", color: colors.ink, textAlign: "center" },
  segmentTextOn: { color: colors.ink, fontWeight: "800" },
  dateSummaryText: { fontSize: 14, color: colors.muted, fontWeight: "500" },
  toggleRow: { minHeight: touch.min, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.xs },
  timeRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  timeInput: { width: 104, fontSize: 19, fontWeight: "600", textAlign: "center", fontVariant: ["tabular-nums"] },
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: { backgroundColor: colors.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: colors.lineStrong, marginBottom: spacing.xs },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  sheetActions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
});
