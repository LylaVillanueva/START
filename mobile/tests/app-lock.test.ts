let mockLockRecord: import("../src/features/app-lock/lock-types").LockRecord | null = null;
jest.mock("../src/features/app-lock/lock-storage", () => ({
  readLockRecord: jest.fn(async () => mockLockRecord),
  writeLockRecord: jest.fn(async (record) => { mockLockRecord = record; }),
  removeLockRecord: jest.fn(async () => { mockLockRecord = null; }),
}));

import { createAppLock, resetAppLockWithRecoveryCode, verifyAppLockPin } from "../src/features/app-lock/lock-service";

describe("optional app lock verifier", () => {
  beforeEach(() => { mockLockRecord = null; });

  it("stores only salted verifiers, accepts the correct PIN and preserves data on failures", async () => {
    const { record, recoveryCode } = await createAppLock("246810");
    expect(record).not.toHaveProperty("pin");
    expect(record).not.toHaveProperty("recoveryCode");
    expect(record.pinSalt).not.toBe(record.pinVerifier);
    expect(recoveryCode).toMatch(/^[0-9A-F]{4}(?:-[0-9A-F]{4}){9}$/);
    const wrong = await verifyAppLockPin("000000");
    expect(wrong).toMatchObject({ ok: false, waitSeconds: 0 });
    expect(mockLockRecord?.failedAttempts).toBe(1);
    const right = await verifyAppLockPin("246810");
    expect(right).toMatchObject({ ok: true });
    expect(mockLockRecord?.failedAttempts).toBe(0);
  });

  it("adds a delay after repeated attempts and can reset the PIN with the recovery code", async () => {
    const { recoveryCode, record } = await createAppLock("135790");
    mockLockRecord = { ...record, failedAttempts: 4 };
    expect(await verifyAppLockPin("000000", 10_000)).toMatchObject({ ok: false, waitSeconds: 30 });
    expect(await verifyAppLockPin("000000", 11_000)).toMatchObject({ ok: false, waitSeconds: 29 });
    const reset = await resetAppLockWithRecoveryCode(recoveryCode, "864209");
    expect(reset.recoveryCode).not.toBe(recoveryCode);
    expect(await verifyAppLockPin("864209")).toMatchObject({ ok: true });
  });
});
