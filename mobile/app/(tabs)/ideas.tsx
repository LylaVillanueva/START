import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen, EmptyState } from "../../src/components/layout";
import { IconButton } from "../../src/components/Button";
import { Icon } from "../../src/components/pixel";
import { ART } from "../../src/components/illustrations";
import { createIdea, ideaBonusesLeftToday, listIdeas, type IdeaRecord } from "../../src/database/repositories/idea-repository";
import { DAILY_IDEA_REWARD_LIMIT, IDEA_REWARD_MINOR } from "../../src/features/ideas/idea-rules";
import { formatPts } from "../../src/features/points/points-engine";
import { localDateKey, relativeDayLabel, shiftDateKey } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { errorMessage, feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";
import { colors, fonts, radii, spacing, type as t } from "../../src/theme";

/** Groups ideas into Today / This week / month buckets for browsing history. */
function groupIdeas(ideas: IdeaRecord[]): { label: string; items: IdeaRecord[] }[] {
  const today = localDateKey();
  const weekAgo = shiftDateKey(today, -6);
  const groups = new Map<string, IdeaRecord[]>();
  for (const idea of ideas) {
    const key = localDateKey(new Date(idea.created_at));
    const label = key === today ? "Today" : key >= weekAgo ? "This week" : new Date(idea.created_at).toLocaleDateString("en-PH", { month: "long", year: "numeric" });
    groups.set(label, [...(groups.get(label) ?? []), idea]);
  }
  return [...groups.entries()].map(([label, items]) => ({ label, items }));
}

function IdeaItem({ idea, onPress }: { idea: IdeaRecord; onPress: () => void }) {
  const day = relativeDayLabel(localDateKey(new Date(idea.created_at)));
  const label = `${idea.title}. ${day}${idea.photo_uri ? ", with photo" : ""}${idea.awarded_minor ? `, earned ${formatPts(idea.awarded_minor)}` : ""}`;
  if (idea.photo_uri) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.photoIdea, pressed && { opacity: 0.8 }]}>
        <Image source={{ uri: idea.photo_uri }} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={styles.photoCaption}>
          <Text style={styles.ideaTitle} numberOfLines={2}>{idea.title}</Text>
          {idea.notes ? <Text style={t.caption} numberOfLines={2}>{idea.notes}</Text> : null}
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.textIdea, pressed && { backgroundColor: colors.blushSoft }]}>
      <Text style={styles.ideaTitle} numberOfLines={3}>{idea.title}</Text>
      {idea.notes ? <Text style={styles.ideaNotes} numberOfLines={4}>{idea.notes}</Text> : null}
      <Text style={styles.ideaMeta}>{new Date(idea.created_at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}{idea.awarded_minor ? ` · +${formatPts(idea.awarded_minor)}` : ""}</Text>
    </Pressable>
  );
}

