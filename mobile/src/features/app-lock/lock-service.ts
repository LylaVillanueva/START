import * as Crypto from "expo-crypto";
import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import { readLockRecord, removeLockRecord, writeLockRecord } from "./lock-storage";
import { isLockRecord, type InactivityMinutes, type LockRecord } from "./lock-types";

export const PIN_MIN_LENGTH = 6;
export const PIN_MAX_LENGTH = 12;
const ITERATIONS = 600_000;
const encoder = new TextEncoder();
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function toBase64(bytes: Uint8Array): string {
  let output = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]; const hasB = i + 1 < bytes.length; const hasC = i + 2 < bytes.length;
    const b = hasB ? bytes[i + 1] : 0; const c = hasC ? bytes[i + 2] : 0;
    output += alphabet[a >> 2] + alphabet[((a & 3) << 4) | (b >> 4)] + (hasB ? alphabet[((b & 15) << 2) | (c >> 6)] : "=") + (hasC ? alphabet[c & 63] : "=");
  }
  return output;
}

function fromBase64(value: string): Uint8Array {
  const binary = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  const output = new Uint8Array((value.length / 4) * 3 - binary);
  let buffer = 0; let bits = 0; let offset = 0;
  for (const character of value.slice(0, value.length - binary)) {
    buffer = (buffer << 6) | alphabet.indexOf(character); bits += 6;
    if (bits >= 8) { bits -= 8; output[offset++] = (buffer >> bits) & 0xff; }
  }
  return output;
}

async function verifier(secret: string, salt: Uint8Array): Promise<Uint8Array> {
  return pbkdf2Async(sha256, encoder.encode(secret.normalize("NFC")), salt, { c: ITERATIONS, dkLen: 32, asyncTick: 8 });
}

function matches(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left[i] ^ right[i];
  return difference === 0;
}

function validatePin(pin: string): void {
  if (!/^\d{6,12}$/.test(pin)) throw new Error("Use a PIN with 6 to 12 numbers.");
}

function recoveryCode(): string {
  const bytes = Crypto.getRandomBytes(20);
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("").toUpperCase();
  return hex.match(/.{1,4}/g)!.join("-");
}

async function buildRecord(pin: string, recovery: string, previous?: LockRecord): Promise<LockRecord> {
  validatePin(pin);
  const pinSalt = await Crypto.getRandomBytesAsync(16);
  const recoverySalt = await Crypto.getRandomBytesAsync(16);
  const pinVerifier = await verifier(pin, pinSalt);
  const recoveryVerifier = await verifier(recovery.replace(/-/g, "").toUpperCase(), recoverySalt);
  try {
    return {
      version: 1,
      pinSalt: toBase64(pinSalt),
      pinVerifier: toBase64(pinVerifier),
      recoverySalt: toBase64(recoverySalt),
      recoveryVerifier: toBase64(recoveryVerifier),
      failedAttempts: 0,
      blockedUntil: 0,
      inactivityMinutes: previous?.inactivityMinutes ?? 5,
      lockWhenBackgrounded: previous?.lockWhenBackgrounded ?? true,
    };
  } finally { pinVerifier.fill(0); recoveryVerifier.fill(0); }
}

export async function createAppLock(pin: string): Promise<{ record: LockRecord; recoveryCode: string }> {
  const code = recoveryCode();
  const record = await buildRecord(pin, code);
  await writeLockRecord(record);
  return { record, recoveryCode: code };
}

export async function changeAppLockPin(pin: string): Promise<{ record: LockRecord; recoveryCode: string }> {
  const current = await readLockRecord();
  if (!current) throw new Error("Set up an app lock first.");
  const code = recoveryCode();
  const record = await buildRecord(pin, code, current);
  await writeLockRecord(record);
  return { record, recoveryCode: code };
}

export async function verifyAppLockPin(pin: string, now = Date.now()): Promise<{ ok: true; record: LockRecord } | { ok: false; waitSeconds: number }> {
  const record = await readLockRecord();
  if (!record) throw new Error("An app lock has not been set up.");
  if (record.blockedUntil > now) return { ok: false, waitSeconds: Math.ceil((record.blockedUntil - now) / 1000) };
  validatePin(pin);
  const expected = fromBase64(record.pinVerifier);
  const actual = await verifier(pin, fromBase64(record.pinSalt));
  const ok = matches(actual, expected);
  actual.fill(0);
  expected.fill(0);
  if (ok) {
    const updated = { ...record, failedAttempts: 0, blockedUntil: 0 };
    await writeLockRecord(updated);
    return { ok: true, record: updated };
  }
  const failedAttempts = Math.min(10_000, record.failedAttempts + 1);
  const waitSeconds = failedAttempts < 5 ? 0 : Math.min(15 * 60, 30 * 2 ** Math.min(5, failedAttempts - 5));
  const blockedUntil = waitSeconds ? now + waitSeconds * 1000 : 0;
  await writeLockRecord({ ...record, failedAttempts, blockedUntil });
  return { ok: false, waitSeconds };
}

export async function resetAppLockWithRecoveryCode(codeInput: string, newPin: string): Promise<{ record: LockRecord; recoveryCode: string }> {
  const current = await readLockRecord();
  if (!current) throw new Error("An app lock has not been set up.");
  const code = codeInput.replace(/-/g, "").replace(/\s/g, "").toUpperCase();
  if (!/^[0-9A-F]{40}$/.test(code)) throw new Error("Enter the 40-character recovery code from when you set up the lock.");
  const expected = fromBase64(current.recoveryVerifier);
  const actual = await verifier(code, fromBase64(current.recoverySalt));
  const valid = matches(actual, expected);
  actual.fill(0); expected.fill(0);
  if (!valid) throw new Error("That recovery code doesn't match. Your PIN and records haven't changed.");
  const nextCode = recoveryCode();
  const record = await buildRecord(newPin, nextCode, current);
  await writeLockRecord(record);
  return { record, recoveryCode: nextCode };
}

export async function setAppLockPreferences(inactivityMinutes: InactivityMinutes, lockWhenBackgrounded: boolean): Promise<LockRecord> {
  const current = await readLockRecord();
  if (!current || !isLockRecord(current)) throw new Error("An app lock has not been set up.");
  const updated = { ...current, inactivityMinutes, lockWhenBackgrounded };
  await writeLockRecord(updated);
  return updated;
}

export async function disableAppLock(pin: string): Promise<void> {
  const result = await verifyAppLockPin(pin);
  if (!result.ok) throw new Error(result.waitSeconds ? `Try again in ${result.waitSeconds} seconds.` : "That PIN is incorrect.");
  await removeLockRecord();
}

export type { InactivityMinutes, LockRecord } from "./lock-types";
