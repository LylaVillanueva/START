import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button } from "../../components/Button";
import { Icon } from "../../components/pixel";
import { colors, fonts, radii, spacing, type as t } from "../../theme";
import { getActiveSession, socialSecondsForDate, startSession, stopSession, type SocialSession } from "../../database/repositories/timer-repository";
import { getBooleanSetting, getSetting, SETTINGS } from "../../database/repositories/settings-repository";
import { DEFAULT_SOCIAL_RATE_MINOR, elapsedSecondsBetween, formatClock, formatDuration } from "./timer-engine";
import { formatPts } from "../points/points-engine";
import { localDateKey } from "../../lib/dates";
import { useNow } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";
import { haptic } from "../../lib/haptics";

/**
 * A compact daily utility. The state (running or not) is always spelled out in text,
 * and the copy reports time neutrally — no guilt.
 */
export function SocialTimer({ onChange }: { onChange?: () => void }) {
  const [session, setSession] = useState<SocialSession | null>(null);
  const [todaySeconds, setTodaySeconds] = useState(0);
  const [rate, setRate] = useState(DEFAULT_SOCIAL_RATE_MINOR);
  const [deducts, setDeducts] = useState(true);
  const [busy, setBusy] = useState(false);
  const now = useNow(Boolean(session));

  const load = useCallback(async () => {
    const [active, seconds, rateText, deduct] = await Promise.all([getActiveSession(), socialSecondsForDate(localDateKey()), getSetting(SETTINGS.socialRateMinor, String(DEFAULT_SOCIAL_RATE_MINOR)), getBooleanSetting(SETTINGS.socialDeductPoints, true)]);
    setSession(active);
    setTodaySeconds(active ? seconds - elapsedSecondsBetween(active.started_at) : seconds);
    setRate(Number(rateText) || DEFAULT_SOCIAL_RATE_MINOR);
    setDeducts(deduct);
  }, []);
  useFocusEffect(useCallback(() => { load().catch(() => undefined); }, [load]));

  const running = session ? elapsedSecondsBetween(session.started_at, now) : 0;
  const total = todaySeconds + running;

  async function toggle() {
    setBusy(true);
    try {
      if (session) {
        const result = await stopSession();
        haptic.firm();
        if (result) feedback.show({ title: `Session saved · ${formatDuration(result.elapsedSeconds)}`, message: result.deducted ? `${formatPts(result.amountMinor)} came off your points.` : result.amountMinor ? "Time tracked. Point deduction is off." : "Under a minute, so nothing was deducted." });
      } else {
        await startSession(rate, deducts);
        haptic.tap();
        feedback.show({ title: "Timer started", message: deducts ? `${formatPts(rate)} per full minute. Stop it when you're done.` : "Tracking time only. Stop it when you're done." });
      }
      await load();
      onChange?.();
    } catch (e) {
      feedback.show({ title: "Timer didn't change", message: errorMessage(e), tone: "warning" });
    } finally { setBusy(false); }
  }

  return (
    <View style={[styles.wrap, session && styles.wrapActive]} accessibilityLabel="Social media timer">
      <View style={styles.head}>
        <Icon name="clock" size={16} color={session ? colors.white : colors.wine} />
        <Text style={[t.subheading, session && { color: colors.white }]}>Social media time</Text>
        <View style={[styles.state, session && styles.stateActive]}><Text style={[styles.stateText, session && { color: colors.wine }]}>{session ? "RUNNING" : "OFF"}</Text></View>
      </View>
      <View style={styles.body}>
        <View style={{ flex: 1 }} accessible accessibilityLabel={session ? `Running for ${formatDuration(running)}. ${formatDuration(total)} today.` : `${formatDuration(total)} logged today.`} accessibilityLiveRegion={session ? "none" : "polite"}>
          <Text style={[styles.clock, session && { color: colors.white }]} maxFontSizeMultiplier={1.2}>{session ? formatClock(running) : formatDuration(total)}</Text>
          <Text style={[t.caption, session && { color: "#F8D9DF" }]}>{session ? `${formatDuration(total)} today · ${session.deduct_points ? `${formatPts(session.rate_minor_per_minute)}/min` : "time only"}` : total ? "logged today" : "Nothing logged today. Start the timer when you open an app."}</Text>
        </View>
        <Button title={session ? "Stop" : "Start"} icon={session ? "stop" : "play"} onPress={toggle} loading={busy} variant={session ? "secondary" : "primary"} compact accessibilityHint={session ? "Stops the timer and saves the session" : "Starts timing your social media use"} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radii.md, borderWidth: 1.5, borderColor: colors.line, padding: spacing.lg, gap: spacing.md, backgroundColor: colors.paper },
  wrapActive: { backgroundColor: colors.wine, borderColor: colors.wine },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  state: { marginLeft: "auto", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, backgroundColor: colors.blushSoft },
  stateActive: { backgroundColor: colors.blush },
  stateText: { fontFamily: fonts.display, fontSize: 10, color: colors.muted },
  body: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  clock: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.wine },
});
