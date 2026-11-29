import { access, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("dist");
const mustExist = async (relative) => access(path.join(root, relative));
const headers = await readFile(path.join(root, "_headers"), "utf8");
const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
const worker = await readFile(path.join(root, "sw.js"), "utf8");
const index = await readFile(path.join(root, "index.html"), "utf8");

if (!headers.includes("Cross-Origin-Opener-Policy: same-origin")) throw new Error("Missing COOP same-origin header.");
if (!headers.includes("Cross-Origin-Embedder-Policy: require-corp") || headers.includes("credentialless")) throw new Error("Missing Safari-compatible COEP require-corp header.");
if (!headers.includes("Content-Security-Policy-Report-Only:")) throw new Error("CSP must remain report-only until browser validation is approved.");
if (/^\s*Content-Security-Policy:/m.test(headers)) throw new Error("Enforced CSP is not permitted before compatibility review.");
const csp = headers.match(/Content-Security-Policy-Report-Only:\s*([^\n]+)/)?.[1] ?? "";
const scriptPolicy = csp.split(";").map((part) => part.trim()).find((part) => part.startsWith("script-src ")) ?? "";
if (!scriptPolicy.includes("'self'") || !scriptPolicy.includes("'wasm-unsafe-eval'") || scriptPolicy.includes("unsafe-inline")) throw new Error("Unexpected script CSP in report-only policy.");
if (!index.includes("/register-sw.js") || !index.includes("/pwa-base.css")) throw new Error("PWA registration or local stylesheet is missing from index.html.");
if (!worker.includes("const PRECACHE = [")) throw new Error("Generated service-worker asset list is missing.");
const match = worker.match(/const PRECACHE = (\[[^;]*\]);/s);
if (!match) throw new Error("Generated service-worker asset list is not valid JSON.");
const assets = JSON.parse(match[1]);
if (!Array.isArray(assets) || assets.length < 5 || !assets.includes("/index.html")) throw new Error("Generated service-worker asset list is incomplete.");
if (!assets.some((asset) => asset.endsWith(".wasm")) || !assets.some((asset) => /worker-[a-f0-9]+\.js$/.test(asset))) throw new Error("SQLite WASM or JavaScript worker assets are missing from the precache.");
for (const asset of assets) {
  if (typeof asset !== "string" || !asset.startsWith("/") || asset.startsWith("//")) throw new Error("Precache contains an unsafe URL.");
  await mustExist(asset.slice(1));
}
for (const icon of manifest.icons ?? []) await mustExist(icon.src.replace(/^\//, ""));
await mustExist("sw.js");

console.log(`PWA output validated: ${assets.length} local assets, manifest/icons, SQLite worker and WASM, COOP/COEP, report-only CSP.`);
