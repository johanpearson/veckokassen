// Acts like GitHub Pages, because `vite preview` falls back to index.html and would hide a missing 404.html.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";

const base = "/veckokassen/";
const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
};

export function servePages(dist: string, port: number) {
  const read = (file: string) => readFile(join(dist, file)).catch(() => undefined);
  return createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const file = pathname === base ? "index.html" : pathname.slice(base.length);
    const found = pathname.startsWith(base) ? await read(file) : undefined;
    response.writeHead(found ? 200 : 404, {
      "content-type": types[extname(found ? file : ".html")] ?? "text/html",
      // The same as GitHub Pages, so a test shows if an update gets stuck in the browser's HTTP cache.
      "cache-control": "max-age=600",
    });
    response.end(found ?? (await read("404.html")) ?? "Not found");
  }).listen(port);
}
