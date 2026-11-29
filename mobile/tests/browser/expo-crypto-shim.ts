// The browser harness loads Expo Crypto's own AES wrapper and web module.
// Only the Expo module registry is replaced so the shipped web implementation
// can run outside a full Expo app.
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from "../../node_modules/expo-crypto/build/aes/index.js";

export { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync };
export async function getRandomBytesAsync(size: number): Promise<Uint8Array> {
  return crypto.getRandomValues(new Uint8Array(size));
}
export function getRandomBytes(size: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(size));
}
