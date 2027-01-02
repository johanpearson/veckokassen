import { execFileSync } from "node:child_process";
import { copyFileSync, readdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { servePages } from "./pages-server";

const savedFiles = (page: Page) =>
  page.evaluate(async () => {
    const opened = await Promise.all((await caches.keys()).map((name) => caches.open(name)));
    const requests = await Promise.all(opened.map((cache) => cache.keys()));
    return requests.flat().map((request) => new URL(request.url).pathname);
  });

const readerFile = /^(own-reader|zxing_reader)-/;
const scriptOf = (page: Page) => page.locator("script[src]").evaluate((script: HTMLScriptElement) => new URL(script.src).pathname);

/** Resolves when the app's files are saved. */
const savedForOffline = (page: Page) => page.evaluate(async () => void (await navigator.serviceWorker.ready));

test("BR-9-A appen går att installera med namn och egen ikon", async ({ page }) => {
  await page.goto("");
  const devtools = await page.context().newCDPSession(page);
  const { url, data, errors } = await devtools.send("Page.getAppManifest");
  expect(errors).toEqual([]);
  const manifest: { icons: { src: string; sizes: string; purpose?: string }[] } = JSON.parse(data ?? "");
  expect(manifest).toMatchObject({ name: "Veckokassen", display: "standalone", start_url: ".", theme_color: "#F6F5F1" });
  // What Chrome on Android asks for. Headless Chrome's own installability check passes even without a manifest.
  expect(manifest.icons.map(({ sizes, purpose = "any" }) => `${sizes} ${purpose}`)).toEqual(
    expect.arrayContaining(["192x192 any", "512x512 any", "512x512 maskable"]),
  );
  for (const { src, sizes } of manifest.icons) {
    const size = await page.evaluate(async (address) => {
      const icon = new Image();
      icon.src = address;
      await icon.decode();
      return `${icon.naturalWidth}x${icon.naturalHeight}`;
    }, new URL(src, url).href);
    expect(size).toBe(sizes);
  }
});

test("BR-9-A appen startar i flygplansläge efter ett första besök", async ({ page, context }) => {
  await page.goto("");
  await savedForOffline(page);
  await page.close();
  await context.setOffline(true);
  for (const path of ["", "recept/42"]) {
    const offline = await context.newPage();
    await offline.goto(path);
    await expect(offline.getByRole("heading")).toHaveText("Logga in");
    await expect(offline.getByRole("heading")).toHaveCSS("font-family", /Familjen Grotesk/);
    expect(await offline.evaluate(async () => (await document.fonts.load("600 40px 'Familjen Grotesk'")).length)).toBe(1);
  }
});

test("BR-9-A bara appens egna filer sparas för offline", async ({ page, context }) => {
  await context.route("https://data.example/**", (route) => route.fulfill({ json: [], headers: { "access-control-allow-origin": "*" } }));
  await page.goto("");
  await savedForOffline(page);
  await page.reload();
  await page.evaluate(() => Promise.all([fetch("https://data.example/list"), fetch("icon.svg")]));
  // Browsers with service workers read woff2, so the woff copies are not needed.
  const files = readdirSync("dist/assets").filter((file) => !file.endsWith(".woff"));
  // The page for the new look is not part of the app, see main.tsx. It has its own js and css.
  const appFiles = files.filter((file) => !file.startsWith("StyleguideScreen-"));
  expect(files.length - appFiles.length).toBe(2);
  // Fetched by those who need it, see own-reader.spec.ts.
  const reader = appFiles.filter((file) => readerFile.test(file));
  expect(reader).toHaveLength(2);
  expect((await savedFiles(page)).sort()).toEqual(appFiles.filter((file) => !reader.includes(file)).map((file) => `/veckokassen/assets/${file}`).sort());
});

test("BR-9-A en ny version används nästa gång appen öppnas och avbryter inte den som skriver", async ({ page, context }, testInfo) => {
  const dist = testInfo.outputPath("dist");
  const deploy = (version: string) =>
    execFileSync("npx", ["vite", "build", "--outDir", dist, "--emptyOutDir"], { env: { ...process.env, VITE_COMMIT: version } });
  deploy("version-1");
  const oldPage = testInfo.outputPath("old.html");
  copyFileSync(`${dist}/index.html`, oldPage);
  const server = servePages(dist, 4174);
  const url = "http://localhost:4174/veckokassen/";
  try {
    await page.goto(url);
    await savedForOffline(page);
    await page.reload();
    const oldScript = await scriptOf(page);
    expect(await savedFiles(page)).toContain(oldScript);
    const readers = () => readdirSync(`${dist}/assets`).filter((file) => readerFile.test(file));
    const oldReaders = readers();
    // Other projects on johanpearson.github.io share the same storage.
    await page.evaluate(() => caches.open("another-app"));
    await page.getByLabel("E-postadress").fill("halvskriven@");

    deploy("version-2");
    // GitHub's network can answer with the old page for ten minutes, whatever query the address has.
    copyFileSync(oldPage, `${dist}/index.html`);
    await context.newPage().then((other) => other.goto(url));
    await expect.poll(() => savedFiles(page)).not.toContain(oldScript);
    // Who scans with an open app, or without a network after the change, asks for the same files as before.
    expect(readers()).toEqual(oldReaders);

    await expect(page.getByLabel("E-postadress")).toHaveValue("halvskriven@");
    expect(await scriptOf(page)).toBe(oldScript);
    expect(await page.evaluate(() => caches.has("another-app"))).toBe(true);

    await page.close();
    await new Promise((resolve) => server.close(resolve).closeAllConnections());
    const reopened = await context.newPage();
    await reopened.goto(url);
    await expect(reopened.getByLabel("E-postadress")).toBeVisible();
    expect(await scriptOf(reopened)).not.toBe(oldScript);
  } finally {
    server.close();
  }
});
