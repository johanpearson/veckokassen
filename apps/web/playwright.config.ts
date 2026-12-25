import { execSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

if (!process.env.VITE_SUPABASE_KEY) {
  const local = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  process.env.VITE_SUPABASE_URL = local.API_URL;
  process.env.VITE_SUPABASE_KEY = local.PUBLISHABLE_KEY;
  // Only for the tests, the build never reads it.
  process.env.SUPABASE_SECRET_KEY = local.SECRET_KEY;
}

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:4173/veckokassen/",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: "sv-SE",
    // Without this, text edges in screenshots depend on the browser version and the machine.
    launchOptions: { args: ["--font-render-hinting=none", "--disable-lcd-text"] },
  },
  webServer: { command: "npm run build && node -e \"import('./e2e/pages-server.ts').then((pages) => pages.servePages('dist', 4173))\"", port: 4173 },
});
