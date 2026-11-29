import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, test as base } from "@playwright/test";

// WebKit needs a persistent profile for OPFS; ephemeral Playwright contexts
// reject navigator.storage.getDirectory even though Safari supports OPFS.
export const test = base.extend({
  context: async ({ playwright }, use, testInfo) => {
    const profile = await mkdtemp(path.join(os.tmpdir(), "start-browser-profile-"));
    const projectUse = testInfo.project.use;
    const browserType = playwright[projectUse.browserName ?? "chromium"];
    const context = await browserType.launchPersistentContext(profile, {
      viewport: projectUse.viewport,
      deviceScaleFactor: projectUse.deviceScaleFactor,
      isMobile: projectUse.isMobile,
      hasTouch: projectUse.hasTouch,
      userAgent: projectUse.userAgent,
      locale: projectUse.locale,
      colorScheme: projectUse.colorScheme,
      reducedMotion: projectUse.reducedMotion,
      headless: true,
    });
    try { await use(context); }
    finally {
      await context.close();
      await rm(profile, { recursive: true, force: true });
    }
  },
  page: async ({ context }, use) => {
    const page = await context.newPage();
    await use(page);
  },
});

export { expect };
