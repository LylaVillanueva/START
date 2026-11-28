import { forwardRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View, type TextInputProps } from "react-native";
import { Icon } from "./pixel";
import { MonthCalendar } from "./MonthCalendar";
import { colors, fonts, radii, spacing, touch, type as t } from "../theme";
import { formatDay, localDateKey, monthOf, relativeDayLabel, shiftDateKey } from "../lib/dates";

export function FieldLabel({ label, optional, htmlFor }: { label: string; optional?: boolean; htmlFor?: string }) {
  return (
    <View style={styles.labelRow} nativeID={htmlFor}>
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

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField({ label, optional, error, hint, large, multiline, style, ...props }, ref) {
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

/** Big pixel amount entry, the first thing on money forms. */
export const AmountField = forwardRef<TextInput, { label: string; value: string; onChangeText: (text: string) => void; error?: string; hint?: string; unit?: "₱" | "pts"; autoFocus?: boolean; onSubmitEditing?: () => void }>(function AmountField({ label, value, onChangeText, error, hint, unit = "₱", autoFocus, onSubmitEditing }, ref) {
  return (
    <View style={styles.field}>
      <FieldLabel label={label} />
      <View style={[styles.amountBox, error ? styles.inputError : null]}>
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
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          maxFontSizeMultiplier={1.3}
          style={styles.amountInput}
        />
        {unit === "pts" ? <Text style={styles.amountUnitAfter}>pts</Text> : null}
      </View>
      <FieldMessage error={error} hint={hint} />
    </View>
  );
});

/** Single-choice options laid out as a wrapping grid of squared chips. */
export function ChoiceGroup<T extends string>({ label, options, value, onChange, error, optional }: { label: string; options: { value: T; label: string; detail?: string }[]; value: T | null; onChange: (value: T) => void; error?: string; optional?: boolean }) {
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <FieldLabel label={label} optional={optional} />
      <View style={styles.choices}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={option.detail ? `${option.label}, ${option.detail}` : option.label}
              style={({ pressed }) => [styles.choice, selected && styles.choiceSelected, pressed && { opacity: 0.7 }]}>
              {selected ? <Icon name="check" size={12} color={colors.white} /> : null}
              <Text style={[styles.choiceText, selected && styles.choiceTextSelected]} maxFontSizeMultiplier={1.6}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldMessage error={error} />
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
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} trackColor={{ false: colors.line, true: colors.roseStrong }} thumbColor={colors.white} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
    </Pressable>
  );
}

/** Date picker without typing: quick choices plus an inline calendar on demand. */
export function DateField({ label, value, onChange, allowFuture = true, error }: { label: string; value: string; onChange: (key: string) => void; allowFuture?: boolean; error?: string }) {
  const [open, setOpen] = useState(false);
  const today = localDateKey();
  const quick = allowFuture ? [today, shiftDateKey(today, 1)] : [today, shiftDateKey(today, -1)];
  return (
    <View style={styles.field}>
      <FieldLabel label={label} />
      <View style={styles.choices}>
        {quick.map((key) => {
          const selected = key === value;
          return (
            <Pressable key={key} onPress={() => { onChange(key); setOpen(false); }} accessibilityRole="radio" accessibilityState={{ selected }} style={[styles.choice, selected && styles.choiceSelected]}>
              <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{relativeDayLabel(key, today)}</Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => setOpen((current) => !current)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Pick another date. Selected: ${formatDay(value)}`}
          style={[styles.choice, !quick.includes(value) && styles.choiceSelected]}>
          <Icon name="calendar" size={12} color={!quick.includes(value) ? colors.white : colors.wine} />
          <Text style={[styles.choiceText, !quick.includes(value) && styles.choiceTextSelected]}>{quick.includes(value) ? "Other day" : relativeDayLabel(value, today)}</Text>
        </Pressable>
      </View>
      {open ? (
        <View style={styles.calendarBox}>
          <MonthCalendar initialMonth={monthOf(value)} selected={value} maxDate={allowFuture ? undefined : today} onSelect={(key) => { onChange(key); setOpen(false); }} />
        </View>
      ) : null}
      <FieldMessage error={error} />
    </View>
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
        <Pressable onPress={() => { const d = new Date(); onChange(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`); }} style={styles.choice} accessibilityRole="button"><Text style={styles.choiceText}>{nowLabel}</Text></Pressable>
        {optional && value ? <Pressable onPress={() => onChange("")} style={styles.choice} accessibilityRole="button" accessibilityLabel="Clear time"><Text style={styles.choiceText}>Clear</Text></Pressable> : null}
      </View>
      <FieldMessage error={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  labelRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  label: { fontFamily: fonts.pixelBold, fontSize: 15, color: colors.ink },
  optional: { fontSize: 12, color: colors.muted },
  hint: { ...t.caption },
  errorRow: { flexDirection: "row", gap: spacing.xs, alignItems: "flex-start" },
  errorMark: { width: 16, height: 16, borderRadius: 3, backgroundColor: colors.wine, color: colors.white, textAlign: "center", fontSize: 11, fontWeight: "800", overflow: "hidden", marginTop: 1 },
  error: { flex: 1, color: colors.wine, fontSize: 13, lineHeight: 18 },
  input: { minHeight: 50, borderWidth: 1.5, borderColor: colors.line, borderRadius: radii.md, backgroundColor: colors.paper, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 16, color: colors.ink },
  inputLarge: { fontFamily: fonts.pixelBold, fontSize: 20 },
  multiline: { minHeight: 110, textAlignVertical: "top" },
  inputFocused: { borderColor: colors.rose },
  inputError: { borderColor: colors.wine },
  amountBox: { flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderColor: colors.line, paddingVertical: spacing.xs },
  amountUnit: { fontFamily: fonts.display, fontSize: 30, color: colors.roseText, marginRight: spacing.sm },
  amountUnitAfter: { fontFamily: fonts.pixelBold, fontSize: 22, color: colors.roseText, marginLeft: spacing.sm },
  amountInput: { flex: 1, minWidth: 0, fontFamily: fonts.display, fontSize: 38, color: colors.wine, paddingVertical: spacing.xs },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  choice: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, borderRadius: radii.sm, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper },
  choiceSelected: { backgroundColor: colors.roseStrong, borderColor: colors.roseStrong },
  choiceText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.wine },
  choiceTextSelected: { color: colors.white },
  toggleRow: { minHeight: touch.min, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  calendarBox: { borderWidth: 1.5, borderColor: colors.line, borderRadius: radii.md, padding: spacing.sm, backgroundColor: colors.paper },
  timeRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  timeInput: { width: 100, fontFamily: fonts.pixelBold, fontSize: 18, textAlign: "center" },
});
