import { Pressable, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "../../src/components/pixel";
import { useAppState } from "../../src/lib/app-state";
import { haptic } from "../../src/lib/haptics";
import { colors, fonts, spacing } from "../../src/theme";

const TABS: Record<string, { label: string; icon: IconName }> = {
  plan: { label: "Plan", icon: "plan" },
  money: { label: "Money", icon: "money" },
  ask: { label: "Ask START", icon: "ask" },
  ideas: { label: "Ideas", icon: "ideas" },
  you: { label: "You", icon: "you" },
};

/** Pixel tab bar: the active tab gets a filled square and a rose cap, so location never depends on colour alone. */
function PixelTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) { haptic.tap(); navigation.navigate(route.name); }
        };
        return (
          <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={tab.label} style={styles.item}>
            <View style={[styles.cap, focused && styles.capActive]} />
            <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
              <Icon name={tab.icon} size={20} color={focused ? colors.white : colors.muted} />
            </View>
            <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1} maxFontSizeMultiplier={1.3}>{tab.label}</Text>
          </Pressable>
        );
      })}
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
  bar: { flexDirection: "row", backgroundColor: colors.paper, borderTopWidth: 1.5, borderTopColor: colors.line, paddingTop: 0 },
  item: { flex: 1, alignItems: "center", gap: 3, minHeight: 60 },
  cap: { height: 3, width: 28, marginBottom: 5 },
  capActive: { backgroundColor: colors.rose },
  iconBox: { width: 34, height: 30, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  iconBoxActive: { backgroundColor: colors.roseStrong },
  label: { fontFamily: fonts.pixel, fontSize: 12, color: colors.muted },
  labelActive: { color: colors.wine, fontFamily: fonts.pixelBold },
});
