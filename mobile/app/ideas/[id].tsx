import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { IdeaEditor } from "../../src/features/ideas/IdeaEditor";
import { Button } from "../../src/components/Button";
import { EmptyState } from "../../src/components/layout";
import { ART } from "../../src/components/illustrations";
import { deleteIdea, getIdea, updateIdea, type IdeaRecord } from "../../src/database/repositories/idea-repository";
import { deletePhotoFiles, persistPhoto } from "../../src/features/ideas/photo-storage";
import { formatPts } from "../../src/features/points/points-engine";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { ask } from "../../src/lib/choice";
import { colors, spacing, type as t } from "../../src/theme";

export default function EditIdeaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [idea, setIdea] = useState<IdeaRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { if (id) getIdea(id).then(setIdea).finally(() => setLoaded(true)); }, [id]);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.paper, alignItems: "center", justifyContent: "center" }}><Text style={t.caption}>Opening idea…</Text></View>;
  if (!idea) return <View style={{ flex: 1, backgroundColor: colors.cream, padding: spacing.xl, justifyContent: "center" }}><EmptyState sprite={ART.notebook} title="This idea isn't here anymore" body="It may have been removed." action={{ label: "Back to Ideas", onPress: () => router.back() }} /></View>;

  const created = new Date(idea.created_at);
  const meta = `${created.toLocaleDateString("en-PH", { weekday: "short", month: "long", day: "numeric", year: "numeric" }).toUpperCase()}${idea.awarded_minor ? ` · +${formatPts(idea.awarded_minor)}` : ""}`;

  function confirmDelete() {
    ask("Remove this idea?", idea!.awarded_minor ? `The ${formatPts(idea!.awarded_minor)} bonus it earned will be taken back. This can't be undone.` : "This can't be undone.", [
      { text: "Keep it", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => {
        try { const uris = await deleteIdea(idea!.id); deletePhotoFiles(uris); feedback.show({ title: "Idea removed" }); router.back(); }
        catch (e) { feedback.show({ title: "Couldn't remove it", message: errorMessage(e), tone: "warning" }); }
      } },
    ]);
  }

  return (
    <IdeaEditor
      initial={{ title: idea.title, notes: idea.notes, photoUri: idea.photo_uri }}
      meta={meta}
      submitLabel="Save changes"
      onSubmit={async (draft) => {
        const photo = draft.photoChanged ? (draft.photo ? await persistPhoto(draft.photo.uri, draft.photo.mimeType) : null) : undefined;
        try {
          const old = await updateIdea(idea.id, { title: draft.title, notes: draft.notes }, photo);
          if (old) deletePhotoFiles([old]);
          feedback.show({ title: "Saved" });
          router.back();
        } catch (e) {
          if (photo) deletePhotoFiles([photo.localUri]);
          throw e;
        }
      }}
      extraActions={<Button title="Remove idea" icon="trash" variant="danger" compact onPress={confirmDelete} />}
    />
  );
}
