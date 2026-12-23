import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

process.env.VITE_COMMIT ??= execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim();

/** Tells the service worker which files the app consists of. */
const listAppFiles: Plugin = {
  name: "list-app-files",
  apply: "build",
  generateBundle: {
    order: "post",
    handler(_options, bundle) {
      const { "sw.js": worker, ...app } = bundle;
      if (worker?.type !== "chunk") this.error("sw.js is missing from the build");
      // Every browser with service workers reads woff2.
      const files = Object.values(app).filter(({ fileName }) => !fileName.endsWith(".woff"));
      const hash = createHash("sha256").update(worker.code);
      for (const file of files) hash.update(file.type === "chunk" ? file.code : file.source);
      const version = hash.digest("hex").slice(0, 12);
      worker.code = `const APP_FILES=${JSON.stringify(files.map(({ fileName }) => fileName))},APP_VERSION="${version}";${worker.code}`;
    },
  },
};

export default defineConfig({
  base: "/veckokassen/",
  plugins: [react(), listAppFiles],
  build: {
    rolldownOptions: {
      input: { index: "index.html", sw: "src/offline/service-worker.ts" },
      // The browser finds a new version by reading the same address again.
      output: { entryFileNames: ({ name }) => (name === "sw" ? "sw.js" : "assets/[name]-[hash].js") },
    },
  },
});
