import { execFileSync } from "node:child_process";
import type { AddressInfo } from "node:net";
import { expect, type Page, test } from "@playwright/test";
import { servePages } from "./pages-server";

const cachedUrls = (page: Page) =>
  page.evaluate(async () => {
    const caches = await Promise.all((await window.caches.keys()).map((name) => window.caches.open(name)));
    const requests = await Promise.all(caches.map((cache) => cache.keys()));
    return requests.flat().map((request) => request.url);
  });

/** Resolves when the app's files are saved. */
const savedForOffline = (page: Page) => page.evaluate(async () => void (await navigator.serviceWorker.ready));

test("BR-9-A appen går att installera med namn och egen ikon", async ({ page }) => {
  await page.goto("");
  const devtools = await page.context().newCDPSession(page);
  const { url, data, errors } = await devtools.send("Page.getAppManifest");
  expect(errors).toEqual([]);
  const manifest = JSON.parse(data ?? "");
  expect(manifest).toMatchObject({ name: "Veckokassen", display: "standalone", start_url: "." });
  // What Chrome on Android asks for. Headless Chrome's own installability check passes even without a manifest.
  expect(manifest.icons.map(({ sizes, purpose = "any" }: Record<string, string>) => `${sizes} ${purpose}`)).toEqual(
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
    await expect(offline.getByRole("heading")).toHaveText("Veckans val");
    await expect(offline.getByRole("heading")).toHaveCSS("font-family", /Familjen Grotesk/);
    expect(await offline.evaluate(async () => (await document.fonts.load("600 40px 'Familjen Grotesk'")).length)).toBe(1);
  }
});

test("BR-9-A bara appens egna filer sparas för offline", async ({ page, context }) => {
  await context.route("https://data.example/**", (route) => route.fulfill({ json: [], headers: { "access-control-allow-origin": "*" } }));
  await page.goto("");
  await savedForOffline(page);
  await page.reload();
  await page.evaluate(() => Promise.all([fetch("https://data.example/list"), fetch("list.json")]));
  const urls = await cachedUrls(page);
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.filter((url) => !/^http:\/\/localhost:4173\/veckokassen\/(index\.html|assets\/[\w-]+\.(js|css|woff2))\?/.test(url))).toEqual([]);
});

test("BR-9-A en ny version används nästa gång appen öppnas och avbryter inte den som skriver", async ({ page, context }, testInfo) => {
  const dist = testInfo.outputPath("dist");
  const deploy = (version: string) =>
    execFileSync("npx", ["vite", "build", "--outDir", dist, "--emptyOutDir"], { env: { ...process.env, VITE_COMMIT: version } });
  deploy("version-1");
  const server = servePages(dist, 0);
  const url = `http://localhost:${(server.address() as AddressInfo).port}/veckokassen/`;
  try {
    await page.goto(url);
    await savedForOffline(page);
    await page.reload();
    const firstFiles = await cachedUrls(page);
    // Other projects on johanpearson.github.io share the same storage.
    await page.evaluate(() => caches.open("another-app"));
    // The app has no text fields yet.
    await page.evaluate(() => document.body.append(document.createElement("textarea")));
    await page.getByRole("textbox").fill("Halvskriven rad");

    deploy("version-2");
    await context.newPage().then((other) => other.goto(url));
    await expect.poll(async () => (await cachedUrls(page)).filter((file) => firstFiles.includes(file))).toEqual([]);

    await expect(page.getByRole("textbox")).toHaveValue("Halvskriven rad");
    await expect(page.getByText("Version version-1")).toBeVisible();
    expect(await page.evaluate(() => caches.has("another-app"))).toBe(true);

    await page.close();
    await new Promise((resolve) => server.close(resolve).closeAllConnections());
    const reopened = await context.newPage();
    await reopened.goto(url);
    await expect(reopened.getByText("Version version-2")).toBeVisible();
  } finally {
    server.close();
  }
});
