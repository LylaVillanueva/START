// Exercise the Expo Crypto SDK's shipped browser AES-GCM implementation,
// rather than the WebCrypto adapter used by encrypted-backup.test.ts.
jest.mock("expo", () => ({
  registerWebModule: (Module: new () => object) => new Module(),
  NativeModule: class {},
  CodedError: class extends Error {},
}));

import ExpoCryptoAES from "../node_modules/expo-crypto/build/aes/ExpoCryptoAES.web";

describe("Expo Crypto's actual web AES-GCM module", () => {
  it("imports a derived key, authenticates the envelope header and rejects tampering", async () => {
    const keyBytes = crypto.getRandomValues(new Uint8Array(32));
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode('{"fictional":"backup"}');
    const header = new TextEncoder().encode('{"format":"START-test-v1"}');
    const key = await ExpoCryptoAES.EncryptionKey.import(keyBytes);
    const sealed = await ExpoCryptoAES.encryptAsync(plaintext, key, { nonce, additionalData: header });
    const combined = await sealed.combined();
    const parsed = ExpoCryptoAES.SealedData.fromCombined(combined, { ivLength: 12, tagLength: 16 });
    expect(await parsed.iv()).toEqual(nonce);
    expect(await ExpoCryptoAES.decryptAsync(parsed, key, { additionalData: header })).toEqual(plaintext);

    const changedHeader = new TextEncoder().encode('{"format":"START-test-v2"}');
    await expect(ExpoCryptoAES.decryptAsync(parsed, key, { additionalData: changedHeader })).rejects.toThrow();
  });
});
