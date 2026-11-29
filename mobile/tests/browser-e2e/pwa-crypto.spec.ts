import { expect, test } from "./fixtures";

test("PWA isolation and encrypted backup work with fictional records and a photo", async ({ page, context, browserName }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const rootResponse = await page.goto("/");
  expect(rootResponse?.status()).toBe(200);
  const headers = await rootResponse!.allHeaders();
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  expect(headers["cross-origin-embedder-policy"]).toBe("require-corp");
  expect(headers["content-security-policy-report-only"]).toBeTruthy();
  expect(headers["content-security-policy"]).toBeUndefined();
  const isolation = await page.evaluate(() => ({
    secure: isSecureContext,
    isolated: crossOriginIsolated,
    sharedArrayBuffer: typeof SharedArrayBuffer !== "undefined",
    coep: performance.getEntriesByType("navigation").length > 0,
  }));
  expect(isolation).toMatchObject({ secure: true, isolated: true, sharedArrayBuffer: true });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), { timeout: 45_000 });
  await expect(page.getByText("tap anywhere to begin")).toBeVisible();

  await page.goto("/browser-test/crypto.html");
  await page.waitForFunction(() => document.documentElement.dataset.testResult === "passed" || document.documentElement.dataset.testResult === "failed", { timeout: 60_000 });
  const resultText = await page.locator("#result").textContent();
  const cryptoStatus = await page.locator("html").getAttribute("data-test-result");
  expect(cryptoStatus, `Browser backup compatibility failed: ${resultText ?? "no result"}`).toBe("passed");
  const result = JSON.parse(resultText ?? "{}") as { encryptionMs: number; decryptionMs: number; plaintextBytes: number; tasks: number; photoBytes: number; opfs: boolean; indexedDb: boolean; sharedArrayBuffer: boolean };
  expect(result).toMatchObject({ tasks: 350, photoBytes: 1_500_000, opfs: true, indexedDb: true, sharedArrayBuffer: true });
  expect(result.plaintextBytes).toBeGreaterThan(1_500_000);
  expect(result.encryptionMs).toBeLessThan(45_000);
  expect(result.decryptionMs).toBeLessThan(45_000);

  const cacheStatus = await page.evaluate(async () => {
    const names = await caches.keys();
    const appCache = names.find((name) => name.startsWith("start-static-"));
    const cache = appCache ? await caches.open(appCache) : null;
    const urls = cache ? (await cache.keys()).map((request) => new URL(request.url).pathname) : [];
    return { appCache: Boolean(appCache), indexCached: urls.includes("/index.html"), photoDataCached: urls.some((url) => /fictional|personal|private/i.test(url)) };
  });
  expect(cacheStatus).toEqual({ appCache: true, indexCached: true, photoDataCached: false });

  await context.setOffline(true);
  await page.goto("/");
  expect(await page.evaluate(() => ({ isolated: crossOriginIsolated, shell: Boolean(document.querySelector("#root")) }))).toEqual({ isolated: true, shell: true });
  await expect(page.getByText("tap anywhere to begin")).toBeVisible();
  expect(errors).toEqual([]);
  console.log(JSON.stringify({ browserName, ...result }));
});
