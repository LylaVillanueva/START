import { getSQLiteDatabase } from "../client";

export const SETTINGS = {
  onboardingCompleted: "onboarding_completed",
  hapticsEnabled: "haptics_enabled",
  socialRateMinor: "social_rate_minor",
  socialDeductPoints: "social_deduct_points",
  lastCategoryId: "last_category_id",
  lastPaymentMethodId: "last_payment_method_id",
  profilePhotoUri: "profile_photo_uri",
  lastBackupAt: "last_backup_at",
} as const;

export async function getSetting(key: string, fallback: string): Promise<string> {
  const row = await getSQLiteDatabase().getFirstAsync<{ value: string }>("SELECT value FROM app_settings WHERE key = ?", key);
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await getSQLiteDatabase().runAsync(
    "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    key, value, new Date().toISOString(),
  );
}

export async function getBooleanSetting(key: string, fallback: boolean): Promise<boolean> {
  return (await getSetting(key, fallback ? "1" : "0")) === "1";
}

export async function setBooleanSetting(key: string, value: boolean): Promise<void> {
  await setSetting(key, value ? "1" : "0");
}

export async function getProfile(): Promise<{ displayName: string; createdAt: string }> {
  const row = await getSQLiteDatabase().getFirstAsync<{ display_name: string; created_at: string }>("SELECT display_name, created_at FROM user_profile WHERE id = 1");
  return { displayName: row?.display_name ?? "", createdAt: row?.created_at ?? new Date().toISOString() };
}

export async function setDisplayName(name: string): Promise<void> {
  const trimmed = name.trim().slice(0, 40);
  await getSQLiteDatabase().runAsync("UPDATE user_profile SET display_name = ?, updated_at = ? WHERE id = 1", trimmed, new Date().toISOString());
}
