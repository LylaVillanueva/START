import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

await import("./build-browser-crypto-test.mjs");

const preview = spawn(process.execPath, ["scripts/serve-pwa-preview.mjs"], { stdio: "inherit" });
let previewExit = null;
preview.once("exit", (code, signal) => { previewExit = { code, signal }; });

try {
  const deadline = Date.now() + 15_000;
  let healthy = false;
  while (Date.now() < deadline) {
    if (previewExit) throw new Error(`Local PWA preview exited early (${JSON.stringify(previewExit)}).`);
    try {
      const response = await fetch("http://127.0.0.1:4173/");
      if (response.ok) { healthy = true; break; }
    } catch { /* Wait for the loopback server to bind. */ }
    await delay(150);
  }
  if (!healthy) throw new Error("Local PWA preview did not become ready within 15 seconds.");

  const tests = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)], { stdio: "inherit", env: process.env });
  const exitCode = await new Promise((resolve, reject) => {
    tests.once("error", reject);
    tests.once("exit", (code, signal) => resolve(code ?? (signal ? 1 : 0)));
  });
  process.exitCode = Number(exitCode);
} finally {
  if (preview.exitCode === null) {
    preview.kill("SIGTERM");
    await new Promise((resolve) => preview.once("exit", resolve));
  }
  await rm("dist/browser-test", { recursive: true, force: true });
  await rm("test-results", { recursive: true, force: true });
}
