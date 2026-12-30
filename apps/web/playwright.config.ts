import { execSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

if (!process.env.VITE_SUPABASE_KEY) {
  const local = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  process.env.VITE_SUPABASE_URL = local.API_URL;
  process.env.VITE_SUPABASE_KEY = local.PUBLISHABLE_KEY;
  // Made for the tests. Nothing is signed with it.
  process.env.VITE_PUSH_KEY = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
  // Only for the tests, the build never reads it.
  process.env.SUPABASE_SECRET_KEY = local.SECRET_KEY;
}

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  // The default is half of the processors. They wait for the database and the browser more than they count.
  ...(process.env.CI && { workers: "100%" }),
  // Says how long each test takes, unlike the default in CI.
  reporter: "list",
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
