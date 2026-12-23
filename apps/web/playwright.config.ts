import { defineConfig, devices } from "@playwright/test";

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
  webServer: { command: "npm run build && node e2e/pages-server.ts", port: 4173 },
});