export default function IdeasScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const { data, reload } = useFocusData(async () => ({ ideas: await listIdeas(query), bonusesLeft: await ideaBonusesLeftToday(), total: query ? (await listIdeas()).length : null }), [query]);
  const ideas = data?.ideas ?? [];
  const hasAny = (data?.total ?? ideas.length) > 0;

  async function quickSave() {
    if (!draft.trim() || saving) return;
    setSaving(true);
    try {
      const result = await createIdea({ title: draft.trim(), notes: "" }, null);
      setDraft("");
      haptic.success();
      feedback.show({ title: "Idea saved", message: result.awardedMinor ? `+${formatPts(result.awardedMinor)} · tap it later to add notes or a photo` : "Tap it later to add notes or a photo." });
      feedback.celebrate(result.unlocked);
      await reload();
    } catch (e) { feedback.show({ title: "Couldn't save the idea", message: errorMessage(e), tone: "warning" }); }
    finally { setSaving(false); }
  }

  const bonusLine = data ? (data.bonusesLeft ? `${data.bonusesLeft} of ${DAILY_IDEA_REWARD_LIMIT} idea bonuses left today · ${formatPts(IDEA_REWARD_MINOR)} each` : "Today's idea bonuses are collected. Ideas are always saved.") : "";

  return (
    <TabScreen title="IDEAS" kicker="YOUR NOTEBOOK">
      <View style={styles.capture}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="What's on your mind?" placeholderTextColor={colors.muted} multiline maxLength={120} accessibilityLabel="Quick idea" accessibilityHint="Type an idea, then save it" style={styles.captureInput} />
        <View style={styles.captureBar}>
          <Pressable onPress={() => router.push("/ideas/new")} accessibilityRole="button" accessibilityLabel="Write a full idea with notes or a photo" hitSlop={6} style={styles.captureMore}>
            <Icon name="camera" size={14} color={colors.roseText} />
            <Text style={styles.captureMoreText}>Notes & photo</Text>
          </Pressable>
          <IconButton icon="arrowRight" label="Save idea" tone={draft.trim() ? "filled" : "soft"} size={40} disabled={!draft.trim() || saving} onPress={quickSave} />
        </View>
      </View>
      <Text style={t.caption}>{bonusLine}</Text>

      {hasAny ? (
        <View style={styles.search}>
          <Icon name="search" size={16} color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search your ideas" placeholderTextColor={colors.muted} returnKeyType="search" accessibilityLabel="Search ideas" style={styles.searchInput} />
          {query ? <IconButton icon="close" label="Clear search" size={32} onPress={() => setQuery("")} /> : null}
        </View>
      ) : null}

      {data && !hasAny ? (
        <EmptyState sprite={ART.notebook} title="Your next idea starts here." body="Catch thoughts before they slip away — a plan, a gift idea, something to try. The first three each day earn 5 points." />
      ) : null}
      {data && hasAny && !ideas.length ? (
        <EmptyState compact sprite={ART.search} title={`Nothing matches "${query}"`} body="Try a different word, or clear the search to see everything." action={{ label: "Clear search", onPress: () => setQuery("") }} />
      ) : null}

      {groupIdeas(ideas).map((group) => (
        <View key={group.label} style={{ gap: spacing.md }}>
          <Text style={t.overline} accessibilityRole="header">{group.label.toUpperCase()}</Text>
          {group.items.map((idea) => <IdeaItem key={idea.id} idea={idea} onPress={() => router.push(`/ideas/${idea.id}`)} />)}
        </View>
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  capture: { backgroundColor: colors.paper, borderRadius: radii.md, borderWidth: 1.5, borderColor: colors.line, borderBottomWidth: 4, borderBottomColor: colors.blush, padding: spacing.md, gap: spacing.sm },
  captureInput: { fontFamily: fonts.pixel, fontSize: 18, lineHeight: 24, color: colors.ink, minHeight: 56, textAlignVertical: "top", padding: 0 },
  captureBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  captureMore: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  captureMoreText: { fontFamily: fonts.pixel, fontSize: 14, color: colors.roseText },
  search: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderBottomWidth: 1.5, borderBottomColor: colors.line, minHeight: 44 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 16, color: colors.ink, paddingVertical: spacing.sm },
  photoIdea: { borderRadius: radii.md, overflow: "hidden", backgroundColor: colors.paper },
  photo: { width: "100%", aspectRatio: 4 / 3, backgroundColor: colors.blushSoft },
  photoCaption: { padding: spacing.md, gap: 4 },
  textIdea: { paddingVertical: spacing.sm, paddingLeft: spacing.lg, borderLeftWidth: 3, borderLeftColor: colors.blush, gap: 6 },
  ideaTitle: { fontFamily: fonts.pixelBold, fontSize: 18, lineHeight: 24, color: colors.ink },
  ideaNotes: { fontSize: 15, lineHeight: 23, color: colors.ink },
  ideaMeta: { fontSize: 12, color: colors.muted },
});
