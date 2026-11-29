import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const { withCrossOriginIsolation } = require("../scripts/with-cross-origin-isolation.cjs");
const { calculateBuildId } = require("../scripts/pwa-cache-version.cjs");

describe("PWA cross-origin isolation", () => {
  it("uses matching isolation headers in the Cloudflare output and local development middleware", async () => {
    const headers = await readFile(path.join(__dirname, "../public/_headers"), "utf8");
    expect(headers).toContain("Cross-Origin-Opener-Policy: same-origin");
    expect(headers).toContain("Cross-Origin-Embedder-Policy: require-corp");
    expect(headers).not.toContain("credentialless");

    const applied = new Map<string, string>();
    const request = {};
    const response = { setHeader: (name: string, value: string) => applied.set(name, value) };
    const next = jest.fn();
    const middleware = jest.fn();
    withCrossOriginIsolation(middleware)(request, response, next);

    expect(applied.get("Cross-Origin-Embedder-Policy")).toBe("require-corp");
    expect(applied.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(middleware).toHaveBeenCalledWith(request, response, next);
  });

  it("serves the cached HTML response with isolation headers while offline", async () => {
    const template = await readFile(path.join(__dirname, "../scripts/sw-template.js"), "utf8");
    const source = template.replace("__BUILD_ID__", "test-build").replace("__PRECACHE__", JSON.stringify(["/index.html"]));
    const handlers: Record<string, (event: any) => void> = {};
    const cachedDocument = new Response("START app shell", {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
      },
    });
    const cache = { match: jest.fn(async () => cachedDocument) };
    const context = {
      self: {
        addEventListener: (name: string, handler: (event: any) => void) => { handlers[name] = handler; },
        location: { origin: "https://start.example" },
      },
      caches: { match: jest.fn(async () => cachedDocument), open: jest.fn(async () => cache) },
      fetch: jest.fn(async () => { throw new Error("offline"); }),
      URL,
      Response,
    };
    vm.runInNewContext(source, context);

    let responsePromise: Promise<Response> | undefined;
    handlers.fetch({
      request: { method: "GET", mode: "navigate", url: "https://start.example/" },
      respondWith: (response: Promise<Response>) => { responsePromise = response; },
    });
    const response = await responsePromise;

    expect(await response?.text()).toBe("START app shell");
    expect(response?.headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(response?.headers.get("Cross-Origin-Embedder-Policy")).toBe("require-corp");
  });

  it("changes the static cache version when the isolation headers or worker template changes", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "start-pwa-cache-"));
    try {
      await mkdir(path.join(root, "assets"));
      await writeFile(path.join(root, "index.html"), "app shell");
      await writeFile(path.join(root, "_headers"), "/*\n  Cross-Origin-Embedder-Policy: credentialless\n");
      const urls = ["/index.html"];
      const template = "service worker template";
      const oldBuildId = await calculateBuildId(root, urls, template);

      await writeFile(path.join(root, "_headers"), "/*\n  Cross-Origin-Embedder-Policy: require-corp\n");
      const headerBuildId = await calculateBuildId(root, urls, template);
      const templateBuildId = await calculateBuildId(root, urls, `${template} updated`);

      expect(headerBuildId).not.toBe(oldBuildId);
      expect(templateBuildId).not.toBe(oldBuildId);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
