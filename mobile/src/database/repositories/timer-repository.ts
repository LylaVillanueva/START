import * as Crypto from "expo-crypto";
import { getSQLiteDatabase } from "../client";
import { insertLedgerEntry } from "./ledger";
import { elapsedSecondsBetween, formatDuration, sessionChargeMinor } from "../../features/timer/timer-engine";
import { localDayBounds } from "../../lib/dates";

export type SocialSession = { id: string; started_at: string; ended_at: string | null; elapsed_seconds: number; rate_minor_per_minute: number; amount_minor: number; deduct_points: number };

export async function getActiveSession(): Promise<SocialSession | null> {
  return getSQLiteDatabase().getFirstAsync<SocialSession>("SELECT id, started_at, ended_at, elapsed_seconds, rate_minor_per_minute, amount_minor, deduct_points FROM social_sessions WHERE ended_at IS NULL LIMIT 1");
}

export async function startSession(rateMinorPerMinute: number, deductPoints: boolean): Promise<SocialSession> {
  const db = getSQLiteDatabase();
  const active = await getActiveSession();
  if (active) return active;
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.runAsync("INSERT INTO social_sessions (id, started_at, rate_minor_per_minute, deduct_points) VALUES (?, ?, ?, ?)", id, now, rateMinorPerMinute, deductPoints ? 1 : 0);
  return { id, started_at: now, ended_at: null, elapsed_seconds: 0, rate_minor_per_minute: rateMinorPerMinute, amount_minor: 0, deduct_points: deductPoints ? 1 : 0 };
}

/** Ends the running session and charges each full minute at the rate chosen when it started. */
export async function stopSession(now = new Date()): Promise<{ elapsedSeconds: number; amountMinor: number; deducted: boolean } | null> {
  const db = getSQLiteDatabase();
  let result: { elapsedSeconds: number; amountMinor: number; deducted: boolean } | null = null;
  await db.withTransactionAsync(async () => {
    const session = await db.getFirstAsync<SocialSession>("SELECT id, started_at, ended_at, elapsed_seconds, rate_minor_per_minute, amount_minor, deduct_points FROM social_sessions WHERE ended_at IS NULL LIMIT 1");
    if (!session) return;
    const elapsedSeconds = elapsedSecondsBetween(session.started_at, now);
    const amountMinor = sessionChargeMinor(elapsedSeconds, session.rate_minor_per_minute);
    let transactionId: string | null = null;
    if (session.deduct_points && amountMinor > 0) {
      transactionId = await insertLedgerEntry(db, { type: "social_deduction", signedAmountMinor: -amountMinor, sourceType: "social_session", sourceId: session.id, idempotencyKey: `social:${session.id}:charge`, description: `Social media · ${formatDuration(elapsedSeconds)}`, createdAt: now.toISOString() });
    }
    await db.runAsync("UPDATE social_sessions SET ended_at = ?, elapsed_seconds = ?, amount_minor = ?, point_transaction_id = ? WHERE id = ?", now.toISOString(), elapsedSeconds, amountMinor, transactionId, session.id);
    result = { elapsedSeconds, amountMinor, deducted: Boolean(transactionId) };
  });
  return result;
}

/** Seconds recorded for sessions started on a local date, including the running one. */
export async function socialSecondsForDate(date: string, now = new Date()): Promise<number> {
  const { startIso, endIso } = localDayBounds(date);
  const rows = await getSQLiteDatabase().getAllAsync<{ started_at: string; ended_at: string | null; elapsed_seconds: number }>(
    "SELECT started_at, ended_at, elapsed_seconds FROM social_sessions WHERE started_at >= ? AND started_at < ?", startIso, endIso,
  );
  return rows.reduce((sum, row) => sum + (row.ended_at ? row.elapsed_seconds : elapsedSecondsBetween(row.started_at, now)), 0);
}
