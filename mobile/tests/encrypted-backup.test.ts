import { BACKUP_FORMAT, BACKUP_TABLES, type BackupFile } from "../src/features/backup/backup-format";
import { BACKUP_CIPHER, BACKUP_KDF, BACKUP_KDF_ITERATIONS, decryptBackup, encryptBackup, inspectBackupFile } from "../src/features/backup/encrypted-backup";

// jest-expo does not register ExpoCryptoAES's native shared-object classes.
// Use Node's built-in WebCrypto in the test adapter so the real AES-GCM wire
// format and authenticated-data handling are still exercised.
jest.mock("expo-crypto", () => {
  const crypto = require("node:crypto").webcrypto;
  class MockSealed {
    nonce: Uint8Array;
    data: Uint8Array;
    constructor(iv: Uint8Array, data: Uint8Array) { this.nonce = iv; this.data = data; }
    static fromCombined(combined: Uint8Array) {
      return new MockSealed(combined.slice(0, 12), combined.slice(12));
    }
    async iv() { return this.nonce; }
    async combined() { return new Uint8Array([...this.nonce, ...this.data]); }
  }
  class MockKey {
    key: CryptoKey;
    constructor(key: CryptoKey) { this.key = key; }
    static async import(bytes: Uint8Array) {
      return new MockKey(await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]));
    }
  }
  return {
    getRandomBytesAsync: async (size: number) => crypto.getRandomValues(new Uint8Array(size)),
    AESEncryptionKey: MockKey,
    AESSealedData: MockSealed,
    aesEncryptAsync: async (plaintext: Uint8Array, key: MockKey, options: { nonce: { bytes: Uint8Array }; additionalData: Uint8Array }) => {
      const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv: options.nonce.bytes, additionalData: options.additionalData }, key.key, plaintext);
      return new MockSealed(options.nonce.bytes, new Uint8Array(sealed));
    },
    aesDecryptAsync: async (sealed: MockSealed, key: MockKey, options: { additionalData: Uint8Array }) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: sealed.nonce, additionalData: options.additionalData }, key.key, sealed.data)),
  };
});

function fixture(): BackupFile {
  return {
    format: BACKUP_FORMAT,
    formatVersion: 1,
    schemaVersion: 1,
    exportedAt: "2026-11-29T00:00:00.000Z",
    tables: Object.fromEntries(BACKUP_TABLES.map((table) => [table, []])) as unknown as BackupFile["tables"],
    photos: {},
  };
}

describe("password-protected backup format", () => {
  jest.setTimeout(30_000);
  it("encrypts and restores a versioned backup with the confirmed password", async () => {
    const backup = fixture();
    const envelope = await encryptBackup(backup, "fictional strong password", 1);
    expect(envelope).toMatchObject({ format: "start-encrypted-backup", formatVersion: 1, cipher: BACKUP_CIPHER, kdf: BACKUP_KDF, iterations: BACKUP_KDF_ITERATIONS });
    expect(envelope.salt).not.toBe(envelope.nonce);
    expect(inspectBackupFile(envelope, 1)).toMatchObject({ kind: "encrypted" });
    const restored = await decryptBackup(envelope, "fictional strong password", 1);
    expect(restored).toMatchObject({ ok: true, backup: { tables: backup.tables } });
  });

  it("rejects a wrong password and modified authenticated ciphertext", async () => {
    const envelope = await encryptBackup(fixture(), "fictional strong password", 1);
    const wrong = await decryptBackup(envelope, "another fictional password", 1);
    expect(wrong).toMatchObject({ ok: false, reason: expect.stringContaining("password") });
    const damaged = { ...envelope, ciphertext: `${envelope.ciphertext[0] === "A" ? "B" : "A"}${envelope.ciphertext.slice(1)}` };
    expect(await decryptBackup(damaged, "fictional strong password", 1)).toMatchObject({ ok: false });
  });

  it("retains compatibility with validated unencrypted JSON backups", () => {
    const selection = inspectBackupFile(fixture(), 1);
    expect(selection).toMatchObject({ kind: "plain", check: { ok: true, counts: { tasks: 0 } } });
  });

  it("rejects tampered encryption parameters before deriving a key", async () => {
    const envelope = await encryptBackup(fixture(), "fictional strong password", 1);
    expect(await decryptBackup({ ...envelope, iterations: 1 }, "fictional strong password", 1)).toMatchObject({ ok: false, reason: expect.stringContaining("settings") });
  });
});
