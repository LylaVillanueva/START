import { BACKUP_FORMAT, BACKUP_TABLES, type BackupFile } from "../../src/features/backup/backup-format";
import { decryptBackup, encryptBackup } from "../../src/features/backup/encrypted-backup";

function tableRows(): BackupFile["tables"] {
  return Object.fromEntries(BACKUP_TABLES.map((table) => [table, []])) as unknown as BackupFile["tables"];
}

function pngBase64(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10]);
  let binary = "";
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunk, bytes.length)));
  }
  return btoa(binary);
}

function fictionalBackup(): BackupFile {
  const tables = tableRows();
  const stamp = "2026-11-29T00:00:00.000Z";
  tables.tasks = Array.from({ length: 350 }, (_, index) => ({
    id: `fictional-task-${index}`,
    title: `Fictional task ${index}`,
    description: `Generated browser-test note ${index}. `.repeat(8),
    scheduled_date: "2026-11-29",
    scheduled_time: null,
    priority: index % 4,
    reward_minor: 15,
    completed_at: null,
    created_at: stamp,
    updated_at: stamp,
  }));
  tables.ideas = [{ id: "fictional-idea-1", title: "Fictional photo idea", notes: "Generated only for browser compatibility testing.", created_at: stamp, updated_at: stamp, reward_eligible: 1, awarded_minor: 1 }];
  tables.idea_attachments = [{ id: "fictional-attachment-1", idea_id: "fictional-idea-1", local_uri: "fixture://fictional-photo", mime_type: "image/png", created_at: stamp }];
  return {
    format: BACKUP_FORMAT,
    formatVersion: 1,
    schemaVersion: 1,
    exportedAt: stamp,
    tables,
    photos: { "fictional-attachment-1": pngBase64(1_500_000) },
  };
}

let currentStep = "setup";

async function verifyBrowserCrypto(): Promise<Record<string, unknown>> {
  if (!isSecureContext || !crossOriginIsolated || typeof SharedArrayBuffer === "undefined") {
    throw new Error("Browser preview lacks secure cross-origin isolation.");
  }

  const backup = fictionalBackup();
  currentStep = "encrypt Expo Crypto AES-GCM and derive backup key";
  const startEncrypt = performance.now();
  const encrypted = await encryptBackup(backup, "fictional-browser-test-password", 1);
  const encryptionMs = Math.round(performance.now() - startEncrypt);
  currentStep = "decrypt Expo Crypto AES-GCM backup";
  const startDecrypt = performance.now();
  const restored = await decryptBackup(encrypted, "fictional-browser-test-password", 1);
  const decryptionMs = Math.round(performance.now() - startDecrypt);
  if (!restored.ok) throw new Error(`Fictional backup failed to restore: ${restored.reason}`);
  if (restored.backup.tables.tasks.length !== 350 || restored.backup.photos["fictional-attachment-1"] !== backup.photos["fictional-attachment-1"]) {
    throw new Error("Encrypted backup did not preserve the fictional records and image.");
  }
  if (JSON.stringify(encrypted).includes("Generated browser-test note")) throw new Error("The encrypted envelope contains plaintext backup text.");

  currentStep = "write and read temporary OPFS file";
  let opfs = false;
  if (navigator.storage && "getDirectory" in navigator.storage) {
    currentStep = "open OPFS root directory";
    const root = await navigator.storage.getDirectory();
    const name = `start-fictional-security-${crypto.randomUUID()}.tmp`;
    currentStep = "create temporary OPFS file handle";
    const handle = await root.getFileHandle(name, { create: true });
    currentStep = "create temporary OPFS writable stream";
    const writer = await handle.createWritable();
    currentStep = "write temporary OPFS test bytes";
    await writer.write("fictional-only");
    currentStep = "close temporary OPFS writer";
    await writer.close();
    currentStep = "read temporary OPFS test bytes";
    opfs = (await (await handle.getFile()).text()) === "fictional-only";
    currentStep = "remove temporary OPFS file";
    await root.removeEntry(name);
  }

  const dbName = `start-fictional-security-${crypto.randomUUID()}`;
  currentStep = "write fictional photo to IndexedDB";
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const photoStore = database.transaction("photos", "readwrite").objectStore("photos");
  photoStore.put(new Blob([backup.photos["fictional-attachment-1"]], { type: "image/png" }), "fictional-attachment-1");
  await new Promise<void>((resolve, reject) => {
    const tx = photoStore.transaction;
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  database.close();
  await new Promise<void>((resolve) => { const request = indexedDB.deleteDatabase(dbName); request.onsuccess = request.onerror = request.onblocked = () => resolve(); });

  return { ok: true, encryptionMs, decryptionMs, plaintextBytes: new TextEncoder().encode(JSON.stringify(backup)).byteLength, tasks: restored.backup.tables.tasks.length, photoBytes: 1_500_000, opfs, indexedDb: true, sharedArrayBuffer: typeof SharedArrayBuffer !== "undefined" };
}

void verifyBrowserCrypto().then((result) => {
  document.documentElement.dataset.testResult = "passed";
  document.querySelector("#result")!.textContent = JSON.stringify(result);
}).catch((error: unknown) => {
  document.documentElement.dataset.testResult = "failed";
  const details = error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : { message: String(error) };
  document.querySelector("#result")!.textContent = `${currentStep}: ${JSON.stringify(details)}`;
});
