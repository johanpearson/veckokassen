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
      // Every browser with service workers reads woff2, and nobody needs the styleguide offline. The reader is saved by own-reader.ts on the phones that need it. File names change with the content.
      const files = Object.keys(app).filter((file) => !/\.woff$|\/(StyleguideScreen|own-reader|zxing_reader)-/.test(file));
      const contents = `const APP_FILES=${JSON.stringify(files)},APP_PAGE=${JSON.stringify(String(page.source))};${worker.code}`;
      const version = createHash("sha256").update(contents).digest("hex").slice(0, 12);
      worker.code = `const APP_VERSION="${version}";${contents}`;
    },
  },
};

/** The key ends up in a public file, so a build with the wrong kind of key must fail. */
const checkPublicKey: Plugin = {
  name: "check-public-key",
  configResolved({ command, env }) {
    if (command !== "build") return;
    if (!String(env.VITE_SUPABASE_KEY).startsWith("sb_publishable_")) throw new Error("VITE_SUPABASE_KEY must be the publishable key, see docs/SETUP.md");
    if (!URL.canParse(env.VITE_SUPABASE_URL)) throw new Error("VITE_SUPABASE_URL must be the address of the project, see docs/SETUP.md");
  },
};

export default defineConfig({
  base: "/veckokassen/",
  plugins: [react(), checkPublicKey, fillServiceWorker],
  build: {
    rolldownOptions: {
      input: { index: "index.html", sw: "src/offline/service-worker.ts" },
      // The browser finds a new version by reading the same address again.
      output: { entryFileNames: ({ name }) => (name === "sw" ? "sw.js" : "assets/[name]-[hash].js") },
    },
  },
});
