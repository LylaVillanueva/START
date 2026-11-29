let mockLockRecord: import("../src/features/app-lock/lock-types").LockRecord | null = null;
jest.mock("../src/features/app-lock/lock-storage", () => ({
  readLockRecord: jest.fn(async () => mockLockRecord),
  writeLockRecord: jest.fn(async (record) => { mockLockRecord = record; }),
  removeLockRecord: jest.fn(async () => { mockLockRecord = null; }),
}));
// Keep service-state tests fast and deterministic. The real 600,000-iteration
// PBKDF2 is exercised by encrypted-backup tests and Expo Crypto integration.
jest.mock("@noble/hashes/pbkdf2.js", () => ({
  pbkdf2Async: async (_hash: unknown, secret: Uint8Array, salt: Uint8Array, options: { c: number; dkLen: number }) => {
    const nodeCrypto = require("node:crypto");
    const result = nodeCrypto.createHash("sha256").update(secret).update(salt).update(String(options.c)).digest();
    return new Uint8Array(result.subarray(0, options.dkLen));
  },
}));
jest.mock("expo-crypto", () => {
  let next = 0;
  const bytes = (size: number) => Uint8Array.from({ length: size }, () => (next++ & 0xff));
  return { getRandomBytes: bytes, getRandomBytesAsync: async (size: number) => bytes(size) };
});

import { activateAppLock, changeAppLockPin, createAppLock, resetAppLockWithRecoveryCode, verifyAppLockPin } from "../src/features/app-lock/lock-service";

describe("optional app lock verifier", () => {
  beforeEach(() => { mockLockRecord = null; });

  it("stores only salted verifiers, accepts the correct PIN and preserves data on failures", async () => {
    const { record, recoveryCode } = await createAppLock("246810");
    expect(mockLockRecord).toBeNull(); // A lock is not enabled before the recovery code is shown and acknowledged.
    expect(record).not.toHaveProperty("pin");
    expect(record).not.toHaveProperty("recoveryCode");
    expect(record.pinSalt).not.toBe(record.pinVerifier);
    expect(recoveryCode).toMatch(/^[0-9A-F]{4}(?:-[0-9A-F]{4}){9}$/);
    await activateAppLock(record);
    const wrong = await verifyAppLockPin("000000");
    expect(wrong).toMatchObject({ ok: false, waitSeconds: 0 });
    expect(mockLockRecord?.failedAttempts).toBe(1);
    const right = await verifyAppLockPin("246810");
    expect(right).toMatchObject({ ok: true });
    expect(mockLockRecord?.failedAttempts).toBe(0);
  });

  it("adds a delay after repeated attempts and can reset the PIN with the recovery code", async () => {
    const { recoveryCode, record } = await createAppLock("135790");
    await activateAppLock(record);
    mockLockRecord = { ...record, failedAttempts: 4 };
    expect(await verifyAppLockPin("000000", 10_000)).toMatchObject({ ok: false, waitSeconds: 30 });
    expect(await verifyAppLockPin("000000", 11_000)).toMatchObject({ ok: false, waitSeconds: 29 });
    const reset = await resetAppLockWithRecoveryCode(recoveryCode, "864209");
    expect(reset.pinSalt).not.toBe(record.pinSalt);
    expect(await verifyAppLockPin("864209")).toMatchObject({ ok: true });
    const changed = await changeAppLockPin("864209", "864210");
    expect(await verifyAppLockPin("864210")).toMatchObject({ ok: true });
    // PIN changes and recovery resets preserve the same saved recovery code.
    const resetAgain = await resetAppLockWithRecoveryCode(recoveryCode, "864211");
    expect(resetAgain.pinVerifier).not.toBe(changed.pinVerifier);
    expect(await verifyAppLockPin("864211")).toMatchObject({ ok: true });
  });

  it("serializes simultaneous failures so attempt counts cannot be lost", async () => {
    const { record } = await createAppLock("246802");
    await activateAppLock(record);
    await Promise.all([verifyAppLockPin("000000", 20_000), verifyAppLockPin("000001", 20_000)]);
    expect(mockLockRecord?.failedAttempts).toBe(2);
  });
});
