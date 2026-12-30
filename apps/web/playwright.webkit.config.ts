import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

/** The most important tests in the engine that every browser on an iPhone has. A file of its own, since the name of a project would end up in the names of the screenshots. */
export default defineConfig(base, {
  grep: /@webkit/,
  // Text is drawn differently.
  ignoreSnapshots: true,
  use: {
    ...devices["iPhone 15"],
    viewport: { width: 390, height: 844 },
    // The arguments in playwright.config.ts are for Chromium.
    launchOptions: { args: [] },
    // In WebKit, page.route does not see what goes through a service worker.
    serviceWorkers: "block",
  },
});
