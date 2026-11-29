const { createHash } = require("node:crypto");
const { readFile } = require("node:fs/promises");
const path = require("node:path");

async function calculateBuildId(root, urls, template) {
  const hash = createHash("sha256");
  hash.update("service-worker-template\0");
  hash.update(template);

  try {
    hash.update("headers\0");
    hash.update(await readFile(path.join(root, "_headers")));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  for (const url of urls) {
    hash.update(url);
    hash.update(await readFile(path.join(root, url.slice(1))));
  }
  return hash.digest("hex").slice(0, 12);
}

module.exports = { calculateBuildId };
