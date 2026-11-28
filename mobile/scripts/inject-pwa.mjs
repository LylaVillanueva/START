import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("dist");
const template = await readFile("scripts/sw-template.js", "utf8");
const urls = [];
async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) await visit(absolute);
    else {
      const relative = path.relative(root, absolute).split(path.sep).join("/");
      if (["_headers", "_redirects", "sw.js", "sitemap.xml"].includes(relative) || relative.endsWith(".map")) continue;
      if (/\.(html|js|css|json|webmanifest|wasm|png|jpe?g|webp|svg|ico|ttf|otf|woff2?)$/i.test(relative)) {
        urls.push(`/${relative}`);
      }
    }
  }
}
await visit(root);
urls.sort();
const contentHash = createHash("sha256");
for (const url of urls) {
  contentHash.update(url);
  contentHash.update(await readFile(path.join(root, url.slice(1))));
}
const fingerprint = contentHash.digest("hex").slice(0, 12);
const serviceWorker = template.replace("__BUILD_ID__", fingerprint).replace("__PRECACHE__", JSON.stringify(urls));
await writeFile(path.join(root, "sw.js"), serviceWorker);
console.log(`PWA precache ${fingerprint}: ${urls.length} local assets`);
