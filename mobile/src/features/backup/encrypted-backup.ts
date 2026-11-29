import * as Crypto from "expo-crypto";
import { pbkdf2Async } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { MAX_BACKUP_BYTES, validateBackup, type BackupCheck, type BackupFile } from "./backup-format";

export const ENCRYPTED_BACKUP_FORMAT = "start-encrypted-backup";
export const ENCRYPTED_BACKUP_VERSION = 1;
export const BACKUP_KDF = "PBKDF2-HMAC-SHA-256";
export const BACKUP_KDF_ITERATIONS = 600_000;
export const BACKUP_CIPHER = "AES-256-GCM";
export const MAX_ENCRYPTED_BACKUP_BYTES = Math.ceil(MAX_BACKUP_BYTES * 4 / 3) + 2_048;

export type EncryptedBackupEnvelope = {
  format: typeof ENCRYPTED_BACKUP_FORMAT;
  formatVersion: typeof ENCRYPTED_BACKUP_VERSION;
  cipher: typeof BACKUP_CIPHER;
  kdf: typeof BACKUP_KDF;
  iterations: typeof BACKUP_KDF_ITERATIONS;
  salt: string;
  nonce: string;
  ciphertext: string;
};

export type BackupSelection =
  | { kind: "plain"; check: BackupCheck }
  | { kind: "encrypted"; envelope: EncryptedBackupEnvelope }
  | { kind: "invalid"; reason: string };

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

function toBase64(bytes: Uint8Array): string {
  let output = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const hasB = i + 1 < bytes.length;
    const hasC = i + 2 < bytes.length;
    const b = hasB ? bytes[i + 1] : 0;
    const c = hasC ? bytes[i + 2] : 0;
    output += alphabet[a >> 2] + alphabet[((a & 3) << 4) | (b >> 4)] + (hasB ? alphabet[((b & 15) << 2) | (c >> 6)] : "=") + (hasC ? alphabet[c & 63] : "=");
  }
  return output;
}

function fromBase64(value: unknown, expectedLength?: number, maximumLength = MAX_ENCRYPTED_BACKUP_BYTES): Uint8Array | null {
  if (typeof value !== "string" || value.length === 0 || value.length > Math.ceil(maximumLength / 3) * 4 + 4 || value.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) return null;
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  const length = (value.length / 4) * 3 - padding;
  if (length > maximumLength || expectedLength !== undefined && length !== expectedLength) return null;
  const output = new Uint8Array(length);
  let buffer = 0;
  let bits = 0;
  let offset = 0;
  for (const character of value.slice(0, value.length - padding)) {
    buffer = (buffer << 6) | alphabet.indexOf(character);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      if (offset < output.length) output[offset++] = (buffer >> bits) & 0xff;
    }
  }
  if (offset !== length || toBase64(output) !== value) return null;
  return output;
}

function headerFor(envelope: Pick<EncryptedBackupEnvelope, "format" | "formatVersion" | "cipher" | "kdf" | "iterations" | "salt" | "nonce">): Uint8Array {
  return encoder.encode(JSON.stringify({
    format: envelope.format,
    formatVersion: envelope.formatVersion,
    cipher: envelope.cipher,
    kdf: envelope.kdf,
    iterations: envelope.iterations,
    salt: envelope.salt,
    nonce: envelope.nonce,
  }));
}

function isEnvelope(raw: unknown): raw is EncryptedBackupEnvelope {
  if (!isRecord(raw)) return false;
  const expectedKeys = ["format", "formatVersion", "cipher", "kdf", "iterations", "salt", "nonce", "ciphertext"];
  if (Object.keys(raw).length !== expectedKeys.length || Object.keys(raw).some((key) => !expectedKeys.includes(key))) return false;
  if (raw.format !== ENCRYPTED_BACKUP_FORMAT || raw.formatVersion !== ENCRYPTED_BACKUP_VERSION || raw.cipher !== BACKUP_CIPHER || raw.kdf !== BACKUP_KDF || raw.iterations !== BACKUP_KDF_ITERATIONS) return false;
  if (!fromBase64(raw.salt, 16, 16) || !fromBase64(raw.nonce, 12, 12)) return false;
  const ciphertext = fromBase64(raw.ciphertext, undefined, MAX_BACKUP_BYTES + 28);
  return !!ciphertext && ciphertext.length >= 28;
}

