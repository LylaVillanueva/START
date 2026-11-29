import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testDir = path.join(root, "tests/browser");
const outputDir = path.join(root, "dist/browser-test");
await mkdir(outputDir, { recursive: true });

const aesIndex = path.join(root, "node_modules/expo-crypto/build/aes/index.js");
await readFile(aesIndex); // Fail early if the installed Expo SDK changes the tested module path.

await build({
  entryPoints: [path.join(testDir, "crypto-test.ts")],
  outfile: path.join(outputDir, "crypto-test.js"),
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["safari16", "chrome110"],
  sourcemap: false,
  minify: false,
  plugins: [{
    name: "expo-crypto-web-test-aliases",
    setup(build) {
      build.onResolve({ filter: /^expo-crypto$/ }, () => ({ path: path.join(testDir, "expo-crypto-shim.ts") }));
      build.onResolve({ filter: /^expo$/ }, () => ({ path: path.join(testDir, "expo-web-shim.ts") }));
      build.onResolve({ filter: /^\.\/ExpoCryptoAES$/ }, (args) => {
        if (args.importer === aesIndex) return { path: path.join(path.dirname(aesIndex), "ExpoCryptoAES.web.js") };
      });
    },
  }],
});
await writeFile(path.join(outputDir, "crypto.html"), await readFile(path.join(testDir, "crypto.html")));
console.log("Built isolated browser crypto fixture using Expo Crypto's shipped web AES module.");
