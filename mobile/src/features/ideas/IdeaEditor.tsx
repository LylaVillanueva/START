import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Button } from "../../components/Button";
import { FormScreen } from "../../components/layout";
import { IdeaPhoto } from "./IdeaPhoto";
import { colors, spacing, type as t, inputReset } from "../../theme";
import { pickPhoto, type PickedPhoto } from "./photo-storage";
import { useDiscardGuard } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";
import { ask } from "../../lib/choice";

export type IdeaDraft = { title: string; notes: string; photo: PickedPhoto | null; photoChanged: boolean };

/**
 * Distraction-free writing: a large title, open notes, and an optional photo.
 * No boxes around the text — the page is the editor.
 */
export function IdeaEditor({ initial, meta, submitLabel, onSubmit, extraActions }: {
  initial?: { title: string; notes: string; photoUri: string | null }; meta?: string; submitLabel: string; onSubmit: (draft: IdeaDraft) => Promise<void>; extraActions?: React.ReactNode;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [photo, setPhoto] = useState<PickedPhoto | null>(initial?.photoUri ? { uri: initial.photoUri, mimeType: "image/jpeg" } : null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const dirty = title !== (initial?.title ?? "") || notes !== (initial?.notes ?? "") || photoChanged;
  const guard = useDiscardGuard(dirty && !saving, "This idea hasn't been saved yet.");

  async function choose(source: "camera" | "library") {
    try { const picked = await pickPhoto(source); if (picked) { setPhoto(picked); setPhotoChanged(true); } }
    catch (e) { ask("Couldn't add a photo", errorMessage(e)); }
  }

  async function save() {
    if (!title.trim()) { setError("Give your idea a title — even a few words."); return; }
    setSaving(true);
    guard.allowLeave();
    try { await onSubmit({ title, notes, photo, photoChanged }); }
    catch (e) { feedback.show({ title: "Couldn't save the idea", message: errorMessage(e), tone: "warning" }); setSaving(false); }
  }

  return (
    <FormScreen background={colors.paper} gap={spacing.lg} footer={<>
        {!photo ? (
          <View style={styles.photoActions}>
            <Button title="Camera" icon="camera" compact variant="secondary" onPress={() => choose("camera")} />
            <Button title="Photo" icon="image" compact variant="secondary" onPress={() => choose("library")} />
          </View>
        ) : null}
        <Button title={submitLabel} onPress={save} loading={saving} />
        {extraActions}
      </>}>
        {meta ? <Text style={t.overline}>{meta}</Text> : null}
        <TextInput value={title} onChangeText={(text) => { setTitle(text); setError(undefined); }} placeholder="Your idea, in a few words" placeholderTextColor={colors.lineStrong} multiline autoFocus={!initial} maxLength={120} accessibilityLabel="Idea title" accessibilityHint={error} style={styles.title} />
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        {photo ? (
          <View style={{ gap: spacing.sm }}>
            <IdeaPhoto uri={photo.uri} label={`Photo for ${title || "this idea"}`} />
            <View style={styles.photoActions}>
              <Button title="Replace photo" icon="image" compact variant="secondary" onPress={() => choose("library")} />
              <Button title="Remove" variant="quiet" compact onPress={() => { setPhoto(null); setPhotoChanged(true); }} />
            </View>
          </View>
        ) : null}
        <TextInput value={notes} onChangeText={setNotes} placeholder="Write it out. Why it matters, what it could become, the first step…" placeholderTextColor={colors.muted} multiline maxLength={5000} accessibilityLabel="Idea notes" textAlignVertical="top" style={styles.notes} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...inputReset, fontWeight: "700", fontSize: 26, lineHeight: 34, color: colors.ink, padding: 0 },
  error: { color: colors.wine, fontSize: 13 },
  notes: { ...inputReset, fontSize: 17, lineHeight: 27, color: colors.ink, minHeight: 220, padding: 0 },
  photoActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center" },
});
