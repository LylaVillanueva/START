import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Icon } from "../../components/pixel";
import { IconButton } from "../../components/Button";
import { colors, fonts, radii, spacing, touch, type as t } from "../../theme";
import { formatDay, formatMonth, fromDateKey, localDateKey, weekOf } from "../../lib/dates";
import { formatPts } from "../points/points-engine";
import type { TaskRecord } from "../../database/repositories/task-repository";

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/** The S M T W T F S strip from START's original design: today's letter sits higher, the selected day is filled. */
export function WeekStrip({ selected, onSelect, counts }: { selected: string; onSelect: (key: string) => void; counts: Record<string, { total: number; done: number }> }) {
  const today = localDateKey();
  const days = weekOf(selected);
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.weekHead}>
        <Text style={t.overline}>{formatMonth(selected.slice(0, 7)).toUpperCase()}</Text>
        <View style={{ flexDirection: "row" }}>
          <IconButton icon="chevronLeft" label="Previous week" size={36} onPress={() => onSelect(shiftWeek(selected, -1))} />
          <IconButton icon="chevronRight" label="Next week" size={36} onPress={() => onSelect(shiftWeek(selected, 1))} />
        </View>
      </View>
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
                <Text style={[styles.numText, isSelected && { color: colors.white }]} maxFontSizeMultiplier={1.2}>{fromDateKey(key).getDate()}</Text>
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
export function TaskRow({ task, onToggle, onOpen, showDate }: { task: TaskRecord; onToggle: (task: TaskRecord) => void; onOpen: (task: TaskRecord) => void; showDate?: string }) {
  const done = Boolean(task.completed_at);
  const meta = [showDate, task.scheduled_time, task.description.split("\n")[0]].filter(Boolean).join(" · ");
  return (
    <View style={styles.taskRow}>
      <Pressable onPress={() => onToggle(task)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`${task.title}${task.priority ? ", priority" : ""}`} accessibilityHint={done ? "Marks it as not done and takes back its points" : `Marks it done and earns ${formatPts(task.reward_minor)}`} style={styles.checkTarget}>
        <View style={[styles.box, done && styles.boxDone, task.priority === 1 && !done && styles.boxPriority]}>{done ? <Icon name="check" size={14} color={colors.white} /> : null}</View>
      </Pressable>
      <Pressable onPress={() => onOpen(task)} accessibilityRole="button" accessibilityLabel={`Edit ${task.title}`} style={({ pressed }) => [styles.taskBody, pressed && { opacity: 0.6 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.taskTitle, done && styles.taskTitleDone]} numberOfLines={2}>{task.title}</Text>
          {meta ? <Text style={t.caption} numberOfLines={1}>{meta}</Text> : null}
        </View>
        <Text style={[styles.reward, done && { color: colors.muted }]} maxFontSizeMultiplier={1.4}>{done ? "✓ " : "+"}{formatPts(task.reward_minor)}</Text>
      </Pressable>
    </View>
  );
}

/** Fastest path to a task: type and press return. Defaults: 10 pts, not priority, the selected day. */
export function QuickAdd({ onAdd, dayLabel, onMore }: { onAdd: (title: string, priority: boolean) => Promise<void>; dayLabel: string; onMore: () => void }) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    try { await onAdd(title.trim(), priority); setTitle(""); setPriority(false); } finally { setBusy(false); }
  };
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.quick}>
        <Icon name="plus" size={14} color={colors.roseText} />
        <TextInput value={title} onChangeText={setTitle} placeholder={`Add a task for ${dayLabel.toLowerCase()}`} placeholderTextColor={colors.muted} returnKeyType="done" onSubmitEditing={submit} blurOnSubmit={false} maxLength={120} accessibilityLabel={`New task for ${dayLabel}`} accessibilityHint="Type a task and press done to add it for 10 points" style={styles.quickInput} />
        <Pressable onPress={() => setPriority((value) => !value)} accessibilityRole="switch" accessibilityState={{ checked: priority }} accessibilityLabel="Priority" hitSlop={6} style={[styles.priorityChip, priority && styles.priorityChipOn]}>
          <Text style={[styles.priorityText, priority && { color: colors.white }]}>!</Text>
        </Pressable>
        <IconButton icon="arrowRight" label="Add task" tone={title.trim() ? "filled" : "soft"} size={36} onPress={submit} disabled={!title.trim() || busy} />
      </View>
      <Pressable onPress={onMore} accessibilityRole="link" hitSlop={6} style={{ alignSelf: "flex-start", minHeight: 32, justifyContent: "center" }}>
        <Text style={styles.moreLink}>More options: time, details, points</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  weekHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  week: { flexDirection: "row", justifyContent: "space-between" },
  day: { flex: 1, alignItems: "center", gap: 6, minHeight: touch.min, paddingTop: 8 },
  letter: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  letterToday: { color: colors.roseText, transform: [{ translateY: -6 }] },
  num: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  numSelected: { backgroundColor: colors.roseStrong },
  numToday: { borderWidth: 1.5, borderColor: colors.roseStrong },
  numText: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.roseText },
  mark: { width: 5, height: 5 },
  markOpen: { backgroundColor: colors.rose },
  markDone: { backgroundColor: colors.lineStrong },
  taskRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: 56 },
  checkTarget: { width: touch.min, height: touch.min, alignItems: "center", justifyContent: "center" },
  box: { width: 26, height: 26, borderRadius: 5, borderWidth: 2, borderColor: colors.lineStrong, backgroundColor: colors.paper, alignItems: "center", justifyContent: "center" },
  boxPriority: { borderColor: colors.roseStrong, borderWidth: 2.5 },
  boxDone: { backgroundColor: colors.rose, borderColor: colors.rose },
  taskBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, paddingRight: spacing.xs },
  taskTitle: { fontSize: 16, lineHeight: 22, color: colors.ink, fontWeight: "500" },
  taskTitleDone: { color: colors.muted, textDecorationLine: "line-through" },
  reward: { fontFamily: fonts.pixelBold, fontSize: 13, color: colors.roseText },
  quick: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderWidth: 1.5, borderColor: colors.line, borderRadius: radii.md, backgroundColor: colors.paper, paddingLeft: spacing.md, paddingRight: 6, minHeight: 52 },
  quickInput: { flex: 1, minWidth: 0, fontSize: 16, color: colors.ink, paddingVertical: spacing.sm },
  priorityChip: { width: 32, height: 32, borderRadius: 6, borderWidth: 1.5, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  priorityChipOn: { backgroundColor: colors.roseStrong, borderColor: colors.roseStrong },
  priorityText: { fontFamily: fonts.display, fontSize: 15, color: colors.roseText },
  moreLink: { fontSize: 13, color: colors.roseText, textDecorationLine: "underline" },
});
