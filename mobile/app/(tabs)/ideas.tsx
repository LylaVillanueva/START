import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Card, Divider, EmptyState, Section, TabScreen } from "../../src/components/layout";
import { Button, IconButton } from "../../src/components/Button";
import { Icon } from "../../src/components/pixel";
import { IdeaPhoto } from "../../src/features/ideas/IdeaPhoto";
import { ideaBonusesLeftToday, listIdeas, type IdeaRecord } from "../../src/database/repositories/idea-repository";
import { DAILY_IDEA_REWARD_LIMIT, IDEA_REWARD_MINOR } from "../../src/features/ideas/idea-rules";
import { formatPts } from "../../src/features/points/points-engine";
import { localDateKey, relativeDayLabel, shiftDateKey } from "../../src/lib/dates";
import { useFocusData } from "../../src/lib/hooks";
import { colors, radii, spacing, type as t, inputReset } from "../../src/theme";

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
        <IdeaPhoto uri={idea.photo_uri} label={`Photo for ${idea.title}`} />
        <View style={{ gap: 4 }}>
          <Text style={styles.ideaTitle} numberOfLines={2}>{idea.title}</Text>
          {idea.notes ? <Text style={styles.ideaNotes} numberOfLines={2}>{idea.notes}</Text> : null}
          <Text style={styles.ideaMeta}>{new Date(idea.created_at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}{idea.awarded_minor ? ` · +${formatPts(idea.awarded_minor)}` : ""}</Text>
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.textIdea, pressed && { opacity: 0.6 }]}>
      <Text style={styles.ideaTitle} numberOfLines={3}>{idea.title}</Text>
      {idea.notes ? <Text style={styles.ideaNotes} numberOfLines={4}>{idea.notes}</Text> : null}
      <Text style={styles.ideaMeta}>{new Date(idea.created_at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })}{idea.awarded_minor ? ` · +${formatPts(idea.awarded_minor)}` : ""}</Text>
    </Pressable>
  );
}

export default function IdeasScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { data } = useFocusData(async () => ({ ideas: await listIdeas(query), bonusesLeft: await ideaBonusesLeftToday(), total: query ? (await listIdeas()).length : null }), [query]);
  const ideas = data?.ideas ?? [];
  const hasAny = (data?.total ?? ideas.length) > 0;

  const bonusLine = data ? (data.bonusesLeft ? `${data.bonusesLeft} of ${DAILY_IDEA_REWARD_LIMIT} idea bonuses left today · ${formatPts(IDEA_REWARD_MINOR)} each` : "Today's idea bonuses are collected. Ideas are always saved.") : "";

  return (
    <TabScreen scene="ideas" pose="writing" kicker="Your idea garden" title="IDEAS" subtitle="A little idea can become something meaningful.">
      {/* One way in: the full editor, so nothing typed can be lost between a quick box and the editor. */}
      <Section title="New idea">
        <View style={{ gap: spacing.sm }}>
          <Button title="Write a new idea" icon="plus" onPress={() => router.push("/ideas/new")} accessibilityHint="Opens the editor, where you can add a title, notes and a photo" />
          <Text style={t.caption}>Give it a title, then add notes or a photo if you like.{bonusLine ? ` ${bonusLine}` : ""}</Text>
        </View>
      </Section>

      {hasAny ? (
        <View style={styles.search}>
          <Icon name="search" size={15} color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search your ideas" placeholderTextColor={colors.muted} returnKeyType="search" accessibilityLabel="Search ideas" style={styles.searchInput} />
          {query ? <IconButton icon="close" label="Clear search" size={32} onPress={() => setQuery("")} /> : null}
        </View>
      ) : null}

      {data && !hasAny ? (
        <Card><EmptyState starty="writing" title="Make room for your next idea." body="A plan, a gift idea, something to try. Tap Write a new idea above. The first three ideas each day also earn 5 points." /></Card>
      ) : null}
      {data && hasAny && !ideas.length ? (
        <Card><EmptyState compact starty="reading" title={`No ideas match "${query}"`} body="Try a different word, or clear the search to see everything." action={{ label: "Clear search", onPress: () => setQuery("") }} /></Card>
      ) : null}

      {groupIdeas(ideas).map((group) => (
        <Section key={group.label} title={group.label}>
          {group.items.map((idea, index) => (
            <View key={idea.id}>
              {index ? <Divider /> : null}
              <IdeaItem idea={idea} onPress={() => router.push(`/ideas/${idea.id}`)} />
            </View>
          ))}
        </Section>
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.paper, paddingHorizontal: spacing.lg, minHeight: 46 },
  searchInput: { ...inputReset, flex: 1, minWidth: 0, fontSize: 16, color: colors.ink, paddingVertical: spacing.sm },
  photoIdea: { gap: spacing.sm, paddingVertical: spacing.sm },
  textIdea: { paddingVertical: spacing.md, gap: 4 },
  ideaTitle: { fontWeight: "700", fontSize: 17, lineHeight: 23, color: colors.ink },
  ideaNotes: { fontSize: 15, lineHeight: 22, color: colors.ink },
  ideaMeta: { fontSize: 13, color: colors.muted },
});
