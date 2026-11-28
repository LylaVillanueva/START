import { Pressable, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "../../src/components/pixel";
import { useAppState } from "../../src/lib/app-state";
import { haptic } from "../../src/lib/haptics";
import { colors, spacing } from "../../src/theme";
import { useResponsiveLayout } from "../../src/lib/useResponsiveLayout";

const TABS: Record<string, { label: string; short?: string; icon: IconName }> = {
  plan: { label: "Plan", icon: "plan" },
  money: { label: "Money", icon: "wallet" },
  // On compact phones (or with large text) the visible label is "Ask"; screen readers still hear "Ask START" (UX-20).
  ask: { label: "Ask START", short: "Ask", icon: "star" },
  ideas: { label: "Ideas", icon: "ideas" },
  you: { label: "You", icon: "explorer" },
};

/** Pixel tab bar: the active tab gets a filled square and a rose cap, so location never depends on colour alone. */
function PixelTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const tight = layout.category === "compact" || layout.width / layout.fontScale < 360;
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
    <View style={[styles.items, { maxWidth: layout.maxContentWidth }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const onPress = () => {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) { haptic.tap(); navigateToTab(route.key); }
        };
        return (
          <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={tab.label} style={styles.item}>
            <View style={[styles.cap, focused && styles.capActive]} />
            <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
              <Icon name={tab.icon} size={20} color={focused ? colors.wine : colors.muted} />
            </View>
            <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.3}>{tight && tab.short ? tab.short : tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
    </View>
  );
}

export default function TabLayout() {
  const onboarded = useAppState((state) => state.onboarded);
  if (!onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(props) => <PixelTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.cream } }}>
      <Tabs.Screen name="plan" options={{ title: "Plan" }} />
      <Tabs.Screen name="money" options={{ title: "Money" }} />
      <Tabs.Screen name="ask" options={{ title: "Ask START" }} />
      <Tabs.Screen name="ideas" options={{ title: "Ideas" }} />
      <Tabs.Screen name="you" options={{ title: "You" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.paper, borderTopWidth: 1.5, borderTopColor: colors.line, alignItems: "center" },
  items: { flexDirection: "row", width: "100%" },
  item: { flex: 1, alignItems: "center", gap: 3, minHeight: 60, paddingHorizontal: 2 },
  cap: { height: 3, width: 28, marginBottom: 5 },
  capActive: { backgroundColor: colors.rose },
  iconBox: { width: 34, height: 30, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  iconBoxActive: { backgroundColor: colors.blush, borderWidth: 2, borderColor: colors.wine },
  label: { fontWeight: "600", fontSize: 12, color: colors.muted },
  labelActive: { color: colors.wine, fontWeight: "700" },
});
