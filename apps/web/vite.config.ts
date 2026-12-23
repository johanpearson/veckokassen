import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

process.env.VITE_COMMIT ??= execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim();

/** Gives the service worker the page and the list of files it needs. */
const fillServiceWorker: Plugin = {
  name: "fill-service-worker",
  apply: "build",
  generateBundle: {
    order: "post",
    handler(_options, bundle) {
      const { "sw.js": worker, "index.html": page, ...app } = bundle;
      if (worker?.type !== "chunk" || page?.type !== "asset") this.error("sw.js or index.html is missing from the build");
      // Every browser with service workers reads woff2.
      // Every browser with service workers reads woff2. File names change with the content.
      const files = Object.keys(app).filter((file) => !file.endsWith(".woff"));
      const contents = `const APP_FILES=${JSON.stringify(files)},APP_PAGE=${JSON.stringify(String(page.source))};${worker.code}`;
      const version = createHash("sha256").update(contents).digest("hex").slice(0, 12);
      worker.code = `const APP_VERSION="${version}";${contents}`;
    },
  },
};

export default defineConfig({
  base: "/veckokassen/",
  plugins: [react(), fillServiceWorker],
  build: {
    rolldownOptions: {
      input: { index: "index.html", sw: "src/offline/service-worker.ts" },
      // The browser finds a new version by reading the same address again.
      output: { entryFileNames: ({ name }) => (name === "sw" ? "sw.js" : "assets/[name]-[hash].js") },
    },
  },
});
