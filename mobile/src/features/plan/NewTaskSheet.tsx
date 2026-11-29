import { useCallback, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TaskForm } from "./TaskForm";
import { addTaskFromForm } from "./add-task";
import { Button, CloseButton } from "../../components/Button";
import { colors, spacing, type as t } from "../../theme";

/**
 * "More options" from Plan: the full task form in a pop-up sheet over the plan, not a new page.
 * Closing with unsaved changes asks first, right inside the sheet.
 */
export function NewTaskSheet({ visible, date, onClose, onAdded }: { visible: boolean; date: string; onClose: () => void; onAdded: () => void }) {
  const insets = useSafeAreaInsets();
  const [dirty, setDirty] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const onDirtyChange = useCallback((value: boolean) => setDirty(value), []);

  function close() {
    setConfirming(false);
    setDirty(false);
    onClose();
  }
  const requestClose = () => (dirty ? setConfirming(true) : close());

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={requestClose} statusBarTranslucent>
      <View style={styles.layer}>
        <Pressable style={styles.scrim} onPress={requestClose} accessibilityRole="button" accessibilityLabel="Close new task" />
        <View style={[styles.sheet, { marginTop: Math.max(insets.top, spacing.lg) + spacing.xl }]} accessibilityViewIsModal>
          <View style={styles.head}>
            <Text style={[t.heading, { flex: 1 }]} accessibilityRole="header">New task</Text>
            <CloseButton onPress={requestClose} />
          </View>
          {confirming ? (
            <View style={styles.confirm} accessibilityLiveRegion="polite">
              <Text style={t.bodyStrong}>Discard this task? It hasn't been added yet.</Text>
              <View style={styles.confirmActions}>
                <Button title="Keep editing" variant="secondary" compact onPress={() => setConfirming(false)} style={{ flex: 1 }} />
                <Button title="Discard" variant="danger" compact onPress={close} style={{ flex: 1 }} />
              </View>
            </View>
          ) : null}
          {visible ? (
            <TaskForm
              key={date}
              initial={{ scheduledDate: date }}
              submitLabel="Add task"
              background={colors.paper}
              onDirtyChange={onDirtyChange}
              onSubmit={async (values, repeat) => { await addTaskFromForm(values, repeat); close(); onAdded(); }}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  layer: { flex: 1 },
  scrim: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.scrim },
  sheet: { flex: 1, width: "100%", maxWidth: 640, alignSelf: "center", overflow: "hidden", backgroundColor: colors.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 2, borderBottomWidth: 0, borderColor: colors.wine },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line },
  confirm: { gap: spacing.sm, margin: spacing.md, padding: spacing.md, borderRadius: 12, backgroundColor: colors.blushSoft, borderWidth: 1.5, borderColor: colors.wine },
  confirmActions: { flexDirection: "row", gap: spacing.sm },
});
