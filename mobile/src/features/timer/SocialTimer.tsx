import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button } from "../../components/Button";
import { Icon } from "../../components/pixel";
import { MoreInfo } from "../../components/MoreInfo";
import { colors, radii, spacing, type as t } from "../../theme";
import { getActiveSession, socialSecondsForDate, startSession, stopSession, type SocialSession } from "../../database/repositories/timer-repository";
import { getBooleanSetting, getSetting, SETTINGS } from "../../database/repositories/settings-repository";
import { chargeableMinutes, DEFAULT_SOCIAL_RATE_MINOR, elapsedSecondsBetween, formatClock, formatDuration, sessionChargeMinor } from "./timer-engine";
import { formatPts } from "../points/points-engine";
import { localDateKey } from "../../lib/dates";
import { useNow } from "../../lib/hooks";
import { errorMessage, feedback } from "../../lib/feedback";
import { haptic } from "../../lib/haptics";

/**
 * A compact daily utility on Plan (home). The state (running or not) is always spelled out
 * in text, and the copy reports time neutrally — no guilt. It can only take points off:
 * the deduction is a points-ledger entry, never an expense, so ₱ money and the budget don't change.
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
        if (result) feedback.show({ title: `Session saved · ${formatTotal(result.elapsedSeconds)}`, message: result.deducted ? `${formatPts(result.amountMinor)} came off your points. Your ₱ money didn't change.` : result.amountMinor ? "Time tracked. Point deduction is off." : "Under a minute, so nothing was deducted." });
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

  const minutesSoFar = chargeableMinutes(running);
  const costSoFar = session ? sessionChargeMinor(running, session.rate_minor_per_minute) : 0;
  const nextMinuteIn = 60 - (running % 60);
  const startedAt = session ? new Date(session.started_at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) : "";

  return (
    <View style={[styles.wrap, session && styles.wrapActive]}>
      <View style={styles.head}>
        <Icon name="clock" size={16} color={colors.wine} />
        <Text style={[t.label, { flex: 1 }]}>{session ? "Timer running" : "Social media timer"}</Text>
        <View style={[styles.state, session && styles.stateActive]}><Text style={[styles.stateText, session && { color: colors.wine }]}>{session ? "● LIVE" : "OFF"}</Text></View>
      </View>

      {session ? (
        <>
          <View style={styles.body}>
            <View style={{ flex: 1 }} accessible accessibilityLabel={`Running for ${formatClock(running)}, started at ${startedAt}.`}>
              <Text style={styles.clock} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{formatClock(running)}</Text>
              <Text style={[t.caption, styles.onDark]}>Started {startedAt}. Keeps counting even if you close START.</Text>
            </View>
            <Button title="Stop" icon="stop" onPress={toggle} loading={busy} compact accessibilityHint="Stops the timer and saves the session" />
          </View>
          <Text style={[t.caption, styles.onDark]} accessibilityLiveRegion="polite">
            {session.deduct_points
              ? minutesSoFar ? `If you stop now: ${minutesSoFar} full ${minutesSoFar === 1 ? "minute" : "minutes"} = −${formatPts(costSoFar)}.` : `Under a minute so far, so nothing comes off yet. The first ${formatPts(session.rate_minor_per_minute)} counts in ${nextMinuteIn}s.`
              : "Time only for this session. Your points stay the same."}
            {` Today so far: ${formatTotal(total)}.`}
          </Text>
        </>
      ) : (
        <>
          <View style={styles.body}>
            <View style={{ flex: 1 }} accessible accessibilityLabel={`${formatTotal(total)} logged today.`}>
              <Text style={styles.clock} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{formatTotal(total)}</Text>
              <Text style={t.caption}>logged today</Text>
            </View>
            <Button title="Start" icon="play" onPress={toggle} loading={busy} compact accessibilityHint="Starts timing your social media use" />
          </View>
          <Text style={t.caption}>{deducts ? `Each full minute takes ${formatPts(rate)}. Only points, never your ₱ money.` : "Time only; your points stay the same."}</Text>
          {/* START can't see other apps, so the timer is a stopwatch the person starts and stops. Say exactly that, one tap away. */}
          <MoreInfo>
          <View style={styles.steps}>
            <Text style={styles.step}><Text style={styles.stepNo}>1 </Text>Tap Start before you open a social app.</Text>
            <Text style={styles.step}><Text style={styles.stepNo}>2 </Text>Use the app. The timer keeps going in the background.</Text>
            <Text style={styles.step}><Text style={styles.stepNo}>3 </Text>Come back and tap Stop. START saves the session.</Text>
          </View>
          <Text style={t.caption}>{deducts ? "Only your points go down. Your ₱ money and budget never change. " : ""}START can't see other apps, so it only counts while you have it running. You can change the rate on the You tab.</Text>
          </MoreInfo>
        </>
      )}
    </View>
  );
}

/** "45s", "12m 05s", "1h 05m": seconds show, so a short session never looks like nothing happened. */
function formatTotal(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
  return formatDuration(seconds);
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, gap: spacing.md, backgroundColor: colors.paper },
  wrapActive: { backgroundColor: colors.blushSoft, borderColor: colors.wine, borderWidth: 2 },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  state: { marginLeft: "auto", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.pill, backgroundColor: colors.blushSoft },
  stateActive: { backgroundColor: colors.blush, borderWidth: 1.5, borderColor: colors.wine },
  stateText: { fontWeight: "700", fontSize: 12, letterSpacing: 0.5, color: colors.muted },
  body: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  onDark: { color: colors.ink },
  steps: { gap: 4 },
  step: { ...t.body, fontSize: 15, lineHeight: 21 },
  stepNo: { fontWeight: "800", color: colors.roseText },
  clock: { fontWeight: "800", fontVariant: ["tabular-nums"], fontSize: 28, lineHeight: 34, color: colors.wine },
});
