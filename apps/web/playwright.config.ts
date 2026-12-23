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
  },
  webServer: { command: "npm run build && node e2e/pages-server.mjs", port: 4173 },
});
