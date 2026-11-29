import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from "react-native";
import { CalendarNav } from "../../components/CalendarNav";
import { Icon } from "../../components/pixel";
import { Button } from "../../components/Button";
import { colors, fonts, radii, spacing, touch, type as t, inputReset } from "../../theme";
import { formatDay, formatMonth, fromDateKey, localDateKey, weekOf } from "../../lib/dates";
import { formatPts } from "../points/points-engine";
import type { TaskRecord } from "../../database/repositories/task-repository";
import { useResponsiveLayout } from "../../lib/useResponsiveLayout";

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** The S M T W T F S strip from START's original design: today's letter sits higher, the selected day is filled. */
export function WeekStrip({ selected, onSelect, counts }: { selected: string; onSelect: (key: string) => void; counts: Record<string, { total: number; done: number }> }) {
  const today = localDateKey();
  const days = weekOf(selected);
  return (
    <View style={{ gap: spacing.xs }}>
      <CalendarNav title={formatMonth(selected.slice(0, 7))} unit="week" onPrevious={() => onSelect(shiftWeek(selected, -1))} onNext={() => onSelect(shiftWeek(selected, 1))} />
      <View style={styles.week}>
        {days.map((key) => {
          const isSelected = key === selected;
          const isToday = key === today;
          const count = counts[key];
          const open = count ? count.total - count.done : 0;
          const status = count ? (open ? `${open} open of ${count.total}` : `all ${count.total} done`) : "no tasks";
          return (
            <Pressable key={key} onPress={() => onSelect(key)} accessibilityRole="button" accessibilityState={{ selected: isSelected }} accessibilityLabel={`${formatDay(key)}${isToday ? ", today" : ""}, ${status}`} style={styles.day}>
              <Text style={[styles.letter, isToday && styles.letterToday]} maxFontSizeMultiplier={1.2}>{LETTERS[fromDateKey(key).getDay()]}</Text>
              <View style={[styles.num, isSelected && styles.numSelected, isToday && !isSelected && styles.numToday]}>
                <Text style={[styles.numText, isSelected && { color: colors.wine, fontWeight: "800" }]} maxFontSizeMultiplier={1.2}>{fromDateKey(key).getDate()}</Text>
              </View>
              <View style={[styles.mark, count && open > 0 && styles.markOpen, count && open === 0 && styles.markDone]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function shiftWeek(key: string, delta: number) {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + delta * 7);
  return localDateKey(date);
}

/** A task row with a large checkbox. Tapping the row opens details; the box completes. */
export function TaskRow({ task, onToggle, onOpen, showDate, repeats = false }: { task: TaskRecord; onToggle: (task: TaskRecord) => void; onOpen: (task: TaskRecord) => void; showDate?: string; repeats?: boolean }) {
  const done = Boolean(task.completed_at);
  // Compact phones / large text: the reward moves under the title so a long title or a big reward never squeezes the other.
  const { stackRowDetails } = useResponsiveLayout();
  const when = [repeats ? "Every day" : null, showDate, task.scheduled_time].filter(Boolean).join(" · ");
  const note = task.description.split("\n")[0];
  const reward = <Text style={[styles.reward, done && { color: colors.muted }]} maxFontSizeMultiplier={1.6}>{done ? "✓ " : "+"}{formatPts(task.reward_minor)}</Text>;
  return (
    <View style={styles.taskRow}>
      <Pressable onPress={() => onToggle(task)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`${task.title}${task.priority ? ", priority" : ""}`} accessibilityHint={done ? "Marks it as not done and takes back its points" : `Marks it done and earns ${formatPts(task.reward_minor)}`} style={styles.checkTarget}>
        <View style={[styles.box, done && styles.boxDone, task.priority === 1 && !done && styles.boxPriority]}>{done ? <Icon name="check" size={14} color={colors.ink} /> : null}</View>
      </Pressable>
      <Pressable onPress={() => onOpen(task)} accessibilityRole="button" accessibilityLabel={`Edit ${task.title}`} style={({ pressed }) => [styles.taskBody, pressed && { opacity: 0.6 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.taskTitle, done && styles.taskTitleDone]} numberOfLines={6}>{task.title}</Text>
          {stackRowDetails ? (
            <View style={styles.metaLine}>{reward}{when ? <Text style={t.caption}>· {when}</Text> : null}</View>
          ) : when ? <Text style={t.caption} numberOfLines={1}>{when}</Text> : null}
          {note ? <Text style={t.caption} numberOfLines={2}>{note}</Text> : null}
        </View>
        {stackRowDetails ? null : reward}
      </Pressable>
    </View>
  );
}

/** Fastest path to a task: type and press return. Defaults: 10 pts, not priority, the selected day. */
export function QuickAdd({ onAdd, dayLabel, onMore }: { onAdd: (title: string, priority: boolean) => Promise<void>; dayLabel: string; onMore: () => void }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<TextInputInstance>(null);
  const submit = async () => {
    // With nothing typed, the Add button puts the cursor in the field instead of doing nothing.
    if (!title.trim()) { input.current?.focus(); return; }
    if (busy) return;
    setBusy(true);
    try { await onAdd(title.trim(), priority); setTitle(""); setPriority(false); } finally { setBusy(false); }
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.quick}>
        <TextInput ref={input} value={title} onChangeText={setTitle} placeholder="Add a task" placeholderTextColor={colors.muted} returnKeyType="done" onSubmitEditing={submit} blurOnSubmit={false} maxLength={120} accessibilityLabel={`New task for ${dayLabel}`} accessibilityHint="Type a task and press done to add it for 10 points" style={styles.quickInput} />
      </View>
      {/* A row of real buttons: the + is a full-size labelled button, not a small icon inside the field. */}
      <View style={styles.quickActions}>
        <Pressable onPress={() => setPriority((value) => !value)} accessibilityRole="switch" accessibilityState={{ checked: priority }} accessibilityLabel="Priority" style={({ pressed }) => [styles.priorityChip, priority && styles.priorityChipOn, pressed && { opacity: 0.7 }]}>
          <Text style={[styles.priorityText, priority && styles.priorityTextOn]} maxFontSizeMultiplier={1.5}>Priority</Text>
        </Pressable>
        <Button title="Add" icon="plus" onPress={submit} loading={busy} compact accessibilityHint={`Adds the task for ${dayLabel.toLowerCase()}, worth 10 points`} style={{ flex: 1 }} />
      </View>
      <Button title="More options: time, points, repeat" variant="quiet" compact onPress={onMore} />
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: "row", justifyContent: "space-between" },
  day: { flex: 1, alignItems: "center", gap: 6, minHeight: touch.min, paddingTop: 8, paddingBottom: spacing.sm },
  letter: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  letterToday: { color: colors.roseText, transform: [{ translateY: -6 }] },
  num: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  numSelected: { backgroundColor: colors.blush, borderWidth: 2, borderColor: colors.wine },
  numToday: { borderWidth: 1.5, borderColor: colors.roseStrong },
  numText: { fontWeight: "600", fontSize: 15, color: colors.ink, fontVariant: ["tabular-nums"] },
  mark: { width: 5, height: 5 },
  markOpen: { backgroundColor: colors.rose },
  markDone: { backgroundColor: colors.lineStrong },
  taskRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: 56 },
  checkTarget: { width: touch.min, height: touch.min, alignItems: "center", justifyContent: "center" },
  box: { width: 26, height: 26, borderRadius: 5, borderWidth: 2, borderColor: colors.outline, backgroundColor: colors.field, alignItems: "center", justifyContent: "center" },
  boxPriority: { borderColor: colors.roseStrong, borderWidth: 2.5 },
  boxDone: { backgroundColor: colors.rose, borderColor: colors.wine },
  taskBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, paddingRight: spacing.xs },
  taskTitle: { fontSize: 16, lineHeight: 22, color: colors.ink, fontWeight: "500" },
  taskTitleDone: { color: colors.muted, textDecorationLine: "line-through" },
  reward: { ...t.points, flexShrink: 0 },
  metaLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: spacing.xs },
  quick: { borderWidth: 1.5, borderColor: colors.outline, borderRadius: radii.md, backgroundColor: colors.field, paddingHorizontal: spacing.md, minHeight: 52, justifyContent: "center" },
  quickInput: { ...inputReset, fontSize: 17, color: colors.ink, paddingVertical: spacing.sm },
  quickActions: { flexDirection: "row", gap: spacing.sm },
  priorityChip: { flex: 1, minHeight: 44, borderRadius: radii.md, borderWidth: 1.5, borderBottomWidth: 4, borderColor: colors.outline, backgroundColor: colors.paper, alignItems: "center", justifyContent: "center" },
  // On = held down: rose fill and a sunk edge, like the other toggle buttons (no check mark).
  priorityChipOn: { backgroundColor: colors.rose, borderColor: colors.wine, borderWidth: 2, borderBottomWidth: 2, transform: [{ translateY: 2 }] },
  priorityText: { fontWeight: "700", fontSize: 15, color: colors.ink },
  priorityTextOn: { color: colors.ink, fontWeight: "800" },
});
