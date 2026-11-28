/**
 * On iOS, expo-file-system's document pickers reject with
 * FilePickingCancelledException (code ERR_FILE_PICKING_CANCELLED) when the person
 * cancels, instead of resolving with `canceled: true`. Treat that as a quiet cancel,
 * and let every other error surface to the person.
 */
export function isPickerCancellation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (code === "ERR_FILE_PICKING_CANCELLED") return true;
  return typeof message === "string" && /picking was cancell?ed/i.test(message);
}
