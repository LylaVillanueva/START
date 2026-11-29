import { randomBytes } from "node:crypto";
import { expect, test } from "./fixtures";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";

const encoder = new TextEncoder();
const toBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const recoveryCode = "A1A1".repeat(10).match(/.{1,4}/g)!.join("-");

async function fakeLockRecord() {
  const pinSalt = randomBytes(16);
  const recoverySalt = randomBytes(16);
  const pinVerifier = pbkdf2(sha256, encoder.encode("135790"), pinSalt, { c: 600_000, dkLen: 32 });
  const recoveryVerifier = pbkdf2(sha256, encoder.encode(recoveryCode.replace(/-/g, "")), recoverySalt, { c: 600_000, dkLen: 32 });
  return {
    version: 1,
    pinSalt: toBase64(pinSalt), pinVerifier: toBase64(pinVerifier),
    recoverySalt: toBase64(recoverySalt), recoveryVerifier: toBase64(recoveryVerifier),
    failedAttempts: 4, blockedUntil: 0, inactivityMinutes: 5, lockWhenBackgrounded: true,
  };
}

test("locked feedback, recovery, delayed attempts, and cross-tab locking work", async ({ page, context }) => {
  const record = await fakeLockRecord();
  await context.addInitScript(({ storageKey, lockRecord }) => {
    if (location.hostname === "127.0.0.1" && !localStorage.getItem("__start-browser-test-lock-seeded")) {
      localStorage.setItem("__start-browser-test-lock-seeded", "1");
      localStorage.setItem(storageKey, JSON.stringify(lockRecord));
    }
  }, { storageKey: "start.app-lock.v1", lockRecord: record });

  const peer = await context.newPage();
  await page.goto("/");
  await expect(page.getByText("START is locked")).toBeVisible();
  await peer.goto("/");
  await expect(peer.getByText("START is already open in another tab")).toBeVisible();
  await expect(page.getByText("START couldn't open your data")).toHaveCount(0);

  await page.getByRole("textbox", { name: "PIN" }).fill("000000");
  await page.getByRole("button", { name: "Unlock START" }).click();
  await expect(page.getByText("Please wait")).toBeVisible();
  await expect(page.getByText("Try again in 30 seconds.")).toBeVisible();

  await page.getByRole("button", { name: "Forgot PIN? Use recovery code" }).click();
  await page.getByLabel("Recovery code").fill("BAD-CODE");
  await page.getByRole("textbox", { name: "New PIN", exact: true }).fill("246810");
  await page.getByLabel("Confirm new PIN").fill("246810");
  await page.getByRole("button", { name: "Reset PIN" }).click();
  await expect(page.getByText("Couldn't reset PIN")).toBeVisible();
  await expect(page.getByText(/40-character recovery code/)).toBeVisible();

  await page.getByLabel("Recovery code").fill(recoveryCode);
  await page.getByRole("button", { name: "Reset PIN" }).click();
  await expect(page.getByText("PIN reset").first()).toBeVisible();
  await page.getByRole("button", { name: "Continue to START" }).click();
  await expect(page.getByText("START is locked")).toHaveCount(0);

  await page.close();
  await peer.reload();
  await expect(peer.getByText("START is locked")).toBeVisible();
  await peer.getByRole("textbox", { name: "PIN" }).fill("246810");
  await peer.getByRole("button", { name: "Unlock START" }).click();
  await expect(peer.getByText("START is locked")).toHaveCount(0);
});
