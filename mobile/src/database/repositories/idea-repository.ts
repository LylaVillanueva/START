import * as Crypto from "expo-crypto";
import { getSQLiteDatabase } from "../client";
import { insertLedgerEntry } from "./ledger";
import { syncEarnedTrophies } from "./trophy-repository";
import { IDEA_REWARD_MINOR, bonusesLeft, nextRewardSlot } from "../../features/ideas/idea-rules";
import type { TrophyDefinition } from "../../features/trophies/trophy-engine";
import { localDateKey } from "../../lib/dates";

export type IdeaRecord = { id: string; title: string; notes: string; created_at: string; updated_at: string; awarded_minor: number; photo_uri: string | null; attachment_id: string | null };
export type IdeaInput = { title: string; notes: string };
export type PhotoInput = { id: string; localUri: string; mimeType: string };

const SELECT_IDEA = `SELECT i.id, i.title, i.notes, i.created_at, i.updated_at, i.awarded_minor,
  (SELECT local_uri FROM idea_attachments a WHERE a.idea_id = i.id ORDER BY a.created_at LIMIT 1) AS photo_uri,
  (SELECT id FROM idea_attachments a WHERE a.idea_id = i.id ORDER BY a.created_at LIMIT 1) AS attachment_id
  FROM ideas i`;

export async function listIdeas(search = ""): Promise<IdeaRecord[]> {
  const term = search.trim();
  if (!term) return getSQLiteDatabase().getAllAsync<IdeaRecord>(`${SELECT_IDEA} ORDER BY i.created_at DESC`);
  const like = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return getSQLiteDatabase().getAllAsync<IdeaRecord>(`${SELECT_IDEA} WHERE i.title LIKE ? ESCAPE '\\' OR i.notes LIKE ? ESCAPE '\\' ORDER BY i.created_at DESC`, like, like);
}

export async function getIdea(id: string): Promise<IdeaRecord | null> {
  return getSQLiteDatabase().getFirstAsync<IdeaRecord>(`${SELECT_IDEA} WHERE i.id = ?`, id);
}

export async function ideaBonusesLeftToday(): Promise<number> {
  const row = await getSQLiteDatabase().getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM daily_reward_claims WHERE local_date = ?", localDateKey());
  return bonusesLeft(row?.n ?? 0);
}

/** Saves an idea. The first three ideas each local day earn 5 points. */
export async function createIdea(input: IdeaInput, photo: PhotoInput | null, id = Crypto.randomUUID()): Promise<{ id: string; awardedMinor: number; unlocked: TrophyDefinition[] }> {
  const db = getSQLiteDatabase();
  const now = new Date().toISOString();
  const today = localDateKey();
  let awardedMinor = 0;
  let unlocked: TrophyDefinition[] = [];
  await db.withTransactionAsync(async () => {
    const claims = await db.getAllAsync<{ slot: number }>("SELECT slot FROM daily_reward_claims WHERE local_date = ?", today);
    const slot = nextRewardSlot(claims.map((claim) => claim.slot));
    await db.runAsync("INSERT INTO ideas (id, title, notes, created_at, updated_at, reward_eligible, awarded_minor) VALUES (?, ?, ?, ?, ?, ?, 0)", id, input.title.trim(), input.notes.trim(), now, now, slot ? 1 : 0);
    if (photo) await db.runAsync("INSERT INTO idea_attachments (id, idea_id, local_uri, mime_type, created_at) VALUES (?, ?, ?, ?, ?)", photo.id, id, photo.localUri, photo.mimeType, now);
    if (slot) {
      const transactionId = await insertLedgerEntry(db, { type: "idea_reward", signedAmountMinor: IDEA_REWARD_MINOR, sourceType: "idea", sourceId: id, idempotencyKey: `idea:${id}:reward`, description: `Idea: ${input.title.trim()}`, createdAt: now });
      if (transactionId) {
        await db.runAsync("INSERT INTO daily_reward_claims (local_date, slot, idea_id, point_transaction_id, claimed_at) VALUES (?, ?, ?, ?, ?)", today, slot, id, transactionId, now);
        await db.runAsync("UPDATE ideas SET awarded_minor = ? WHERE id = ?", IDEA_REWARD_MINOR, id);
        awardedMinor = IDEA_REWARD_MINOR;
        unlocked = await syncEarnedTrophies(db);
      }
    }
  });
  return { id, awardedMinor, unlocked };
}

/**
 * Updates text and optionally replaces the photo. Returns the previous photo URI when it was
 * replaced or removed, so the caller can delete the file after the database write succeeds.
 */
export async function updateIdea(id: string, input: IdeaInput, photo: PhotoInput | null | undefined): Promise<string | null> {
  const db = getSQLiteDatabase();
  const now = new Date().toISOString();
  let oldUri: string | null = null;
  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<{ id: string }>("SELECT id FROM ideas WHERE id = ?", id);
    if (!existing) throw new Error("This idea no longer exists.");
    await db.runAsync("UPDATE ideas SET title = ?, notes = ?, updated_at = ? WHERE id = ?", input.title.trim(), input.notes.trim(), now, id);
    if (photo !== undefined) {
      const old = await db.getFirstAsync<{ local_uri: string }>("SELECT local_uri FROM idea_attachments WHERE idea_id = ? ORDER BY created_at LIMIT 1", id);
      if (old && old.local_uri !== photo?.localUri) {
        oldUri = old.local_uri;
        await db.runAsync("DELETE FROM idea_attachments WHERE idea_id = ?", id);
      }
      if (photo && old?.local_uri !== photo.localUri) await db.runAsync("INSERT INTO idea_attachments (id, idea_id, local_uri, mime_type, created_at) VALUES (?, ?, ?, ?, ?)", photo.id, id, photo.localUri, photo.mimeType, now);
    }
  });
  return oldUri;
}

/** Removing an idea that earned a bonus takes the bonus back and frees that day's slot. Returns photo URIs to delete. */
export async function deleteIdea(id: string): Promise<string[]> {
  const db = getSQLiteDatabase();
  let uris: string[] = [];
  await db.withTransactionAsync(async () => {
    const idea = await db.getFirstAsync<{ title: string; awarded_minor: number }>("SELECT title, awarded_minor FROM ideas WHERE id = ?", id);
    if (!idea) return;
    uris = (await db.getAllAsync<{ local_uri: string }>("SELECT local_uri FROM idea_attachments WHERE idea_id = ?", id)).map((row) => row.local_uri);
    const claim = await db.getFirstAsync<{ point_transaction_id: string }>("SELECT point_transaction_id FROM daily_reward_claims WHERE idea_id = ?", id);
    if (claim && idea.awarded_minor > 0) {
      await insertLedgerEntry(db, { type: "idea_reversal", signedAmountMinor: -idea.awarded_minor, sourceType: "idea", sourceId: id, idempotencyKey: `idea:${id}:reversal`, description: `Idea removed: ${idea.title}` });
    }
    await db.runAsync("DELETE FROM daily_reward_claims WHERE idea_id = ?", id);
    await db.runAsync("DELETE FROM ideas WHERE id = ?", id);
  });
  return uris;
}

export async function ideaCount(): Promise<number> {
  const row = await getSQLiteDatabase().getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM ideas");
  return row?.n ?? 0;
}
