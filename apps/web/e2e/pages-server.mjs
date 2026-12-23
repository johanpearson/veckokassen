// Serves dist the way GitHub Pages does: under /veckokassen/, with 404.html for unknown paths.
// `vite preview` falls back to index.html, which would hide a missing 404.html.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const base = "/veckokassen/";
const dist = new URL("../dist/", import.meta.url);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const read = (file) => readFile(new URL(file, dist)).catch(() => undefined);

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const file = pathname === base ? "index.html" : pathname.slice(base.length);
  const found = pathname.startsWith(base) ? await read(file) : undefined;
  response.writeHead(found ? 200 : 404, { "content-type": types[extname(found ? file : ".html")] ?? "text/html" });
  response.end(found ?? (await read("404.html")) ?? "Not found");
}).listen(4173);
