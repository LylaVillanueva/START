import * as SecureStore from "expo-secure-store";
import { isLockRecord, type LockRecord } from "./lock-types";

const KEY = "start.app-lock.v1";

export async function readLockRecord(): Promise<LockRecord | null> {
  const value = await SecureStore.getItemAsync(KEY);
  if (value === null) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(value); } catch { throw new Error("START's app lock settings are damaged. Your saved records are still on this device."); }
  if (!isLockRecord(parsed)) throw new Error("START's app lock settings are unsupported. Your saved records are still on this device.");
  return parsed;
}

export async function writeLockRecord(record: LockRecord): Promise<void> { await SecureStore.setItemAsync(KEY, JSON.stringify(record)); }
export async function removeLockRecord(): Promise<void> { await SecureStore.deleteItemAsync(KEY); }
