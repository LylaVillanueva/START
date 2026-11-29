import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".wasm": "application/wasm", ".png": "image/png", ".ico": "image/x-icon", ".ttf": "font/ttf" };
const securityHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(self), microphone=(), geolocation=()",
  "Content-Security-Policy-Report-Only": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'",
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const absolute = path.resolve(root, relative);
    if (!absolute.startsWith(`${root}${path.sep}`)) { response.writeHead(400).end(); return; }
    const details = await stat(absolute);
    if (!details.isFile()) { response.writeHead(404).end(); return; }
    const data = await readFile(absolute);
    response.writeHead(200, { ...securityHeaders, "Content-Type": mime[path.extname(absolute)] ?? "application/octet-stream", "Content-Length": data.byteLength, "Cache-Control": absolute.endsWith(`${path.sep}sw.js`) ? "no-cache" : "no-store" });
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(4173, "127.0.0.1", () => process.stdout.write("Fictional START PWA preview listening on http://127.0.0.1:4173\n"));