export function inspectBackupFile(raw: unknown, currentSchemaVersion: number): BackupSelection {
  if (isRecord(raw) && raw.format === ENCRYPTED_BACKUP_FORMAT) {
    if (!isEnvelope(raw)) return { kind: "invalid", reason: "This password-protected backup is damaged or uses unsupported encryption settings." };
    return { kind: "encrypted", envelope: raw };
  }
  return { kind: "plain", check: validateBackup(raw, currentSchemaVersion) };
}

async function derivePasswordKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const normalized = password.normalize("NFC");
  return pbkdf2Async(sha256, encoder.encode(normalized), salt, { c: BACKUP_KDF_ITERATIONS, dkLen: 32, asyncTick: 8 });
}

export async function encryptBackup(backup: BackupFile, password: string, currentSchemaVersion: number): Promise<EncryptedBackupEnvelope> {
  const check = validateBackup(backup, currentSchemaVersion);
  if (!check.ok) throw new Error(check.reason);
  const passwordBytes = encoder.encode(password.normalize("NFC"));
  if (passwordBytes.length < 12 || passwordBytes.length > 512) throw new Error("Use a backup password that is at least 12 characters long and no more than 512 UTF-8 bytes.");
  const plaintext = encoder.encode(JSON.stringify(backup));
  if (plaintext.length > MAX_BACKUP_BYTES) throw new Error("This backup is larger than START can safely encrypt (50 MB maximum). Remove a few photos and try again.");

  const salt = await Crypto.getRandomBytesAsync(16);
  const nonce = await Crypto.getRandomBytesAsync(12);
  const envelope: EncryptedBackupEnvelope = {
    format: ENCRYPTED_BACKUP_FORMAT,
    formatVersion: ENCRYPTED_BACKUP_VERSION,
    cipher: BACKUP_CIPHER,
    kdf: BACKUP_KDF,
    iterations: BACKUP_KDF_ITERATIONS,
    salt: toBase64(salt),
    nonce: toBase64(nonce),
    ciphertext: "",
  };
  const keyBytes = await derivePasswordKey(password, salt);
  try {
    const key = await Crypto.AESEncryptionKey.import(keyBytes);
    const sealed = await Crypto.aesEncryptAsync(plaintext, key, { nonce: { bytes: nonce }, additionalData: headerFor(envelope) });
    envelope.ciphertext = toBase64(await sealed.combined());
  } finally {
    keyBytes.fill(0);
    plaintext.fill(0);
  }
  if (encoder.encode(JSON.stringify(envelope)).length > MAX_ENCRYPTED_BACKUP_BYTES) throw new Error("This encrypted backup is too large to save safely.");
  return envelope;
}

export async function decryptBackup(raw: unknown, password: string, currentSchemaVersion: number): Promise<BackupCheck> {
  if (!isEnvelope(raw)) return { ok: false, reason: "This password-protected backup is damaged or uses unsupported encryption settings." };
  const passwordBytes = encoder.encode(password.normalize("NFC"));
  if (passwordBytes.length === 0 || passwordBytes.length > 512) return { ok: false, reason: "Enter the password used when this backup was saved." };

  const salt = fromBase64(raw.salt, 16, 16)!;
  const nonce = fromBase64(raw.nonce, 12, 12)!;
  const combined = fromBase64(raw.ciphertext, undefined, MAX_BACKUP_BYTES + 28)!;
  const keyBytes = await derivePasswordKey(password, salt);
  let plaintext: Uint8Array | undefined;
  try {
    const key = await Crypto.AESEncryptionKey.import(keyBytes);
    const sealed = Crypto.AESSealedData.fromCombined(combined, { ivLength: 12, tagLength: 16 });
    const iv = await sealed.iv();
    if (iv.length !== nonce.length || iv.some((value, index) => value !== nonce[index])) return { ok: false, reason: "This backup's password is incorrect or its contents have changed." };
    plaintext = await Crypto.aesDecryptAsync(sealed, key, { additionalData: headerFor(raw) }) as Uint8Array;
    if (plaintext.length > MAX_BACKUP_BYTES) return { ok: false, reason: "This backup is larger than START can safely restore." };
    const decoded = decoder.decode(plaintext);
    let parsed: unknown;
    try { parsed = JSON.parse(decoded); }
    catch { return { ok: false, reason: "This backup's password may be incorrect, or its contents are damaged." }; }
    return validateBackup(parsed, currentSchemaVersion);
  } catch {
    return { ok: false, reason: "This backup's password is incorrect or its contents are damaged." };
  } finally {
    keyBytes.fill(0);
    plaintext?.fill(0);
    combined.fill(0);
  }
}
