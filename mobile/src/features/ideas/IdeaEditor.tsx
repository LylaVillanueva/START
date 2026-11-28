import { useState } from "react";
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { colors, fonts, radii, spacing, type as t } from "../../theme";
import { pickPhoto, type PickedPhoto } from "./photo-storage";
import { useDiscardGuard } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";

export type IdeaDraft = { title: string; notes: string; photo: PickedPhoto | null; photoChanged: boolean };

/**
 * Distraction-free writing: a large title, open notes, and an optional photo.
 * No boxes around the text — the page is the editor.
 */
export function IdeaEditor({ initial, meta, submitLabel, onSubmit, extraActions }: {
  initial?: { title: string; notes: string; photoUri: string | null }; meta?: string; submitLabel: string; onSubmit: (draft: IdeaDraft) => Promise<void>; extraActions?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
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
    catch (e) { Alert.alert("Couldn't add a photo", errorMessage(e)); }
  }

  async function save() {
    if (!title.trim()) { setError("Give your idea a title — even a few words."); return; }
    setSaving(true);
    guard.allowLeave();
    try { await onSubmit({ title, notes, photo, photoChanged }); }
    catch (e) { feedback.show({ title: "Couldn't save the idea", message: errorMessage(e), tone: "warning" }); setSaving(false); }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {meta ? <Text style={t.overline}>{meta}</Text> : null}
        <TextInput value={title} onChangeText={(text) => { setTitle(text); setError(undefined); }} placeholder="Your idea, in a few words" placeholderTextColor={colors.lineStrong} multiline autoFocus={!initial} maxLength={120} accessibilityLabel="Idea title" accessibilityHint={error} style={styles.title} />
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        {photo ? (
          <View style={{ gap: spacing.sm }}>
            <Image source={{ uri: photo.uri }} style={styles.photo} accessibilityLabel={`Photo for ${title || "this idea"}`} resizeMode="cover" />
            <View style={styles.photoActions}>
              <Button title="Replace photo" icon="image" compact variant="secondary" onPress={() => choose("library")} />
              <Button title="Remove" variant="quiet" compact onPress={() => { setPhoto(null); setPhotoChanged(true); }} />
            </View>
          </View>
        ) : null}
        <TextInput value={notes} onChangeText={setNotes} placeholder="Write it out. Why it matters, what it could become, the first step…" placeholderTextColor={colors.muted} multiline maxLength={5000} accessibilityLabel="Idea notes" textAlignVertical="top" style={styles.notes} />
      </ScrollView>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {!photo ? (
          <View style={styles.photoActions}>
            <Button title="Camera" icon="camera" compact variant="secondary" onPress={() => choose("camera")} />
            <Button title="Photo" icon="image" compact variant="secondary" onPress={() => choose("library")} />
          </View>
        ) : null}
        <Button title={submitLabel} onPress={save} loading={saving} />
        {extraActions}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.xxxl },
  title: { fontFamily: fonts.pixelBold, fontSize: 26, lineHeight: 34, color: colors.ink, padding: 0 },
  error: { color: colors.wine, fontSize: 13 },
  notes: { fontSize: 17, lineHeight: 27, color: colors.ink, minHeight: 220, padding: 0 },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: radii.md, backgroundColor: colors.blushSoft },
  photoActions: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  bar: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paper },
});
