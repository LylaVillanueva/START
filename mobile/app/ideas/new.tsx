import { useRouter } from "expo-router";
import { IdeaEditor } from "../../src/features/ideas/IdeaEditor";
import { createIdea } from "../../src/database/repositories/idea-repository";
import { deletePhotoFiles, persistPhoto } from "../../src/features/ideas/photo-storage";
import { formatPts } from "../../src/features/points/points-engine";
import { feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";

export default function NewIdeaScreen() {
  const router = useRouter();
  return (
    <IdeaEditor
      submitLabel="Save idea"
      onSubmit={async (draft) => {
        const photo = draft.photo ? await persistPhoto(draft.photo.uri, draft.photo.mimeType) : null;
        try {
          const result = await createIdea({ title: draft.title, notes: draft.notes }, photo);
          haptic.success();
          feedback.show({ title: "Idea saved", message: result.awardedMinor ? `+${formatPts(result.awardedMinor)} idea bonus` : "Today's bonuses are used, but it's saved all the same." });
          feedback.celebrate(result.unlocked);
          router.back();
        } catch (e) {
          if (photo) deletePhotoFiles([photo.localUri]);
          throw e;
        }
      }}
    />
  );
}
